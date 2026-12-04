export const QR_PRINT_FORMATS = [
  "a6_single",
  "a4_4up",
  "table_tent_a4",
] as const;

export type QrPrintFormat = (typeof QR_PRINT_FORMATS)[number];

export const QR_CARD_STYLES = ["minimal_frame", "brand_header"] as const;

export type QrCardStyle = (typeof QR_CARD_STYLES)[number];

export const DEFAULT_QR_PRINT_HEADLINE = "Dijital Menümüz";

export const DEFAULT_QR_PRINT_CTA_TEXT =
  "Menüyü görmek için telefon kameranızı okutun";

export interface QrPrintOptions {
  format: QrPrintFormat;
  style: QrCardStyle;
  headline: string;
  ctaText: string;
  tableLabel?: string;
  showLogo: boolean;
  showSlogan: boolean;
  showWifi: boolean;
  useBrandColorForQr: boolean;
  showCutMarks: boolean;
}

export interface QrPrintWifiInfo {
  ssid: string;
  password?: string;
}

export interface QrPrintCardPayload {
  restaurantName: string;
  slogan?: string;
  qrUrl: string;
  displayUrl: string;
  primaryColor: string;
  accentColor: string;
  logoUrl?: string | null;
  wifi?: QrPrintWifiInfo | null;
  options: QrPrintOptions;
}
