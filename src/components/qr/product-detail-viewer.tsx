"use client";

import Image from "next/image";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  CandyOff,
  ChefHat,
  Flame,
  Leaf,
  MilkOff,
  ShieldCheck,
  Sparkles,
  Sprout,
  Sun,
  Tag,
  Utensils,
  WheatOff,
  Wine,
  X,
  type LucideIcon,
} from "lucide-react";
import type { PublicProductDto } from "@/application/services/public-qr.service";
import { buildBrandCssVariables } from "@/components/qr/qr-brand-provider";
import { useMediaQuery } from "@/components/qr/use-media-query";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_RESTAURANT_BRANDING,
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  TGK_ALLERGENS,
  type AllergenKey,
  type CurrencyCode,
  type DietaryNoticeKey,
  type ProductTagKey,
  type RestaurantBranding,
} from "@/core/domain";
import {
  formatPrice,
  formatPriceAmount,
  getCurrencySymbol,
} from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const TAG_ICON_MAP: Record<ProductTagKey, LucideIcon> = {
  best_seller: Flame,
  chefs_choice: ChefHat,
  budget_friendly: Tag,
  new_item: Sparkles,
  signature: Award,
  seasonal: Sun,
  homemade: Utensils,
};

const DIETARY_ICON_MAP: Record<DietaryNoticeKey, LucideIcon> = {
  vegetarian: Leaf,
  vegan: Sprout,
  gluten_free: WheatOff,
  dairy_free: MilkOff,
  sugar_free: CandyOff,
  spicy: Flame,
  extra_spicy: Flame,
  contains_alcohol: Wine,
  halal: ShieldCheck,
};

const TAG_MAP = new Map<ProductTagKey, string>(
  PRODUCT_TAGS.map((item) => [item.key, item.label]),
);

const DIETARY_MAP = new Map<DietaryNoticeKey, string>(
  DIETARY_NOTICES.map((item) => [item.key, item.label]),
);

const ALLERGEN_MAP = new Map<
  AllergenKey,
  { code: string; label: string; description: string }
>(
  TGK_ALLERGENS.map((item) => [
    item.key,
    { code: item.code, label: item.label, description: item.description },
  ]),
);

interface HighlightTile {
  id: string;
  label: string;
  Icon: LucideIcon;
  tone: "tag" | "dietary";
}

function getHighlightTiles(product: PublicProductDto): HighlightTile[] {
  const tiles: HighlightTile[] = [];

  for (const tagKey of product.tagKeys) {
    const label = TAG_MAP.get(tagKey);
    if (!label) continue;
    tiles.push({
      id: `tag-${tagKey}`,
      label,
      Icon: TAG_ICON_MAP[tagKey],
      tone: "tag",
    });
  }

  for (const dietKey of product.dietaryKeys) {
    const label = DIETARY_MAP.get(dietKey);
    if (!label) continue;
    tiles.push({
      id: `diet-${dietKey}`,
      label,
      Icon: DIETARY_ICON_MAP[dietKey],
      tone: "dietary",
    });
  }

  return tiles;
}

function getDisplayPriceInfo(product: PublicProductDto): {
  amount: number;
  hasStartingPrefix: boolean;
} {
  if (product.variations.length === 0) {
    return { amount: product.price, hasStartingPrefix: false };
  }

  let minPrice = product.variations[0].price;
  for (let index = 1; index < product.variations.length; index += 1) {
    if (product.variations[index].price < minPrice) {
      minPrice = product.variations[index].price;
    }
  }

  return { amount: minPrice, hasStartingPrefix: true };
}

function formatOptionPriceDelta(delta: number, currency: CurrencyCode): string {
  if (delta === 0) {
    return tr.qr.freePrice;
  }
  if (delta > 0) {
    return `+${formatPrice(delta, currency)}`;
  }
  return formatPrice(delta, currency);
}

