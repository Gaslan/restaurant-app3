import { z } from "zod";
import {
  DEFAULT_QR_PRINT_CTA_TEXT,
  DEFAULT_QR_PRINT_HEADLINE,
  QR_CARD_STYLES,
  QR_PRINT_FORMATS,
  type QrPrintOptions,
} from "@/core/domain/qr-print";

export const qrPrintOptionsSchema = z.object({
  format: z
    .enum(QR_PRINT_FORMATS, {
      error: "Geçersiz baskı formatı seçildi.",
    })
    .default("a6_single"),
  style: z
    .enum(QR_CARD_STYLES, {
      error: "Geçersiz kart stili seçildi.",
    })
    .default("minimal_frame"),
  headline: z
    .string()
    .trim()
    .min(1, "Üst başlık boş bırakılamaz.")
    .max(60, "Üst başlık en fazla 60 karakter olabilir.")
    .default(DEFAULT_QR_PRINT_HEADLINE),
  ctaText: z
    .string()
    .trim()
    .min(1, "Alt çağrı metni boş bırakılamaz.")
    .max(120, "Alt çağrı metni en fazla 120 karakter olabilir.")
    .default(DEFAULT_QR_PRINT_CTA_TEXT),
  tableLabel: z
    .string()
    .trim()
    .max(24, "Masa etiketi en fazla 24 karakter olabilir.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  showLogo: z.boolean().default(true),
  showSlogan: z.boolean().default(true),
  showWifi: z.boolean().default(false),
  useBrandColorForQr: z.boolean().default(true),
  showCutMarks: z.boolean().default(true),
});

export type QrPrintOptionsInput = z.input<typeof qrPrintOptionsSchema>;
export type ValidatedQrPrintOptions = z.output<typeof qrPrintOptionsSchema> &
  QrPrintOptions;
