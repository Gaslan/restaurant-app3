import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  rotateDegrees,
  translate,
} from "pdf-lib";
import QRCode from "qrcode";
import type { QrPrintCardPayload } from "@/core/domain/qr-print";
import type { IQrPdfGeneratorService } from "@/core/services/qr-pdf-generator.service";

const MM_TO_PT = 72 / 25.4;
const FALLBACK_DARK_HEX = "#0F172A";
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const LOGO_FETCH_TIMEOUT_MS = 5000;

const REGULAR_FONT_PATH = path.join(
  process.cwd(),
  "src/infrastructure/pdf/fonts/NotoSans-Regular.ttf",
);
const BOLD_FONT_PATH = path.join(
  process.cwd(),
  "src/infrastructure/pdf/fonts/NotoSans-Bold.ttf",
);

let cachedFontsPromise: Promise<{
  regularBytes: Buffer;
  boldBytes: Buffer;
}> | null = null;

function loadFontBytes(): Promise<{
  regularBytes: Buffer;
  boldBytes: Buffer;
}> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      readFile(REGULAR_FONT_PATH),
      readFile(BOLD_FONT_PATH),
    ]).then(([regularBytes, boldBytes]) => ({ regularBytes, boldBytes }));
  }
  return cachedFontsPromise;
}

function mm(value: number): number {
  return value * MM_TO_PT;
}

function normalizeHexColor(hex: string | undefined | null): string {
  if (!hex) return FALLBACK_DARK_HEX;
  const trimmed = hex.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : FALLBACK_DARK_HEX;
}

function parseHexChannels(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex);
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
}

