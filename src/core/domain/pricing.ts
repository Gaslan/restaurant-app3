import type { CurrencyCode } from "./catalog";
import type {
  PriceVariation,
  Product,
  ProductOptionGroup,
} from "./product";

export const PRICE_ADJUSTMENT_MODES = ["percentage", "fixed"] as const;
export type PriceAdjustmentMode = (typeof PRICE_ADJUSTMENT_MODES)[number];

export const PRICE_ROUNDING_RULES = [
  "none",
  "nearest_1",
  "nearest_5",
  "nearest_10",
  "ceil_5",
  "ceil_10",
] as const;
export type PriceRoundingRule = (typeof PRICE_ROUNDING_RULES)[number];

export type BulkPriceScope =
  | { type: "restaurant" }
  | { type: "menu"; menuId: string }
  | { type: "category"; menuId: string; categoryId: string };

export interface BulkPriceRuleInput {
  scope: BulkPriceScope;
  mode: PriceAdjustmentMode;
  amount: number;
  rounding: PriceRoundingRule;
  includeOptionGroups: boolean;
  includeInactive: boolean;
}

export interface BulkPriceVariationChange {
  id: string;
  label: string;
  oldPrice: number;
  newPrice: number;
}

export interface BulkPriceVariationPreview extends BulkPriceVariationChange {
  isDefault: boolean;
}

export interface BulkPriceManualOverride {
  productId: string;
  price?: number;
  variationPrices?: Record<string, number>;
}

export interface BulkPricePreviewItem {
  productId: string;
  productName: string;
  categoryName: string;
  menuName: string;
  isActive: boolean;
  oldPrice: number;
  newPrice: number;
  priceDiff: number;
  variations: BulkPriceVariationPreview[];
  variationChanges: BulkPriceVariationChange[];
  optionChangesCount: number;
}

export interface BulkPricePreviewResult {
  currency: CurrencyCode;
  totalMatchedProducts: number;
  changedProductsCount: number;
  items: BulkPricePreviewItem[];
}

export interface ProductPricePatch {
  productId: string;
  price: number;
  variations: PriceVariation[];
  optionGroups: ProductOptionGroup[];
}

export interface ProductPricePatchBuildResult {
  patch: ProductPricePatch;
  hasChanges: boolean;
  oldPrice: number;
  newPrice: number;
  priceDiff: number;
  variations: BulkPriceVariationPreview[];
  variationChanges: BulkPriceVariationChange[];
  optionChangesCount: number;
}

/**
 * Yüzer nokta artıklarını önlemek için değeri iki ondalık basamağa yuvarlar
 * ve `-0` sonucunu `0` olarak normalize eder.
 */
