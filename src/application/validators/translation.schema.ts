import { z } from "zod";
import { entityIdSchema } from "./restaurant.schema";

export const targetLocaleSchema = z.enum(["en", "de", "ar", "ru"], {
  error: "Geçersiz hedef dil kodu.",
});

export const translationModeSchema = z.enum(
  ["missing_only", "overwrite_all"],
  {
    error: "Geçersiz çeviri modu.",
  },
);

export const autoTranslateSchema = z.object({
  targetLocale: targetLocaleSchema,
  mode: translationModeSchema,
});

export const toggleLocalePublishSchema = z.object({
  targetLocale: targetLocaleSchema,
  isPublished: z.boolean(),
});

const localizedTextPatchSchema = z.object({
  name: z
    .string()
    .trim()
    .max(120, "Ad çevirisi en fazla 120 karakter olabilir.")
    .optional(),
  description: z
    .string()
    .trim()
    .max(600, "Açıklama çevirisi en fazla 600 karakter olabilir.")
    .optional(),
});

const productLocalizedPatchSchema = localizedTextPatchSchema.extend({
  variationLabels: z
    .record(
      entityIdSchema,
      z
        .string()
        .trim()
        .max(80, "Varyasyon etiketi en fazla 80 karakter olabilir."),
    )
    .optional(),
  optionGroupNames: z
    .record(
      entityIdSchema,
      z
        .string()
        .trim()
        .max(80, "Opsiyon grubu adı en fazla 80 karakter olabilir."),
    )
    .optional(),
  optionItemNames: z
    .record(
      entityIdSchema,
      z
        .string()
        .trim()
        .max(80, "Opsiyon seçeneği adı en fazla 80 karakter olabilir."),
    )
    .optional(),
});

export const saveManualTranslationsSchema = z.object({
  targetLocale: targetLocaleSchema,
  slogan: z
    .string()
    .trim()
    .max(200, "Slogan çevirisi en fazla 200 karakter olabilir.")
    .optional(),
  menus: z.record(entityIdSchema, localizedTextPatchSchema).optional(),
  categories: z.record(entityIdSchema, localizedTextPatchSchema).optional(),
  products: z.record(entityIdSchema, productLocalizedPatchSchema).optional(),
});

export type AutoTranslateInput = z.output<typeof autoTranslateSchema>;
export type ToggleLocalePublishInput = z.output<
  typeof toggleLocalePublishSchema
>;
export type SaveManualTranslationsInput = z.output<
  typeof saveManualTranslationsSchema
>;
