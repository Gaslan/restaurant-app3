"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Download,
  FileText,
  Grid2x2,
  Loader2,
  Scissors,
  Tent,
  Wifi,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_QR_PRINT_CTA_TEXT,
  DEFAULT_QR_PRINT_HEADLINE,
  DEFAULT_RESTAURANT_BRANDING,
  type QrCardStyle,
  type QrPrintFormat,
  type QrPrintOptions,
  type Restaurant,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface QrPrintStudioProps {
  restaurant: Restaurant;
  publicUrl: string;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const FALLBACK_DARK_HEX = "#0F172A";

function normalizeHexColor(hex: string | undefined | null): string {
  if (!hex) return FALLBACK_DARK_HEX;
  const trimmed = hex.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : FALLBACK_DARK_HEX;
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function getRelativeLuminance(hex: string): number {
  const normalized = normalizeHexColor(hex);
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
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
  return getRelativeLuminance(normalized) > 0.25
    ? FALLBACK_DARK_HEX
    : normalized;
}

function getRestaurantInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) return words[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toLocaleUpperCase("tr-TR");
}

function triggerPdfDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

interface CardFacePreviewProps {
  restaurant: Restaurant;
  publicUrl: string;
  displayUrl: string;
  options: QrPrintOptions;
  primaryColor: string;
  qrColor: string;
  headerContrastText: string;
  compact?: boolean;
}

function CardFacePreview({
  restaurant,
  publicUrl,
  displayUrl,
  options,
  primaryColor,
  qrColor,
  headerContrastText,
  compact = false,
}: CardFacePreviewProps) {
  const hasLogo = Boolean(restaurant.logo?.url);
  const slogan = restaurant.description?.trim() ?? "";
  const wifiSsid = restaurant.guestFeatures?.wifi?.ssid?.trim() ?? "";
  const wifiPassword = restaurant.guestFeatures?.wifi?.password?.trim() ?? "";
  const showWifiBox = options.showWifi && Boolean(wifiSsid);
  const tableLabel = options.tableLabel?.trim() ?? "";
  const isLightPrimary = getRelativeLuminance(primaryColor) > 0.45;
  const readableBrandHex = isLightPrimary ? FALLBACK_DARK_HEX : primaryColor;
  const qrSize = compact ? 116 : 138;

  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden border"
      style={{
        backgroundColor: "#ffffff",
        color: "#0f172a",
        borderColor: "#d6dde6",
      }}
    >
      {/* Üst Başlık / Marka Alanı */}
      {options.style === "brand_header" ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center px-4 text-center",
            compact ? "py-3" : "py-4",
          )}
          style={{
            backgroundColor: primaryColor,
            color: headerContrastText,
          }}
        >
          {options.showLogo ? (
            hasLogo && restaurant.logo ? (
              <div
                className={cn(
                  "mb-1.5 flex items-center justify-center overflow-hidden rounded-md border p-1",
                  compact ? "size-9" : "size-11",
                )}
                style={{
                  backgroundColor: "#ffffff",
                  borderColor: "#d6dde6",
                }}
              >
                <Image
                  src={restaurant.logo.url}
                  alt={restaurant.name}
                  width={44}
                  height={44}
                  unoptimized
                  className="size-full object-contain"
                />
              </div>
            ) : (
              <div
                className={cn(
                  "mb-1.5 flex items-center justify-center rounded-full border text-xs font-bold",
                  compact ? "size-8" : "size-10",
                )}
                style={{
                  backgroundColor:
                    headerContrastText === "#FFFFFF"
                      ? "#FFFFFF"
                      : FALLBACK_DARK_HEX,
                  color:
                    headerContrastText === "#FFFFFF"
                      ? primaryColor
                      : "#FFFFFF",
                  borderColor: headerContrastText,
                }}
              >
                {getRestaurantInitials(restaurant.name)}
              </div>
            )
          ) : null}

          <p
            className={cn(
              "line-clamp-2 font-bold tracking-tight",
              compact ? "text-xs leading-tight" : "text-sm leading-snug",
            )}
          >
            {restaurant.name}
          </p>
          {options.showSlogan && slogan ? (
            <p
              className="mt-0.5 line-clamp-2 max-w-[260px] text-[10px] leading-tight"
              style={{
                color:
                  headerContrastText === "#FFFFFF"
                    ? "rgba(255,255,255,0.88)"
                    : "rgba(15,23,42,0.75)",
              }}
            >
              {slogan}
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: primaryColor }}
          />
          <div
            className={cn(
              "flex flex-col items-center px-4 text-center",
              compact ? "pt-2.5 pb-1" : "pt-3.5 pb-1.5",
            )}
          >
            {options.showLogo ? (
              hasLogo && restaurant.logo ? (
                <div
                  className={cn(
                    "mb-1.5 flex items-center justify-center overflow-hidden rounded-md border p-1",
                    compact ? "size-9" : "size-11",
                  )}
                  style={{
                    backgroundColor: "#ffffff",
                    borderColor: "#d6dde6",
                  }}
                >
                  <Image
                    src={restaurant.logo.url}
                    alt={restaurant.name}
                    width={44}
                    height={44}
                    unoptimized
                    className="size-full object-contain"
                  />
                </div>
              ) : (
                <div
                  className={cn(
                    "mb-1.5 flex items-center justify-center rounded-full border text-xs font-bold",
                    compact ? "size-8" : "size-10",
                  )}
                  style={{
                    backgroundColor: primaryColor,
                    color: headerContrastText,
                    borderColor: "#d6dde6",
                  }}
                >
                  {getRestaurantInitials(restaurant.name)}
                </div>
              )
            ) : null}

            <p
              className={cn(
                "line-clamp-2 font-bold tracking-tight",
                compact ? "text-xs leading-tight" : "text-sm leading-snug",
              )}
              style={{ color: FALLBACK_DARK_HEX }}
            >
              {restaurant.name}
            </p>
            {options.showSlogan && slogan ? (
              <p
                className="mt-0.5 line-clamp-2 max-w-[260px] text-[10px] leading-tight"
                style={{ color: "#64748b" }}
              >
                {slogan}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {/* Orta QR ve Çağrı Alanı */}
      <div
        className={cn(
          "flex flex-1 flex-col items-center justify-center px-4 text-center",
          compact ? "gap-1.5 py-2" : "gap-2 py-2.5",
        )}
      >
        {tableLabel ? (
          <span
            className="inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-semibold"
            style={{
              borderColor: `${primaryColor}55`,
              backgroundColor: `${primaryColor}12`,
              color: readableBrandHex,
            }}
          >
            {tableLabel}
          </span>
        ) : null}

        <div
          className="rounded-sm border p-2"
          style={{
            backgroundColor: "#ffffff",
            borderColor: "#d6dde6",
          }}
        >
          <QRCodeSVG
            value={publicUrl}
            size={qrSize}
            level="M"
            fgColor={qrColor}
            bgColor="#ffffff"
            marginSize={1}
          />
        </div>

        <div className="space-y-0.5">
          <p
            className={cn(
              "line-clamp-2 font-bold",
              compact ? "text-[11px]" : "text-xs",
            )}
            style={{ color: readableBrandHex }}
          >
            {options.headline.trim() || DEFAULT_QR_PRINT_HEADLINE}
          </p>
          <p
            className="mx-auto line-clamp-2 max-w-[240px] text-[10px] leading-tight"
            style={{ color: "#64748b" }}
          >
            {options.ctaText.trim() || DEFAULT_QR_PRINT_CTA_TEXT}
          </p>
          <p
            className="truncate font-mono text-[9px]"
            style={{ color: "#94a3b8" }}
          >
            {displayUrl}
          </p>
        </div>
      </div>

      {/* Alt Wi-Fi Kutusu */}
      {showWifiBox ? (
        <div className="px-4 pb-3">
          <div
            className="mx-auto flex max-w-[250px] flex-col items-center rounded-sm border px-2.5 py-1.5 text-center"
            style={{
              backgroundColor: "#f8fafc",
              borderColor: "#d6dde6",
            }}
          >
            <span
              className="flex items-center gap-1 text-[10px] font-semibold"
              style={{ color: FALLBACK_DARK_HEX }}
            >
              <Wifi className="size-3" />
              <span className="truncate">Wi-Fi: {wifiSsid}</span>
            </span>
            <span className="truncate text-[9px]" style={{ color: "#64748b" }}>
              {wifiPassword
                ? `Şifre: ${wifiPassword}`
                : tr.qr.printStudio.wifiNoPassword}
            </span>
          </div>
        </div>
      ) : (
        <div className="h-2" />
      )}
    </div>
  );
}

const FORMAT_OPTIONS: ReadonlyArray<{
  id: QrPrintFormat;
  title: string;
  dimensions: string;
  hint: string;
  icon: typeof FileText;
}> = [
  {
    id: "a6_single",
    title: tr.qr.printStudio.formats.a6_single.title,
    dimensions: tr.qr.printStudio.formats.a6_single.dimensions,
    hint: tr.qr.printStudio.formats.a6_single.hint,
    icon: FileText,
  },
  {
    id: "a4_4up",
    title: tr.qr.printStudio.formats.a4_4up.title,
    dimensions: tr.qr.printStudio.formats.a4_4up.dimensions,
    hint: tr.qr.printStudio.formats.a4_4up.hint,
    icon: Grid2x2,
  },
  {
    id: "table_tent_a4",
    title: tr.qr.printStudio.formats.table_tent_a4.title,
    dimensions: tr.qr.printStudio.formats.table_tent_a4.dimensions,
    hint: tr.qr.printStudio.formats.table_tent_a4.hint,
    icon: Tent,
  },
];

const STYLE_OPTIONS: ReadonlyArray<{
  id: QrCardStyle;
  title: string;
  description: string;
}> = [
  {
    id: "minimal_frame",
    title: tr.qr.printStudio.styles.minimal_frame.title,
    description: tr.qr.printStudio.styles.minimal_frame.description,
  },
  {
    id: "brand_header",
    title: tr.qr.printStudio.styles.brand_header.title,
    description: tr.qr.printStudio.styles.brand_header.description,
  },
];

export function QrPrintStudio({ restaurant, publicUrl }: QrPrintStudioProps) {
  const hasLogo = Boolean(restaurant.logo?.url);
  const hasSlogan = Boolean(restaurant.description?.trim());
  const hasWifi = Boolean(restaurant.guestFeatures?.wifi?.ssid?.trim());

  const [options, setOptions] = useState<QrPrintOptions>({
    format: "a6_single",
    style: "minimal_frame",
    headline: DEFAULT_QR_PRINT_HEADLINE,
    ctaText: DEFAULT_QR_PRINT_CTA_TEXT,
    tableLabel: "",
    showLogo: hasLogo,
    showSlogan: hasSlogan,
    showWifi: hasWifi && Boolean(restaurant.guestFeatures?.wifi?.isVisible),
    useBrandColorForQr: true,
    showCutMarks: true,
  });
  const [isDownloading, setIsDownloading] = useState(false);

  const primaryColor = normalizeHexColor(
    restaurant.branding?.primaryColor ||
      DEFAULT_RESTAURANT_BRANDING.primaryColor,
  );
  const headerContrastText = getContrastTextColor(primaryColor);
  const qrColor = resolveQrDarkHex(primaryColor, options.useBrandColorForQr);
  const displayUrl = publicUrl.replace(/^https?:\/\//i, "");
  const supportsCutMarks =
    options.format === "a4_4up" || options.format === "table_tent_a4";

  const activeFormatMeta =
    FORMAT_OPTIONS.find((item) => item.id === options.format) ??
    FORMAT_OPTIONS[0];

  function updateOption<K extends keyof QrPrintOptions>(
    key: K,
    value: QrPrintOptions[K],
  ) {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  async function handleDownloadPdf() {
    if (isDownloading) return;

    const trimmedHeadline = options.headline.trim();
    const trimmedCta = options.ctaText.trim();
    if (!trimmedHeadline || !trimmedCta) {
      toast.error("Üst başlık ve alt çağrı metni boş bırakılamaz.");
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(
        `/api/dashboard/restaurants/${restaurant.id}/qr/pdf`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...options,
            headline: trimmedHeadline,
            ctaText: trimmedCta,
            tableLabel: options.tableLabel?.trim() || undefined,
          }),
        },
      );

      if (!response.ok) {
        let errorMessage: string = tr.qr.printStudio.downloadPdfError;
        try {
          const errorJson = (await response.json()) as { error?: string };
          if (errorJson?.error) {
            errorMessage = errorJson.error;
          }
        } catch {
          // JSON parse edilemezse genel hata mesajını koru.
        }
        toast.error(errorMessage);
        return;
      }

      const pdfBlob = await response.blob();
      const filename = `${restaurant.slug}-${options.format}.pdf`;
      triggerPdfDownload(pdfBlob, filename);
      toast.success(tr.qr.printStudio.downloadPdfSuccess);
    } catch {
      toast.error(tr.qr.printStudio.downloadPdfError);
    } finally {
      setIsDownloading(false);
    }
  }

  const settingsHref = `/dashboard/${restaurant.id}/settings`;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Sol Panel: Baskı Ayarları */}
      <div className="space-y-5 rounded-lg border border-border bg-card p-5 lg:col-span-5">
        {/* Format Seçici */}
        <div className="space-y-2.5">
          <Label className="text-xs font-semibold tracking-tight text-foreground">
            {tr.qr.printStudio.formatSectionTitle}
          </Label>
          <div className="grid grid-cols-1 gap-2">
            {FORMAT_OPTIONS.map((item) => {
              const Icon = item.icon;
              const isSelected = options.format === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateOption("format", item.id)}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isSelected
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted/40",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        isSelected ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {item.dimensions}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full border",
                      isSelected
                        ? "border-primary bg-primary"
                        : "border-border bg-transparent",
                    )}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <Separator />

        {/* Stil Seçici */}
        <div className="space-y-2.5">
          <Label className="text-xs font-semibold tracking-tight text-foreground">
            {tr.qr.printStudio.styleSectionTitle}
          </Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STYLE_OPTIONS.map((item) => {
              const isSelected = options.style === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateOption("style", item.id)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background hover:bg-muted/40",
                  )}
                >
                  <p className="text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <Separator />

        {/* Metin Alanları */}
        <div className="space-y-3.5">
          <Label className="text-xs font-semibold tracking-tight text-foreground">
            {tr.qr.printStudio.textsSectionTitle}
          </Label>

          <div className="space-y-1.5">
            <Label htmlFor="qr-print-headline" className="text-xs">
              {tr.qr.printStudio.headlineLabel}
            </Label>
            <Input
              id="qr-print-headline"
              value={options.headline}
              maxLength={60}
              placeholder={tr.qr.printStudio.headlinePlaceholder}
              onChange={(event) => updateOption("headline", event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qr-print-cta" className="text-xs">
              {tr.qr.printStudio.ctaLabel}
            </Label>
            <Input
              id="qr-print-cta"
              value={options.ctaText}
              maxLength={120}
              placeholder={tr.qr.printStudio.ctaPlaceholder}
              onChange={(event) => updateOption("ctaText", event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="qr-print-table-label" className="text-xs">
                {tr.qr.printStudio.tableLabel}
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {(options.tableLabel ?? "").length}/24
              </span>
            </div>
            <Input
              id="qr-print-table-label"
              value={options.tableLabel ?? ""}
              maxLength={24}
              placeholder={tr.qr.printStudio.tableLabelPlaceholder}
              onChange={(event) =>
                updateOption("tableLabel", event.target.value)
              }
            />
          </div>
        </div>

        <Separator />

        {/* Görünürlük Anahtarları */}
        <div className="space-y-3">
          <Label className="text-xs font-semibold tracking-tight text-foreground">
            {tr.qr.printStudio.togglesSectionTitle}
          </Label>

          <div className="divide-y divide-border rounded-lg border border-border bg-background">
            {/* Logo Göster */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="toggle-show-logo" className="text-sm font-medium">
                  {tr.qr.printStudio.showLogoLabel}
                </Label>
                {!hasLogo ? (
                  <p className="text-xs text-muted-foreground">
                    <Link
                      href={settingsHref}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {tr.qr.printStudio.showLogoMissing}
                    </Link>
                  </p>
                ) : null}
              </div>
              <Switch
                id="toggle-show-logo"
                checked={options.showLogo && hasLogo}
                disabled={!hasLogo}
                onCheckedChange={(checked) => updateOption("showLogo", checked)}
              />
            </div>

            {/* Slogan Göster */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor="toggle-show-slogan"
                  className="text-sm font-medium"
                >
                  {tr.qr.printStudio.showSloganLabel}
                </Label>
                {!hasSlogan ? (
                  <p className="text-xs text-muted-foreground">
                    <Link
                      href={settingsHref}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {tr.qr.printStudio.showSloganMissing}
                    </Link>
                  </p>
                ) : null}
              </div>
              <Switch
                id="toggle-show-slogan"
                checked={options.showSlogan && hasSlogan}
                disabled={!hasSlogan}
                onCheckedChange={(checked) =>
                  updateOption("showSlogan", checked)
                }
              />
            </div>

            {/* Wi-Fi Bilgisi */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="toggle-show-wifi" className="text-sm font-medium">
                  {tr.qr.printStudio.showWifiLabel}
                </Label>
                {!hasWifi ? (
                  <p className="text-xs text-muted-foreground">
                    <Link
                      href={settingsHref}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {tr.qr.printStudio.showWifiMissing}
                    </Link>
                  </p>
                ) : null}
              </div>
              <Switch
                id="toggle-show-wifi"
                checked={options.showWifi && hasWifi}
                disabled={!hasWifi}
                onCheckedChange={(checked) => updateOption("showWifi", checked)}
              />
            </div>

            {/* Marka Renginde QR */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <Label
                htmlFor="toggle-brand-qr"
                className="text-sm font-medium"
              >
                {tr.qr.printStudio.useBrandColorForQrLabel}
              </Label>
              <Switch
                id="toggle-brand-qr"
                checked={options.useBrandColorForQr}
                onCheckedChange={(checked) =>
                  updateOption("useBrandColorForQr", checked)
                }
              />
            </div>

            {/* Kesim / Katlama Çizgileri */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor="toggle-cut-marks"
                  className="text-sm font-medium"
                >
                  {tr.qr.printStudio.showCutMarksLabel}
                </Label>
                {!supportsCutMarks ? (
                  <p className="text-xs text-muted-foreground">
                    {tr.qr.printStudio.showCutMarksHint}
                  </p>
                ) : null}
              </div>
              <Switch
                id="toggle-cut-marks"
                checked={options.showCutMarks}
                disabled={!supportsCutMarks}
                onCheckedChange={(checked) =>
                  updateOption("showCutMarks", checked)
                }
              />
            </div>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={isDownloading}
          onClick={handleDownloadPdf}
        >
          {isDownloading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{tr.qr.printStudio.downloadingPdfButton}</span>
            </>
          ) : (
            <>
              <Download className="size-4" />
              <span>{tr.qr.printStudio.downloadPdfButton}</span>
            </>
          )}
        </Button>
      </div>

      {/* Sağ Panel: Canlı Önizleme */}
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-border bg-muted/30 p-6 lg:sticky lg:top-6 lg:col-span-7">
        {/* Üst Ölçü ve Baskı İpucu Bandı */}
        <div className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {activeFormatMeta.hint}
          </span>
          {options.format === "a4_4up" && options.showCutMarks ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
              <Scissors className="size-3.5" />
              <span>Kesim işaretli</span>
            </span>
          ) : null}
        </div>

        {/* Gerçek Orantılı Canlı Önizleme Tuvali */}
        {options.format === "table_tent_a4" ? (
          <div className="w-full max-w-[440px]">
            <div
              className="flex flex-col overflow-hidden border border-border"
              style={{ backgroundColor: "#ffffff" }}
            >
              {/* Üst Yarı: 180° Döndürülmüş Yüz Önizlemesi */}
              <div className="relative overflow-hidden border-b border-dashed border-border p-3">
                <div className="aspect-[210/148.5] w-full rotate-180 opacity-80">
                  <CardFacePreview
                    restaurant={restaurant}
                    publicUrl={publicUrl}
                    displayUrl={displayUrl}
                    options={options}
                    primaryColor={primaryColor}
                    qrColor={qrColor}
                    headerContrastText={headerContrastText}
                    compact
                  />
                </div>
                <div className="mt-1.5 text-center text-[11px] font-medium text-muted-foreground">
                  {tr.qr.printStudio.tentRotatedPreviewHint}
                </div>
              </div>

              {/* Katlama Çizgisi Göstergesi */}
              {options.showCutMarks ? (
                <div className="flex items-center justify-center gap-2 border-b border-dashed border-border bg-muted/40 px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  <Scissors className="size-3" />
                  <span>{tr.qr.printStudio.foldLineLabel}</span>
                </div>
              ) : null}

              {/* Alt Yarı: Düz Okunur Ön Yüz */}
              <div className="p-3">
                <div className="aspect-[210/148.5] w-full">
                  <CardFacePreview
                    restaurant={restaurant}
                    publicUrl={publicUrl}
                    displayUrl={displayUrl}
                    options={options}
                    primaryColor={primaryColor}
                    qrColor={qrColor}
                    headerContrastText={headerContrastText}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col items-center gap-3">
            <div className="relative w-full max-w-[340px]">
              {/* A4 4-up seçiliyken köşelerde ince kesim kılavuz çizgileri */}
              {options.format === "a4_4up" && options.showCutMarks ? (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -left-2 size-3 border-t border-l border-muted-foreground/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-2 size-3 border-t border-r border-muted-foreground/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -left-2 size-3 border-b border-l border-muted-foreground/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -bottom-2 size-3 border-r border-b border-muted-foreground/60"
                  />
                </>
              ) : null}

              <div
                className="aspect-[105/148] w-full border border-border p-3"
                style={{ backgroundColor: "#ffffff" }}
              >
                <CardFacePreview
                  restaurant={restaurant}
                  publicUrl={publicUrl}
                  displayUrl={displayUrl}
                  options={options}
                  primaryColor={primaryColor}
                  qrColor={qrColor}
                  headerContrastText={headerContrastText}
                />
              </div>
            </div>

            {options.format === "a4_4up" ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                {tr.qr.printStudio.a4GridPreviewHint}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