export function roundToTwoDecimals(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

export function calculateAdjustedPrice(
  currentPrice: number,
  mode: PriceAdjustmentMode,
  amount: number,
  rounding: PriceRoundingRule,
): number {
  const safeCurrent = Number.isFinite(currentPrice) ? currentPrice : 0;
  const raw =
    mode === "percentage"
      ? safeCurrent * (1 + amount / 100)
      : safeCurrent + amount;

  // Yuvarlama kuralları öncesinde floating-point gürültüsünü temizle (örn. 100 * 1.1 = 110.00000000000001).
  const base = Math.max(0, roundToTwoDecimals(raw));

  let rounded: number;
  switch (rounding) {
    case "none":
      rounded = base;
      break;
    case "nearest_1":
      rounded = Math.round(base);
      break;
    case "nearest_5":
      rounded = Math.round(base / 5) * 5;
      break;
    case "nearest_10":
      rounded = Math.round(base / 10) * 10;
      break;
    case "ceil_5":
      rounded = Math.ceil(base / 5) * 5;
      break;
    case "ceil_10":
      rounded = Math.ceil(base / 10) * 10;
      break;
  }

  return Math.max(0, roundToTwoDecimals(rounded));
}

export function resolveSynchronizedVariationPrice(
  variations: ReadonlyArray<{ price: number; isDefault: boolean }>,
): number {
  if (variations.length === 0) {
    return 0;
  }

  const defaultVariation = variations.find((item) => item.isDefault);
  if (defaultVariation) {
    return roundToTwoDecimals(defaultVariation.price);
  }

  let minPrice = variations[0].price;
  for (let index = 1; index < variations.length; index += 1) {
    if (variations[index].price < minPrice) {
      minPrice = variations[index].price;
    }
  }
  return roundToTwoDecimals(minPrice);
}

export function buildProductPricePatch(
  product: Product,
  rule: Pick<
    BulkPriceRuleInput,
    "mode" | "amount" | "rounding" | "includeOptionGroups"
  >,
  override?: Omit<BulkPriceManualOverride, "productId">,
): ProductPricePatchBuildResult {
  const oldPrice = roundToTwoDecimals(product.price);
  const variations: BulkPriceVariationPreview[] = [];
  const variationChanges: BulkPriceVariationChange[] = [];
  let nextVariations: PriceVariation[] = [];
  let nextPrice: number;

  if (product.variations.length > 0) {
    nextVariations = product.variations.map((variation) => {
      const oldVariationPrice = roundToTwoDecimals(variation.price);
      const overridePrice = override?.variationPrices?.[variation.id];
      const newVariationPrice =
        typeof overridePrice === "number" && Number.isFinite(overridePrice)
          ? Math.max(0, roundToTwoDecimals(overridePrice))
          : calculateAdjustedPrice(
              oldVariationPrice,
              rule.mode,
              rule.amount,
              rule.rounding,
            );

      variations.push({
        id: variation.id,
        label: variation.label,
        oldPrice: oldVariationPrice,
        newPrice: newVariationPrice,
        isDefault: Boolean(variation.isDefault),
      });

      if (newVariationPrice !== oldVariationPrice) {
        variationChanges.push({
          id: variation.id,
          label: variation.label,
          oldPrice: oldVariationPrice,
          newPrice: newVariationPrice,
        });
      }

      return {
        ...variation,
        price: newVariationPrice,
      };
    });

    nextPrice = resolveSynchronizedVariationPrice(nextVariations);
  } else {
    nextPrice =
      typeof override?.price === "number" && Number.isFinite(override.price)
        ? Math.max(0, roundToTwoDecimals(override.price))
        : calculateAdjustedPrice(
            oldPrice,
            rule.mode,
            rule.amount,
            rule.rounding,
          );
  }

  const sourceOptionGroups = product.optionGroups ?? [];
  let optionChangesCount = 0;
  let nextOptionGroups: ProductOptionGroup[];

  if (rule.includeOptionGroups && sourceOptionGroups.length > 0) {
    nextOptionGroups = sourceOptionGroups.map((group) => ({
      ...group,
      options: group.options.map((option) => {
        // Ücretsiz (priceDelta === 0) veya negatif delta opsiyonlara kesinlikle dokunulmaz.
        if (option.priceDelta <= 0) {
          return { ...option };
        }

        const oldDelta = roundToTwoDecimals(option.priceDelta);
        const newDelta = calculateAdjustedPrice(
          oldDelta,
          rule.mode,
          rule.amount,
          rule.rounding,
        );

        if (newDelta !== oldDelta) {
          optionChangesCount += 1;
        }

        return {
          ...option,
          priceDelta: newDelta,
        };
      }),
    }));
  } else {
    nextOptionGroups = sourceOptionGroups.map((group) => ({
      ...group,
      options: group.options.map((option) => ({ ...option })),
    }));
  }

  const priceDiff = roundToTwoDecimals(nextPrice - oldPrice);
  const hasChanges =
    nextPrice !== oldPrice ||
    variationChanges.length > 0 ||
    optionChangesCount > 0;

  return {
    patch: {
      productId: product.id,
      price: nextPrice,
      variations: nextVariations,
      optionGroups: nextOptionGroups,
    },
    hasChanges,
    oldPrice,
    newPrice: nextPrice,
    priceDiff,
    variations,
    variationChanges,
    optionChangesCount,
  };
}