function ProductDetailBody({
  product,
  categoryName,
  currency,
  isMobileLayout,
}: {
  product: PublicProductDto;
  categoryName?: string;
  currency: CurrencyCode;
  isMobileLayout: boolean;
}) {
  const priceInfo = getDisplayPriceInfo(product);
  const currencySymbol = getCurrencySymbol(currency);
  const formattedAmount = formatPriceAmount(priceInfo.amount);
  const highlightTiles = getHighlightTiles(product);

  const matchedAllergens = product.allergenKeys
    .map((key) => {
      const info = ALLERGEN_MAP.get(key);
      return info ? { key, ...info } : null;
    })
    .filter(
      (
        item,
      ): item is {
        key: AllergenKey;
        code: string;
        label: string;
        description: string;
      } => item !== null,
    );

  return (
    <div className="space-y-5">
      {product.isSoldOut ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{tr.qr.soldOutNotice}</span>
        </div>
      ) : null}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          {categoryName ? (
            <p
              className="text-sm font-medium leading-snug"
              style={{ color: "var(--brand-muted-fg)" }}
            >
              {categoryName}
            </p>
          ) : null}
          <h3 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--brand-fg)]">
            {product.name}
          </h3>
        </div>

        <div className="shrink-0 pt-0.5 text-right">
          <div className="inline-flex items-start gap-0.5">
            <span
              className="mt-1 text-sm font-bold leading-none"
              style={{
                color: product.isSoldOut
                  ? "var(--brand-muted-fg)"
                  : "var(--brand-accent)",
              }}
            >
              {currencySymbol}
            </span>
            <span
              className={cn(
                "text-2xl font-extrabold leading-none tracking-tight tabular-nums",
                product.isSoldOut
                  ? "text-[var(--brand-muted-fg)]"
                  : "text-[var(--brand-fg)]",
              )}
            >
              {formattedAmount}
            </span>
          </div>
          {priceInfo.hasStartingPrefix ? (
            <p
              className="mt-1 text-[11px] font-medium"
              style={{ color: "var(--brand-muted-fg)" }}
            >
              {tr.product.startingFromSuffix}
            </p>
          ) : null}
        </div>
      </div>

      {highlightTiles.length > 0 ? (
        <div
          className={cn(
            "flex items-start gap-3 overflow-x-auto py-1 no-scrollbar",
            isMobileLayout ? "-mx-5 px-5" : "",
          )}
        >
          {highlightTiles.map(({ id, label, Icon, tone }) => (
            <div
              key={id}
              className="flex w-[4.5rem] shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <div
                className={cn(
                  "flex size-11 items-center justify-center rounded-2xl border",
                  tone === "dietary"
                    ? "border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] text-[var(--brand-primary)]",
                )}
              >
                <Icon className="size-5" />
              </div>
              <span
                className="text-[11px] font-medium leading-tight"
                style={{ color: "var(--brand-muted-fg)" }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {product.description ? (
        <section className="space-y-1.5">
          <h4 className="text-base font-bold tracking-tight text-[var(--brand-fg)]">
            {tr.qr.descriptionTitle}
          </h4>
          <p
            className="text-sm leading-relaxed"
            style={{ color: "var(--brand-muted-fg)" }}
          >
            {product.description}
          </p>
        </section>
      ) : null}

      {product.variations.length > 0 ? (
        <section className="space-y-2.5">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--brand-fg)]">
            {tr.product.variations}
          </h4>
          <div
            className="divide-y rounded-xl border"
            style={{
              borderColor: "var(--brand-border)",
              backgroundColor: "var(--brand-surface-subtle)",
            }}
          >
            {product.variations.map((variation) => (
              <div
                key={variation.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                style={{ borderColor: "var(--brand-border)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[var(--brand-fg)]">
                    {variation.label}
                  </span>
                  {variation.isDefault ? (
                    <Badge variant="outline" className="text-[11px]">
                      {tr.product.variationDefault}
                    </Badge>
                  ) : null}
                </div>
                <span className="font-semibold tabular-nums text-[var(--brand-fg)]">
                  {formatPrice(variation.price, currency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {product.optionGroups.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold tracking-tight text-[var(--brand-fg)]">
            {tr.product.optionGroups}
          </h4>
          <div className="space-y-3">
            {product.optionGroups.map((group) => (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border"
                style={{
                  borderColor: "var(--brand-border)",
                  backgroundColor: "var(--brand-surface-subtle)",
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5"
                  style={{
                    borderColor: "var(--brand-border)",
                    backgroundColor: "var(--brand-surface)",
                  }}
                >
                  <span className="text-sm font-semibold text-[var(--brand-fg)]">
                    {group.name}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={group.isRequired ? "default" : "outline"}
                      className="text-[11px]"
                    >
                      {group.isRequired
                        ? tr.qr.requiredBadge
                        : tr.qr.optionalBadge}
                    </Badge>
                    <Badge variant="secondary" className="text-[11px]">
                      {group.selectionType === "single"
                        ? tr.product.selectionSingle
                        : tr.product.selectionMultiple}
                    </Badge>
                    {group.selectionType === "multiple" &&
                    group.maxSelections ? (
                      <Badge variant="outline" className="text-[11px] tabular-nums">
                        En fazla {group.maxSelections}
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div
                  className="divide-y"
                  style={{ borderColor: "var(--brand-border)" }}
                >
                  {group.options.map((option) => (
                    <div
                      key={option.id}
                      className={cn(
                        "flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm",
                        !option.isAvailable ? "opacity-55" : "",
                      )}
                      style={{ borderColor: "var(--brand-border)" }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "text-[var(--brand-fg)]",
                            !option.isAvailable ? "line-through" : "",
                          )}
                        >
                          {option.name}
                        </span>
                        {!option.isAvailable ? (
                          <span
                            className="text-xs"
                            style={{ color: "var(--brand-muted-fg)" }}
                          >
                            ({tr.qr.unavailableOption})
                          </span>
                        ) : null}
                      </div>
                      <span
                        className="shrink-0 font-medium tabular-nums"
                        style={{ color: "var(--brand-muted-fg)" }}
                      >
                        {formatOptionPriceDelta(option.priceDelta, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {matchedAllergens.length > 0 ? (
        <section className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-amber-950 dark:text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-2">
              <div className="space-y-0.5">
                <h4 className="text-sm font-semibold">
                  {tr.qr.allergenWarningTitle}
                </h4>
                <p className="text-xs opacity-85">{tr.qr.allergenWarningHint}</p>
              </div>
              <ul className="space-y-1.5 text-xs">
                {matchedAllergens.map((allergen) => (
                  <li key={allergen.key} className="leading-relaxed">
                    <span className="font-semibold">{allergen.label}:</span>{" "}
                    <span className="opacity-85">{allergen.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

interface ProductDetailViewerProps {
  product: PublicProductDto | null;
  categoryName?: string;
  currency: CurrencyCode;
  branding?: RestaurantBranding;
  onClose: () => void;
}

export function ProductDetailViewer({
  product,
  categoryName,
  currency,
  branding,
  onClose,
}: ProductDetailViewerProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const brandStyle = buildBrandCssVariables(
    branding ?? DEFAULT_RESTAURANT_BRANDING,
  );

  if (isDesktop) {
    return (
      <Dialog
        open={product !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-black/40 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
          style={{
            ...brandStyle,
            borderColor: "var(--brand-border)",
          }}
          className="max-h-[88vh] gap-0 overflow-y-auto rounded-3xl border bg-[var(--brand-bg)] p-0 text-[var(--brand-fg)] ring-0 sm:max-w-lg"
        >
          <DialogTitle className="sr-only">
            {product?.name ?? tr.qr.productDetailTitle}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {product?.description || tr.qr.productDetailTitle}
          </DialogDescription>

          {product ? (
            <div>
              {product.imageUrl ? (
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--brand-surface-subtle)]">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="512px"
                    className={cn(
                      "object-cover",
                      product.isSoldOut ? "opacity-65 grayscale-[30%]" : "",
                    )}
                  />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={tr.common.close}
                    className="absolute top-4 right-4 z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-sm backdrop-blur-md transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end px-6 pt-5 pb-1">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={tr.common.close}
                    className="flex size-8 items-center justify-center rounded-full border transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:outline-none"
                    style={{
                      borderColor: "var(--brand-border)",
                      backgroundColor: "var(--brand-surface)",
                    }}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              )}

              <div className="p-6">
                <ProductDetailBody
                  product={product}
                  categoryName={categoryName}
                  currency={currency}
                  isMobileLayout={false}
                />
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={product !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        showOverlay={false}
        style={brandStyle}
        className="fixed inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-[var(--brand-bg)] p-0 text-[var(--brand-fg)] ring-0 duration-200 sm:max-w-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-4 data-open:zoom-in-100 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom-4 data-closed:zoom-out-100"
      >
        <DialogTitle className="sr-only">
          {product?.name ?? tr.qr.productDetailTitle}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {product?.description || tr.qr.productDetailTitle}
        </DialogDescription>

        {product ? (
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {product.imageUrl ? (
              <div className="px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <div
                  className="relative aspect-[1/0.92] max-h-[46dvh] w-full overflow-hidden rounded-[28px]"
                  style={{ backgroundColor: "var(--brand-surface-subtle)" }}
                >
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    priority
                    sizes="100vw"
                    className={cn(
                      "object-cover",
                      product.isSoldOut ? "opacity-65 grayscale-[30%]" : "",
                    )}
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/20 to-transparent" />
                  <div className="absolute inset-x-0 top-0 z-10 flex items-center p-3.5">
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label={tr.common.back}
                      className="flex size-11 items-center justify-center rounded-full bg-white/92 text-zinc-900 shadow-sm backdrop-blur-md transition-transform active:scale-95 focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <ArrowLeft className="size-5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={tr.common.back}
                  className="flex size-10 items-center justify-center rounded-full border transition-transform active:scale-95 focus-visible:ring-2 focus-visible:outline-none"
                  style={{
                    borderColor: "var(--brand-border)",
                    backgroundColor: "var(--brand-surface)",
                  }}
                >
                  <ArrowLeft className="size-5" />
                </button>
              </div>
            )}

            <div className="px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
              <ProductDetailBody
                product={product}
                categoryName={categoryName}
                currency={currency}
                isMobileLayout
              />
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