function hexToRgb(hex: string) {
  const { r, g, b } = parseHexChannels(hex);
  return rgb(r / 255, g / 255, b / 255);
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = parseHexChannels(hex);
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

function getContrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getContrastTextColor(bgHex: string): string {
  const bgLum = getRelativeLuminance(bgHex);
  const whiteContrast = getContrastRatio(1.0, bgLum);
  const darkLum = getRelativeLuminance(FALLBACK_DARK_HEX);
  const darkContrast = getContrastRatio(darkLum, bgLum);
  return whiteContrast >= darkContrast ? "#FFFFFF" : FALLBACK_DARK_HEX;
}

function resolveQrDarkHex(
  primaryColor: string,
  useBrandColorForQr: boolean,
): string {
  if (!useBrandColorForQr) {
    return FALLBACK_DARK_HEX;
  }
  const normalized = normalizeHexColor(primaryColor);
  const luminance = getRelativeLuminance(normalized);
  // Çok açık renkler beyaz QR zemini üzerinde kamera okunabilirliğini bozar.
  return luminance > 0.25 ? FALLBACK_DARK_HEX : normalized;
}

function mixHexWithWhite(hex: string, whiteRatio: number): string {
  const { r, g, b } = parseHexChannels(hex);
  const mix = (channel: number) =>
    Math.round(channel * (1 - whiteRatio) + 255 * whiteRatio)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r)}${mix(g)}${mix(b)}`;
}

function getRestaurantInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) {
    return words[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  }
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toLocaleUpperCase("tr-TR");
}

function transformLogoUrlForPdf(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  if (parsed.hostname === "res.cloudinary.com") {
    const uploadMarker = "/upload/";
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx !== -1) {
      const afterUpload = parsed.pathname.slice(idx + uploadMarker.length);
      if (!afterUpload.startsWith("f_png")) {
        parsed.pathname = `${parsed.pathname.slice(0, idx + uploadMarker.length)}f_png,w_400,c_limit/${afterUpload}`;
      }
    }
  }

  return parsed.toString();
}

function isPngSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  );
}

function isJpegSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
}

async function embedLogoIfAvailable(
  pdfDoc: PDFDocument,
  logoUrl: string | null | undefined,
  showLogo: boolean,
): Promise<PDFImage | null> {
  if (!showLogo || !logoUrl) {
    return null;
  }

  const targetUrl = transformLogoUrlForPdf(logoUrl);
  if (!targetUrl) {
    return null;
  }

  try {
    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(LOGO_FETCH_TIMEOUT_MS),
      redirect: "error",
    });

    if (!response.ok) {
      return null;
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredSize = Number.parseInt(contentLengthHeader, 10);
      if (!Number.isNaN(declaredSize) && declaredSize > MAX_LOGO_BYTES) {
        return null;
      }
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_LOGO_BYTES) {
      return null;
    }

    const buffer = Buffer.from(arrayBuffer);

    if (isPngSignature(buffer)) {
      return await pdfDoc.embedPng(buffer);
    }

    if (isJpegSignature(buffer)) {
      return await pdfDoc.embedJpg(buffer);
    }

    return null;
  } catch {
    return null;
  }
}

function truncateLineToWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string {
  if (font.widthOfTextAtSize(text, fontSize) <= maxWidth) {
    return text;
  }

  const ellipsis = "…";
  let result = text;
  while (
    result.length > 1 &&
    font.widthOfTextAtSize(`${result}${ellipsis}`, fontSize) > maxWidth
  ) {
    result = result.slice(0, -1);
  }
  return `${result.trimEnd()}${ellipsis}`;
}

function wrapTextLines(
  rawText: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned || maxLines <= 0) {
    return [];
  }

  const words = cleaned.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = currentLine ? `${currentLine} ${word}` : word;

    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      currentLine = candidate;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
      if (lines.length === maxLines - 1) {
        const remaining = [currentLine, ...words.slice(i + 1)].join(" ");
        lines.push(truncateLineToWidth(remaining, font, fontSize, maxWidth));
        return lines;
      }
    } else {
      // Tek kelime satır genişliğini aşıyorsa karakter bazlı böl.
      let chunk = word;
      while (
        chunk.length > 1 &&
        font.widthOfTextAtSize(chunk, fontSize) > maxWidth
      ) {
        chunk = chunk.slice(0, -1);
      }
      lines.push(chunk);
      const rest = word.slice(chunk.length);
      if (lines.length === maxLines) {
        lines[lines.length - 1] = truncateLineToWidth(
          lines[lines.length - 1],
          font,
          fontSize,
          maxWidth,
        );
        return lines;
      }
      currentLine = rest;
      if (rest && i < words.length - 1) {
        words[i] = rest;
        i -= 1;
        currentLine = "";
      }
    }
  }

  if (currentLine) {
    if (lines.length >= maxLines) {
      lines[maxLines - 1] = truncateLineToWidth(
        `${lines[maxLines - 1]} ${currentLine}`,
        font,
        fontSize,
        maxWidth,
      );
    } else {
      lines.push(truncateLineToWidth(currentLine, font, fontSize, maxWidth));
    }
  }

  return lines.slice(0, maxLines);
}

function drawCenteredTextLine(
  page: PDFPage,
  text: string,
  centerX: number,
  y: number,
  font: PDFFont,
  fontSize: number,
  color: ReturnType<typeof rgb>,
): void {
  const textWidth = font.widthOfTextAtSize(text, fontSize);
  page.drawText(text, {
    x: centerX - textWidth / 2,
    y,
    size: fontSize,
    font,
    color,
  });
}

interface DrawCardResources {
  regularFont: PDFFont;
  boldFont: PDFFont;
  qrImage: PDFImage;
  logoImage: PDFImage | null;
}

interface CardRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rotationDeg: 0 | 180;
}

function drawLogoOrMonogram(
  page: PDFPage,
  resources: DrawCardResources,
  payload: QrPrintCardPayload,
  centerX: number,
  centerY: number,
  size: number,
  circleBgHex: string,
  circleTextHex: string,
  borderHex: string,
): void {
  const radius = size / 2;

  if (resources.logoImage) {
    const boxSize = size;
    const boxX = centerX - boxSize / 2;
    const boxY = centerY - boxSize / 2;

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxSize,
      height: boxSize,
      color: rgb(1, 1, 1),
      borderColor: hexToRgb(borderHex),
      borderWidth: 0.6,
    });

    const padding = mm(1.2);
    const maxDim = boxSize - padding * 2;
    const imgWidth = resources.logoImage.width;
    const imgHeight = resources.logoImage.height;
    const scale = Math.min(maxDim / imgWidth, maxDim / imgHeight);
    const drawW = imgWidth * scale;
    const drawH = imgHeight * scale;

    page.drawImage(resources.logoImage, {
      x: centerX - drawW / 2,
      y: centerY - drawH / 2,
      width: drawW,
      height: drawH,
    });
    return;
  }

  page.drawCircle({
    x: centerX,
    y: centerY,
    size: radius,
    color: hexToRgb(circleBgHex),
    borderColor: hexToRgb(borderHex),
    borderWidth: 0.6,
  });

  const initials = getRestaurantInitials(payload.restaurantName);
  const fontSize = size * 0.36;
  const textWidth = resources.boldFont.widthOfTextAtSize(initials, fontSize);
  const textHeight = resources.boldFont.heightAtSize(fontSize, {
    descender: false,
  });
  page.drawText(initials, {
    x: centerX - textWidth / 2,
    y: centerY - textHeight / 2 + 0.5,
    size: fontSize,
    font: resources.boldFont,
    color: hexToRgb(circleTextHex),
  });
}

function drawCardInRect(
  page: PDFPage,
  resources: DrawCardResources,
  payload: QrPrintCardPayload,
  rect: CardRect,
): void {
  const { width, height, rotationDeg } = rect;
  const primaryHex = normalizeHexColor(payload.primaryColor);
  const primaryRgb = hexToRgb(primaryHex);
  const darkRgb = hexToRgb(FALLBACK_DARK_HEX);
  const mutedRgb = rgb(0.39, 0.45, 0.54);
  const borderRgb = rgb(0.84, 0.87, 0.91);
  const whiteRgb = rgb(1, 1, 1);

  page.pushOperators(pushGraphicsState());
  if (rotationDeg === 180) {
    page.pushOperators(
      translate(rect.x + width, rect.y + height),
      rotateDegrees(180),
    );
  } else {
    page.pushOperators(translate(rect.x, rect.y));
  }

  const isLandscapeTent = width > height * 1.15;
  const insetX = isLandscapeTent ? mm(8) : mm(5);
  const insetY = isLandscapeTent ? mm(6.5) : mm(5);

  const cardX = insetX;
  const cardY = insetY;
  const cardW = width - insetX * 2;
  const cardH = height - insetY * 2;
  const centerX = cardX + cardW / 2;
  const textMaxW = Math.min(cardW - mm(14), mm(112));

  // Dış beyaz kart tuvali ve 0.75pt çerçeve
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: whiteRgb,
    borderColor: borderRgb,
    borderWidth: 0.75,
  });

  const nameFontSize = isLandscapeTent ? 12.5 : 11.5;
  const nameLineHeight = isLandscapeTent ? 15 : 14;
  const nameLines = wrapTextLines(
    payload.restaurantName,
    resources.boldFont,
    nameFontSize,
    textMaxW,
    2,
  );

  const sloganFontSize = 7.6;
  const sloganLineHeight = 10.2;
  const sloganLines =
    payload.options.showSlogan && payload.slogan
      ? wrapTextLines(
          payload.slogan,
          resources.regularFont,
          sloganFontSize,
          textMaxW,
          2,
        )
      : [];

  const logoEnabled = payload.options.showLogo;
  const logoSize = logoEnabled
    ? payload.options.style === "brand_header"
      ? mm(10.5)
      : mm(11.5)
    : 0;

  let headerBottomY: number;

  if (payload.options.style === "brand_header") {
    const minHeaderH = cardH * 0.28;
    const contentHeaderH =
      mm(4.5) +
      (logoEnabled ? logoSize + mm(2) : 0) +
      nameLines.length * nameLineHeight +
      (sloganLines.length > 0 ? mm(1.5) + sloganLines.length * sloganLineHeight : 0) +
      mm(4.5);

    const headerH = Math.min(Math.max(minHeaderH, contentHeaderH), cardH * 0.36);
    headerBottomY = cardY + cardH - headerH;

    page.drawRectangle({
      x: cardX,
      y: headerBottomY,
      width: cardW,
      height: headerH,
      color: primaryRgb,
    });

    const headerContrastHex = getContrastTextColor(primaryHex);
    const headerTextRgb = hexToRgb(headerContrastHex);
    const headerSubRgb =
      headerContrastHex === "#FFFFFF"
        ? rgb(0.92, 0.94, 0.96)
        : rgb(0.24, 0.29, 0.36);

    const totalHeaderContentH =
      (logoEnabled ? logoSize + mm(2.6) : 0) +
      nameLines.length * nameLineHeight +
      (sloganLines.length > 0
        ? mm(1.0) + sloganLines.length * sloganLineHeight
        : 0);

    const contentTopY = headerBottomY + (headerH + totalHeaderContentH) / 2;
    let cursorY: number;

    if (logoEnabled) {
      const logoCenterY = contentTopY - logoSize / 2;
      const monogramBgHex =
        headerContrastHex === "#FFFFFF" ? "#FFFFFF" : FALLBACK_DARK_HEX;
      const monogramTextHex =
        headerContrastHex === "#FFFFFF" ? primaryHex : "#FFFFFF";
      drawLogoOrMonogram(
        page,
        resources,
        payload,
        centerX,
        logoCenterY,
        logoSize,
        monogramBgHex,
        monogramTextHex,
        headerContrastHex === "#FFFFFF" ? "#FFFFFF" : primaryHex,
      );
      cursorY = contentTopY - logoSize - mm(2.6) - nameFontSize * 0.82;
    } else {
      cursorY = contentTopY - nameFontSize * 0.82;
    }

    for (const line of nameLines) {
      drawCenteredTextLine(
        page,
        line,
        centerX,
        cursorY,
        resources.boldFont,
        nameFontSize,
        headerTextRgb,
      );
      cursorY -= nameLineHeight;
    }

    if (sloganLines.length > 0) {
      cursorY -= mm(0.8);
      for (const line of sloganLines) {
        drawCenteredTextLine(
          page,
          line,
          centerX,
          cursorY,
          resources.regularFont,
          sloganFontSize,
          headerSubRgb,
        );
        cursorY -= sloganLineHeight;
      }
    }
  } else {
    // minimal_frame: Üstte ince marka vurgu çubuğu
    const barHeight = mm(2.4);
    page.drawRectangle({
      x: cardX,
      y: cardY + cardH - barHeight,
      width: cardW,
      height: barHeight,
      color: primaryRgb,
    });

    let cursorY = cardY + cardH - barHeight - mm(4.2);

    if (logoEnabled) {
      const logoCenterY = cursorY - logoSize / 2;
      drawLogoOrMonogram(
        page,
        resources,
        payload,
        centerX,
        logoCenterY,
        logoSize,
        primaryHex,
        getContrastTextColor(primaryHex),
        "#D6DDE6",
      );
      cursorY -= logoSize + mm(5.2);
    } else {
      cursorY -= mm(4.5);
    }

    for (const line of nameLines) {
      drawCenteredTextLine(
        page,
        line,
        centerX,
        cursorY,
        resources.boldFont,
        nameFontSize,
        darkRgb,
      );
      cursorY -= nameLineHeight;
    }

    if (sloganLines.length > 0) {
      cursorY -= mm(0.5);
      for (const line of sloganLines) {
        drawCenteredTextLine(
          page,
          line,
          centerX,
          cursorY,
          resources.regularFont,
          sloganFontSize,
          mutedRgb,
        );
        cursorY -= sloganLineHeight;
      }
    }

    headerBottomY = cursorY + mm(2.8);
  }

  // Alt Wi-Fi kutusu (varsa)
  let bodyBottomY = cardY + mm(4.5);

  if (payload.options.showWifi && payload.wifi?.ssid) {
    const wifiBoxW = Math.min(cardW - mm(12), mm(108));
    const wifiBoxX = centerX - wifiBoxW / 2;
    const wifiBoxY = cardY + mm(4);
    const wifiBoxH = mm(13);

    page.drawRectangle({
      x: wifiBoxX,
      y: wifiBoxY,
      width: wifiBoxW,
      height: wifiBoxH,
      color: rgb(0.975, 0.98, 0.988),
      borderColor: borderRgb,
      borderWidth: 0.65,
    });

    const ssidText = truncateLineToWidth(
      `Wi-Fi: ${payload.wifi.ssid}`,
      resources.boldFont,
      7.4,
      wifiBoxW - mm(6),
    );
    const passwordLabel = payload.wifi.password
      ? `Şifre: ${payload.wifi.password}`
      : "Şifresiz Misafir Ağı";
    const passwordText = truncateLineToWidth(
      passwordLabel,
      resources.regularFont,
      7.1,
      wifiBoxW - mm(6),
    );

    drawCenteredTextLine(
      page,
      ssidText,
      centerX,
      wifiBoxY + mm(7.6),
      resources.boldFont,
      7.4,
      darkRgb,
    );
    drawCenteredTextLine(
      page,
      passwordText,
      centerX,
      wifiBoxY + mm(3.1),
      resources.regularFont,
      7.1,
      mutedRgb,
    );

    bodyBottomY = wifiBoxY + wifiBoxH + mm(3);
  }

  // Orta Gövde: Opsiyonel Masa Etiketi + QR + Başlık + CTA + URL
  const tableLabel = payload.options.tableLabel?.trim();
  const hasTableLabel = Boolean(tableLabel);
  const badgeH = hasTableLabel ? mm(5.8) : 0;
  const badgeGap = hasTableLabel ? mm(2.5) : 0;

  const headlineFontSize = isLandscapeTent ? 10.5 : 9.8;
  const headlineLineHeight = 12.6;
  const headlineLines = wrapTextLines(
    payload.options.headline,
    resources.boldFont,
    headlineFontSize,
    textMaxW,
    2,
  );

  const ctaFontSize = 7.4;
  const ctaLineHeight = 9.8;
  const ctaLines = wrapTextLines(
    payload.options.ctaText,
    resources.regularFont,
    ctaFontSize,
    textMaxW,
    2,
  );

  const urlFontSize = 6.6;
  const urlLine = truncateLineToWidth(
    payload.displayUrl,
    resources.regularFont,
    urlFontSize,
    textMaxW,
  );

  const qrToHeadlineGap = mm(5.0);
  const textBlockH =
    headlineLines.length * headlineLineHeight +
    mm(0.8) +
    ctaLines.length * ctaLineHeight +
    mm(1.0) +
    2;

  const availableMidH = Math.max(headerBottomY - bodyBottomY, mm(40));
  const nonQrH = badgeH + badgeGap + qrToHeadlineGap + textBlockH;
  const maxQrByHeight = availableMidH - nonQrH;
  const maxQrByWidth = cardW - mm(22);
  const qrFrameSize = Math.max(
    mm(24),
    Math.min(mm(50), maxQrByHeight, maxQrByWidth),
  );

  const totalBodyBlockH =
    badgeH + badgeGap + qrFrameSize + qrToHeadlineGap + textBlockH;
  let bodyCursorY =
    bodyBottomY + (availableMidH + totalBodyBlockH) / 2;

  if (hasTableLabel && tableLabel) {
    const badgeFontSize = 7.5;
    const safeBadgeText = truncateLineToWidth(
      tableLabel,
      resources.boldFont,
      badgeFontSize,
      textMaxW - mm(8),
    );
    const badgeTextW = resources.boldFont.widthOfTextAtSize(
      safeBadgeText,
      badgeFontSize,
    );
    const badgeW = badgeTextW + mm(7);
    const badgeY = bodyCursorY - badgeH;
    const badgeBgHex = mixHexWithWhite(primaryHex, 0.9);
    const badgeBorderHex = mixHexWithWhite(primaryHex, 0.65);
    const badgeTextHex =
      getRelativeLuminance(primaryHex) > 0.45 ? FALLBACK_DARK_HEX : primaryHex;

    page.drawRectangle({
      x: centerX - badgeW / 2,
      y: badgeY,
      width: badgeW,
      height: badgeH,
      color: hexToRgb(badgeBgHex),
      borderColor: hexToRgb(badgeBorderHex),
      borderWidth: 0.65,
    });

    drawCenteredTextLine(
      page,
      safeBadgeText,
      centerX,
      badgeY + mm(1.8),
      resources.boldFont,
      badgeFontSize,
      hexToRgb(badgeTextHex),
    );

    bodyCursorY -= badgeH + badgeGap;
  }

  // İnce çerçeveli kare QR kod
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = bodyCursorY - qrFrameSize;

  page.drawRectangle({
    x: qrFrameX,
    y: qrFrameY,
    width: qrFrameSize,
    height: qrFrameSize,
    color: whiteRgb,
    borderColor: borderRgb,
    borderWidth: 0.75,
  });

  const qrPadding = mm(2.2);
  const qrInnerSize = qrFrameSize - qrPadding * 2;
  page.drawImage(resources.qrImage, {
    x: qrFrameX + qrPadding,
    y: qrFrameY + qrPadding,
    width: qrInnerSize,
    height: qrInnerSize,
  });

  bodyCursorY = qrFrameY - qrToHeadlineGap;

  for (const line of headlineLines) {
    drawCenteredTextLine(
      page,
      line,
      centerX,
      bodyCursorY,
      resources.boldFont,
      headlineFontSize,
      hexToRgb(
        getRelativeLuminance(primaryHex) > 0.45 ? FALLBACK_DARK_HEX : primaryHex,
      ),
    );
    bodyCursorY -= headlineLineHeight;
  }

  bodyCursorY -= mm(0.8);

  for (const line of ctaLines) {
    drawCenteredTextLine(
      page,
      line,
      centerX,
      bodyCursorY,
      resources.regularFont,
      ctaFontSize,
      mutedRgb,
    );
    bodyCursorY -= ctaLineHeight;
  }

  bodyCursorY -= mm(1);

  drawCenteredTextLine(
    page,
    urlLine,
    centerX,
    bodyCursorY,
    resources.regularFont,
    urlFontSize,
    rgb(0.47, 0.53, 0.61),
  );

  page.pushOperators(popGraphicsState());
}

function drawA4CutMarks(page: PDFPage, offsetY: number): void {
  const markColor = rgb(0.58, 0.63, 0.7);
  const markLen = mm(3.2);
  const pageW = mm(210);
  const midX = mm(105);
  const topY = offsetY + mm(296);
  const midY = offsetY + mm(148);
  const bottomY = offsetY;

  const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [
    // Dış köşe ve kenar birleşim işaretleri
    { x1: 0, y1: bottomY, x2: markLen, y2: bottomY },
    { x1: 0, y1: bottomY, x2: 0, y2: bottomY + markLen },

    { x1: pageW - markLen, y1: bottomY, x2: pageW, y2: bottomY },
    { x1: pageW, y1: bottomY, x2: pageW, y2: bottomY + markLen },

    { x1: 0, y1: topY, x2: markLen, y2: topY },
    { x1: 0, y1: topY - markLen, x2: 0, y2: topY },

    { x1: pageW - markLen, y1: topY, x2: pageW, y2: topY },
    { x1: pageW, y1: topY - markLen, x2: pageW, y2: topY },

    // Üst / Alt / Sol / Sağ orta kesim birleşimleri
    { x1: midX - markLen, y1: bottomY, x2: midX + markLen, y2: bottomY },
    { x1: midX, y1: bottomY, x2: midX, y2: bottomY + markLen },

    { x1: midX - markLen, y1: topY, x2: midX + markLen, y2: topY },
    { x1: midX, y1: topY - markLen, x2: midX, y2: topY },

    { x1: 0, y1: midY, x2: markLen, y2: midY },
    { x1: pageW - markLen, y1: midY, x2: pageW, y2: midY },

    // Merkez artı (+) kesim işareti
    { x1: midX - markLen, y1: midY, x2: midX + markLen, y2: midY },
    { x1: midX, y1: midY - markLen, x2: midX, y2: midY + markLen },
  ];

  for (const seg of segments) {
    page.drawLine({
      start: { x: seg.x1, y: seg.y1 },
      end: { x: seg.x2, y: seg.y2 },
      thickness: 0.5,
      color: markColor,
    });
  }
}

function drawTableTentFoldGuide(page: PDFPage, regularFont: PDFFont): void {
  const foldY = mm(148.5);
  const pageW = mm(210);
  const guideColor = rgb(0.55, 0.6, 0.67);

  page.drawLine({
    start: { x: mm(4), y: foldY },
    end: { x: pageW - mm(4), y: foldY },
    thickness: 0.6,
    color: guideColor,
    dashArray: [4, 3],
  });

  const label = "Katlama Çizgisi";
  const fontSize = 6.5;
  const labelW = regularFont.widthOfTextAtSize(label, fontSize);
  const padX = mm(2);

  page.drawRectangle({
    x: mm(10),
    y: foldY - mm(2.2),
    width: labelW + padX * 2,
    height: mm(4.4),
    color: rgb(1, 1, 1),
  });

  page.drawText(label, {
    x: mm(10) + padX,
    y: foldY - mm(1),
    size: fontSize,
    font: regularFont,
    color: guideColor,
  });
}

export class PdfLibQrGeneratorService implements IQrPdfGeneratorService {
  async generatePdf(payload: QrPrintCardPayload): Promise<Uint8Array> {
    const [{ regularBytes, boldBytes }, qrPngBuffer] = await Promise.all([
      loadFontBytes(),
      QRCode.toBuffer(payload.qrUrl, {
        type: "png",
        width: 900,
        margin: 1,
        errorCorrectionLevel: "M",
        color: {
          dark: resolveQrDarkHex(
            payload.primaryColor,
            payload.options.useBrandColorForQr,
          ),
          light: "#FFFFFF",
        },
      }),
    ]);

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    pdfDoc.setTitle(`${payload.restaurantName} - QR Menü Kartı`);
    pdfDoc.setSubject("Baskıya Hazır QR Menü Kartı");
    pdfDoc.setCreator("MenüPanel");

    const [regularFont, boldFont, qrImage, logoImage] = await Promise.all([
      pdfDoc.embedFont(regularBytes),
      pdfDoc.embedFont(boldBytes),
      pdfDoc.embedPng(qrPngBuffer),
      embedLogoIfAvailable(pdfDoc, payload.logoUrl, payload.options.showLogo),
    ]);

    const resources: DrawCardResources = {
      regularFont,
      boldFont,
      qrImage,
      logoImage,
    };

    switch (payload.options.format) {
      case "a6_single": {
        const pageWidth = mm(105);
        const pageHeight = mm(148);
        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        drawCardInRect(page, resources, payload, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
          rotationDeg: 0,
        });
        break;
      }

      case "a4_4up": {
        const page = pdfDoc.addPage([mm(210), mm(297)]);
        const cardW = mm(105);
        const cardH = mm(148);
        const offsetY = mm(0.5);

        const cells: CardRect[] = [
          { x: 0, y: offsetY + cardH, width: cardW, height: cardH, rotationDeg: 0 },
          { x: cardW, y: offsetY + cardH, width: cardW, height: cardH, rotationDeg: 0 },
          { x: 0, y: offsetY, width: cardW, height: cardH, rotationDeg: 0 },
          { x: cardW, y: offsetY, width: cardW, height: cardH, rotationDeg: 0 },
        ];

        for (const cell of cells) {
          drawCardInRect(page, resources, payload, cell);
        }

        if (payload.options.showCutMarks) {
          drawA4CutMarks(page, offsetY);
        }
        break;
      }

      case "table_tent_a4": {
        const page = pdfDoc.addPage([mm(210), mm(297)]);
        const halfH = mm(148.5);
        const fullW = mm(210);

        // Alt yarı: düz okunur ön yüz
        drawCardInRect(page, resources, payload, {
          x: 0,
          y: 0,
          width: fullW,
          height: halfH,
          rotationDeg: 0,
        });

        // Üst yarı: katlandığında düz okunması için 180° döndürülmüş arka yüz
        drawCardInRect(page, resources, payload, {
          x: 0,
          y: halfH,
          width: fullW,
          height: halfH,
          rotationDeg: 180,
        });

        if (payload.options.showCutMarks) {
          drawTableTentFoldGuide(page, regularFont);
        }
        break;
      }
    }

    return pdfDoc.save();
  }
}
