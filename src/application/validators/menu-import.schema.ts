import { z } from "zod";
import { allergenKeySchema, dietaryNoticeKeySchema } from "./product.schema";
import { entityIdSchema } from "./restaurant.schema";

const extractionConfidenceSchema = z.enum(["high", "medium", "low"]);

const extractedVariationDraftSchema = z.object({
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
    .number({ error: "Geçerli bir varyasyon fiyatı girin." })
    .finite("Geçerli bir varyasyon fiyatı girin.")
    .min(0, "Varyasyon fiyatı 0 veya daha büyük olmalıdır.")
    .max(10_000_000, "Varyasyon fiyatı çok yüksek."),
});

const extractedProductDraftSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Ürün kimliği zorunludur.")
    .max(80, "Ürün kimliği en fazla 80 karakter olabilir."),
  name: z
    .string()
    .trim()
    .min(2, "Ürün adı en az 2 karakter olmalıdır.")
    .max(100, "Ürün adı en fazla 100 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(600, "Ürün açıklaması en fazla 600 karakter olabilir.")
    .optional()
    .default(""),
  price: z
    .number({ error: "Geçerli bir fiyat girin." })
    .finite("Geçerli bir fiyat girin.")
    .min(0, "Fiyat 0 veya daha büyük olmalıdır.")
    .max(10_000_000, "Ürün fiyatı çok yüksek."),
  variations: z
    .array(extractedVariationDraftSchema)
    .max(20, "Bir üründe en fazla 20 varyasyon olabilir.")
    .optional()
    .default([]),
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
  confidence: extractionConfidenceSchema.default("medium"),
  reviewNote: z
    .string()
    .trim()
    .max(200, "Kontrol notu en fazla 200 karakter olabilir.")
    .optional(),
});

const extractedCategoryDraftSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Kategori kimliği zorunludur.")
    .max(80, "Kategori kimliği en fazla 80 karakter olabilir."),
  name: z
    .string()
    .trim()
    .min(2, "Kategori adı en az 2 karakter olmalıdır.")
    .max(80, "Kategori adı en fazla 80 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(300, "Kategori açıklaması en fazla 300 karakter olabilir.")
    .optional()
    .default(""),
  products: z
    .array(extractedProductDraftSchema)
    .min(1, "Her kategoride en az 1 ürün bulunmalıdır.")
    .max(300, "Bir kategoride en fazla 300 ürün olabilir."),
});

export const commitMenuImportSchema = z
  .object({
    targetMode: z.enum(["new_menu", "existing_menu"], {
      error: "Geçerli bir içe aktarma hedefi seçin.",
    }),
    existingMenuId: entityIdSchema.optional(),
    newMenuName: z
      .string()
      .trim()
      .max(80, "Menü adı en fazla 80 karakter olabilir.")
      .optional(),
    newMenuDescription: z
      .string()
      .trim()
      .max(300, "Menü açıklaması en fazla 300 karakter olabilir.")
      .optional()
      .default(""),
    importAsActive: z.boolean().default(false),
    categories: z
      .array(extractedCategoryDraftSchema)
      .min(1, "İçe aktarılacak en az 1 kategori bulunmalıdır.")
      .max(50, "Tek seferde en fazla 50 kategori içe aktarabilirsiniz."),
  })
  .superRefine((data, ctx) => {
    if (data.targetMode === "new_menu") {
      if (!data.newMenuName || data.newMenuName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Yeni menü adı en az 2 karakter olmalıdır.",
          path: ["newMenuName"],
        });
      }
    } else if (!data.existingMenuId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Lütfen mevcut menülerden birini seçin.",
        path: ["existingMenuId"],
      });
    }

    const totalProducts = data.categories.reduce(
      (sum, category) => sum + category.products.length,
      0,
    );

    if (totalProducts < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "İçe aktarılacak en az 1 ürün bulunmalıdır.",
        path: ["categories"],
      });
    }

    if (totalProducts > 300) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tek seferde en fazla 300 ürün içe aktarabilirsiniz.",
        path: ["categories"],
      });
    }
  });

export type CommitMenuImportFormInput = z.input<typeof commitMenuImportSchema>;
export type CommitMenuImportValidatedInput = z.output<
  typeof commitMenuImportSchema
>;
