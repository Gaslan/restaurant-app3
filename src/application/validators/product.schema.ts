import { z } from "zod";
import {
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  TGK_ALLERGENS,
  type AllergenKey,
  type DietaryNoticeKey,
  type ProductTagKey,
} from "@/core/domain";
import { reorderSchema } from "./menu.schema";
import { entityIdSchema, imageAssetSchema } from "./restaurant.schema";

const ALLERGEN_KEYS = TGK_ALLERGENS.map((item) => item.key) as [
  AllergenKey,
  ...AllergenKey[],
];

const DIETARY_KEYS = DIETARY_NOTICES.map((item) => item.key) as [
  DietaryNoticeKey,
  ...DietaryNoticeKey[],
];

const PRODUCT_TAG_KEYS = PRODUCT_TAGS.map((item) => item.key) as [
  ProductTagKey,
  ...ProductTagKey[],
];

export const allergenKeySchema = z.enum(ALLERGEN_KEYS, {
  error: "Geçersiz alerjen anahtarı. Yalnızca TGK 14 alerjen kataloğu kullanılabilir.",
});

export const dietaryNoticeKeySchema = z.enum(DIETARY_KEYS, {
  error: "Geçersiz beslenme bildirimi anahtarı.",
});

export const productTagKeySchema = z.enum(PRODUCT_TAG_KEYS, {
  error: "Geçersiz ürün etiketi anahtarı.",
});

export const priceVariationSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Varyasyon kimliği zorunludur.")
    .max(80, "Varyasyon kimliği en fazla 80 karakter olabilir."),
  label: z
    .string()
    .trim()
    .min(1, "Varyasyon adı zorunludur.")
    .max(60, "Varyasyon adı en fazla 60 karakter olabilir."),
  price: z
    .number({ error: "Geçerli bir fiyat girin." })
    .finite("Geçerli bir fiyat girin.")
    .min(0, "Fiyat 0 veya daha büyük olmalıdır."),
  isDefault: z.boolean().default(false),
});

const variationsListSchema = z
  .array(priceVariationSchema)
  .max(20, "En fazla 20 fiyat varyasyonu ekleyebilirsiniz.")
  .refine(
    (items) => items.filter((item) => item.isDefault).length <= 1,
    "En fazla 1 varsayılan fiyat varyasyonu seçilebilir.",
  );

const baseProductFields = {
  name: z
    .string()
    .trim()
    .min(2, "Ürün adı en az 2 karakter olmalıdır.")
    .max(100, "Ürün adı en fazla 100 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(600, "Açıklama en fazla 600 karakter olabilir.")
    .optional()
    .default(""),
  price: z
    .number({ error: "Geçerli bir fiyat girin." })
    .finite("Geçerli bir fiyat girin.")
    .min(0, "Fiyat 0 veya daha büyük olmalıdır."),
  variations: variationsListSchema.optional().default([]),
  allergenKeys: z
    .array(allergenKeySchema)
    .optional()
    .default([])
    .transform((keys) => Array.from(new Set(keys))),
  dietaryKeys: z
    .array(dietaryNoticeKeySchema)
    .optional()
    .default([])
    .transform((keys) => Array.from(new Set(keys))),
  tagKeys: z
    .array(productTagKeySchema)
    .optional()
    .default([])
    .transform((keys) => Array.from(new Set(keys))),
};

export const createProductSchema = z.object({
  ...baseProductFields,
  image: imageAssetSchema.nullable().optional().default(null),
  isActive: z.boolean().optional().default(true),
  isSoldOut: z.boolean().optional().default(false),
});

export const updateProductSchema = z.object({
  ...baseProductFields,
  targetCategoryId: entityIdSchema.optional(),
  image: imageAssetSchema.nullable(),
  isActive: z.boolean(),
  isSoldOut: z.boolean(),
});

export const toggleProductActiveSchema = z.object({
  isActive: z.boolean(),
});

export const toggleProductSoldOutSchema = z.object({
  isSoldOut: z.boolean(),
});

export const updateProductPriceSchema = z.object({
  price: z
    .number({ error: "Geçerli bir fiyat girin." })
    .finite("Geçerli bir fiyat girin.")
    .min(0, "Fiyat 0 veya daha büyük olmalıdır.")
    .max(10_000_000, "Fiyat çok yüksek."),
});

export const reorderProductSchema = reorderSchema;

export const moveProductSchema = z
  .object({
    productId: entityIdSchema,
    targetCategoryId: entityIdSchema,
    prevSortOrder: z
      .string()
      .min(1, "Geçersiz sıralama anahtarı.")
      .nullable(),
    nextSortOrder: z
      .string()
      .min(1, "Geçersiz sıralama anahtarı.")
      .nullable(),
  })
  .refine(
    (value) =>
      value.prevSortOrder === null ||
      value.nextSortOrder === null ||
      value.prevSortOrder < value.nextSortOrder,
    {
      message: "Geçersiz sıralama aralığı.",
      path: ["nextSortOrder"],
    },
  );

export type CreateProductFormInput = z.input<typeof createProductSchema>;
export type CreateProductValidatedInput = z.output<typeof createProductSchema>;
export type UpdateProductFormInput = z.input<typeof updateProductSchema>;
export type UpdateProductValidatedInput = z.output<typeof updateProductSchema>;
export type ReorderProductInput = z.output<typeof reorderProductSchema>;
export type MoveProductInput = z.output<typeof moveProductSchema>;
