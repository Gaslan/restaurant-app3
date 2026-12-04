import { z } from "zod";
import {
  PRICE_ADJUSTMENT_MODES,
  PRICE_ROUNDING_RULES,
  type BulkPriceManualOverride,
  type BulkPriceRuleInput,
  type BulkPriceScope,
} from "@/core/domain";
import { entityIdSchema } from "./restaurant.schema";

export const bulkPriceScopeTypeSchema = z.enum(
  ["restaurant", "menu", "category"],
  {
    error: "Lütfen geçerli bir güncelleme kapsamı seçin.",
  },
);

export const priceAdjustmentModeSchema = z.enum(PRICE_ADJUSTMENT_MODES, {
  error: "Lütfen geçerli bir değişim türü seçin.",
});

export const priceRoundingRuleSchema = z.enum(PRICE_ROUNDING_RULES, {
  error: "Lütfen geçerli bir yuvarlama kuralı seçin.",
});

const overridePriceSchema = z
  .number({ error: "Lütfen geçerli bir fiyat girin." })
  .finite("Geçerli bir fiyat girin.")
  .min(0, "Fiyat 0'dan küçük olamaz.")
  .max(10_000_000, "Fiyat geçerli sınırlar içinde olmalıdır.");

export const productPriceOverrideSchema = z.object({
  productId: entityIdSchema,
  price: overridePriceSchema.optional(),
  variationPrices: z.record(entityIdSchema, overridePriceSchema).optional(),
});

export const bulkPriceUpdateSchema = z
  .object({
    scopeType: bulkPriceScopeTypeSchema,
    menuId: z.string().trim().optional(),
    categoryId: z.string().trim().optional(),
    mode: priceAdjustmentModeSchema,
    amount: z
      .number({ error: "Lütfen geçerli bir sayı girin." })
      .finite("Geçerli bir oran veya tutar girin."),
    rounding: priceRoundingRuleSchema,
    includeOptionGroups: z.boolean().default(false),
    includeInactive: z.boolean().default(true),
    overrides: z.array(productPriceOverrideSchema).max(5000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.amount === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Değişim oranı veya tutarı 0 olamaz.",
      });
    }

    if (data.mode === "percentage" && (data.amount < -90 || data.amount > 500)) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Yüzdelik değişim -%90 ile +%500 arasında olmalıdır.",
      });
    }

    if (
      data.mode === "fixed" &&
      (data.amount < -1_000_000 || data.amount > 1_000_000)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Sabit tutar değişimi geçerli aralıkta olmalıdır.",
      });
    }

    if (data.scopeType === "menu" || data.scopeType === "category") {
      if (!data.menuId || !entityIdSchema.safeParse(data.menuId).success) {
        ctx.addIssue({
          code: "custom",
          path: ["menuId"],
          message: "Lütfen geçerli bir menü seçin.",
        });
      }
    }

    if (data.scopeType === "category") {
      if (
        !data.categoryId ||
        !entityIdSchema.safeParse(data.categoryId).success
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["categoryId"],
          message: "Lütfen geçerli bir kategori seçin.",
        });
      }
    }
  });

export type BulkPriceUpdateFormInput = z.input<typeof bulkPriceUpdateSchema>;
export type BulkPriceUpdateInput = z.output<typeof bulkPriceUpdateSchema>;

export function toBulkPriceRuleInput(
  parsed: BulkPriceUpdateInput,
): BulkPriceRuleInput {
  let scope: BulkPriceScope;
  if (parsed.scopeType === "menu") {
    scope = { type: "menu", menuId: parsed.menuId ?? "" };
  } else if (parsed.scopeType === "category") {
    scope = {
      type: "category",
      menuId: parsed.menuId ?? "",
      categoryId: parsed.categoryId ?? "",
    };
  } else {
    scope = { type: "restaurant" };
  }

  return {
    scope,
    mode: parsed.mode,
    amount: parsed.amount,
    rounding: parsed.rounding,
    includeOptionGroups: parsed.includeOptionGroups,
    includeInactive: parsed.includeInactive,
  };
}

export function toBulkPriceOverrides(
  parsed: BulkPriceUpdateInput,
): BulkPriceManualOverride[] {
  return parsed.overrides ?? [];
}
