"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { ImagePlaceholder } from "@/components/qr/image-placeholder";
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
  type AllergenKey,
  type CurrencyCode,
  type DietaryNoticeKey,
  type LocaleCode,
  type ProductTagKey,
  type RestaurantBranding,
  type TextDirection,
} from "@/core/domain";
import {
  formatPrice,
  formatPriceAmount,
  getCurrencySymbol,
} from "@/lib/formatters/currency";
import { getQrDictionary, type QrLocaleDictionary } from "@/lib/i18n/qr-locales";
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

interface HighlightTile {
  id: string;
  label: string;
  Icon: LucideIcon;
  tone: "tag" | "dietary";
}

function getHighlightTiles(
  product: PublicProductDto,
  dict: QrLocaleDictionary,
): HighlightTile[] {
  const tiles: HighlightTile[] = [];

  for (const tagKey of product.tagKeys) {
    const label = dict.tags[tagKey];
    if (!label) continue;
    tiles.push({
      id: `tag-${tagKey}`,
      label,
      Icon: TAG_ICON_MAP[tagKey],
      tone: "tag",
    });
  }

  for (const dietKey of product.dietaryKeys) {
    const label = dict.dietary[dietKey];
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

function ProductDetailBody({
  product,
  currency,
  locale,
  dict,
  isMobileLayout,
}: {
  product: PublicProductDto;
  currency: CurrencyCode;
  locale: LocaleCode;
  dict: QrLocaleDictionary;
  isMobileLayout: boolean;
}) {
  const priceInfo = getDisplayPriceInfo(product);
  const currencySymbol = getCurrencySymbol(currency);
  const formattedAmount = formatPriceAmount(priceInfo.amount, locale);
  const highlightTiles = getHighlightTiles(product, dict);

  const matchedAllergens = product.allergenKeys
    .map((key) => {
      const info = dict.allergens[key];
      return info ? { key, ...info } : null;
    })
    .filter(
      (
        item,
      ): item is {
        key: AllergenKey;
        label: string;
        description: string;
      } => item !== null,
    );

  const optionGroups = product.optionGroups ?? [];

  return (
    <div className="space-y-5">
      {product.isSoldOut ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{dict.soldOutNotice}</span>
        </div>
      ) : null}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-[22px] font-bold leading-tight tracking-tight text-(--brand-fg)">
            {product.name}
          </h3>
        </div>

        <div className="shrink-0 pt-0.5 text-end">
          <div className="inline-flex items-start gap-0.5" dir="ltr">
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
                  ? "text-(--brand-muted-fg)"
                  : "text-(--brand-fg)",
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
              {dict.startingFromSuffix}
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
              className="flex w-18 shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <div
                className={cn(
                  "flex size-11 items-center justify-center rounded-2xl border",
                  tone === "dietary"
                    ? "border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-(--brand-border) bg-(--brand-surface-subtle) text-(--brand-primary)",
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
          <h4 className="text-base font-bold tracking-tight text-(--brand-fg)">
            {dict.descriptionTitle}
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
          <h4 className="text-sm font-semibold tracking-tight text-(--brand-fg)">
            {dict.variationsTitle}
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
                  <span className="font-medium text-(--brand-fg)">
                    {variation.label}
                  </span>
                  {variation.isDefault ? (
                    <Badge variant="outline" className="text-[11px]">
                      {dict.variationDefault}
                    </Badge>
                  ) : null}
                </div>
                <span className="font-semibold tabular-nums text-(--brand-fg)">
                  {formatPrice(variation.price, currency, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {optionGroups.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold tracking-tight text-(--brand-fg)">
            {dict.optionGroupsTitle}
          </h4>
          <div className="space-y-2.5">
            {optionGroups.map((group) => (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border"
                style={{
                  borderColor: "var(--brand-border)",
                  backgroundColor: "var(--brand-surface-subtle)",
                }}
              >
                <div
                  className="flex items-center justify-between gap-2 border-b px-3.5 py-2"
                  style={{ borderColor: "var(--brand-border)" }}
                >
                  <span className="text-xs font-semibold text-(--brand-fg)">
                    {group.name}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {group.required ? dict.optionRequired : dict.optionOptional}
                  </Badge>
                </div>
                <div
                  className="divide-y"
                  style={{ borderColor: "var(--brand-border)" }}
                >
                  {group.options.map((option) => (
                    <div
                      key={option.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                      style={{ borderColor: "var(--brand-border)" }}
                    >
                      <span className="font-medium text-(--brand-fg)">
                        {option.label}
                      </span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: "var(--brand-muted-fg)" }}
                      >
                        {option.priceDelta > 0
                          ? `+${formatPrice(option.priceDelta, currency, locale)}`
                          : dict.optionFree}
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
                  {dict.allergenWarningTitle}
                </h4>
                <p className="text-xs opacity-85">
                  {dict.allergenWarningHint}
                </p>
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
  currency: CurrencyCode;
  branding?: RestaurantBranding;
  locale: LocaleCode;
  dir: TextDirection;
  onClose: () => void;
}

export function ProductDetailViewer({
  product,
  currency,
  branding,
  locale,
  dir,
  onClose,
}: ProductDetailViewerProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const dict = getQrDictionary(locale);
  const brandStyle = buildBrandCssVariables(
    branding ?? DEFAULT_RESTAURANT_BRANDING,
  );

  const [prevPropProduct, setPrevPropProduct] =
    useState<PublicProductDto | null>(null);
  const [exitingProduct, setExitingProduct] = useState<PublicProductDto | null>(
    null,
  );
  const [mobileVisible, setMobileVisible] = useState(false);

  const hasPushedHistoryRef = useRef(false);
  const closingFromPopstateRef = useRef(false);

  if (product !== prevPropProduct) {
    setPrevPropProduct(product);
    if (product !== null) {
      setExitingProduct(null);
      setMobileVisible(false);
    } else if (prevPropProduct !== null && !isDesktop) {
      setExitingProduct(prevPropProduct);
      setMobileVisible(false);
    }
  }

  const mobileRenderedProduct = !isDesktop ? (product ?? exitingProduct) : null;

  const handleMobileClose = useCallback(() => {
    if (hasPushedHistoryRef.current) {
      window.history.back();
      return;
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (isDesktop || product === null) {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setMobileVisible(true);
    });

    if (!hasPushedHistoryRef.current) {
      window.history.pushState({ qrProductDetail: product.id }, "");
      hasPushedHistoryRef.current = true;
    }

    const handlePopState = () => {
      if (!hasPushedHistoryRef.current) return;
      hasPushedHistoryRef.current = false;
      closingFromPopstateRef.current = true;
      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleMobileClose();
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDesktop, product, onClose, handleMobileClose]);

  useEffect(() => {
    if (product !== null) return;

    if (hasPushedHistoryRef.current && !closingFromPopstateRef.current) {
      hasPushedHistoryRef.current = false;
      window.history.back();
    }
    closingFromPopstateRef.current = false;
  }, [product]);

  useEffect(() => {
    if (!isDesktop && product === null && exitingProduct !== null) {
      const timerId = window.setTimeout(() => {
        setExitingProduct(null);
      }, 160);
      return () => {
        window.clearTimeout(timerId);
      };
    }

    if (isDesktop && exitingProduct !== null) {
      const timerId = window.setTimeout(() => {
        setExitingProduct(null);
      }, 0);
      return () => {
        window.clearTimeout(timerId);
      };
    }
  }, [isDesktop, product, exitingProduct]);

  if (isDesktop) {
    return (
      <Dialog
        open={product !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          dir={dir}
          showCloseButton={false}
          overlayClassName="bg-black/40 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
          style={{
            ...brandStyle,
            borderColor: "var(--brand-border)",
          }}
          className="max-h-[88vh] gap-0 overflow-y-auto rounded-3xl border bg-(--brand-bg) p-0 text-(--brand-fg) ring-0 shadow-none sm:max-w-lg"
        >
          <DialogTitle className="sr-only">
            {product?.name ?? dict.productDetailTitle}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {product?.description || dict.productDetailTitle}
          </DialogDescription>

          {product ? (
            <div>
              <div className="relative aspect-16/10 w-full overflow-hidden bg-(--brand-surface-subtle)">
                {product.imageUrl ? (
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="512px"
                    className={cn(
                      "object-cover",
                      product.isSoldOut ? "opacity-65 grayscale-30" : "",
                    )}
                  />
                ) : (
                  <ImagePlaceholder iconClassName="size-12" />
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={dict.closeLabel}
                  className="absolute top-4 end-4 z-10 flex size-9 items-center justify-center rounded-full border border-border bg-card/90 text-foreground backdrop-blur-md transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="p-6">
                <ProductDetailBody
                  product={product}
                  currency={currency}
                  locale={locale}
                  dict={dict}
                  isMobileLayout={false}
                />
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  if (!mobileRenderedProduct) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mobileRenderedProduct.name}
      dir={dir}
      style={{
        ...brandStyle,
        contain: "layout paint style",
      }}
      className={cn(
        "fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-(--brand-bg) text-(--brand-fg) will-change-[transform,opacity] transition-[transform,opacity] duration-150 ease-out",
        mobileVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="flex-1 overflow-y-auto overscroll-y-contain">
        <div className="min-h-[calc(100%+1px)]">
          <div className="px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div
              className="relative aspect-[1/0.92] max-h-[46dvh] w-full overflow-hidden rounded-[28px]"
              style={{ backgroundColor: "var(--brand-surface-subtle)" }}
            >
              {mobileRenderedProduct.imageUrl ? (
                <Image
                  src={mobileRenderedProduct.imageUrl}
                  alt={mobileRenderedProduct.name}
                  fill
                  priority
                  sizes="100vw"
                  className={cn(
                    "object-cover",
                    mobileRenderedProduct.isSoldOut
                      ? "opacity-65 grayscale-30"
                      : "",
                  )}
                />
              ) : (
                <ImagePlaceholder iconClassName="size-14" />
              )}
              <div className="absolute inset-x-0 top-0 z-10 flex items-center p-3.5">
                <button
                  type="button"
                  onClick={handleMobileClose}
                  aria-label={dict.backLabel}
                  className="flex size-11 items-center justify-center rounded-full border border-border bg-card/95 text-foreground transition-transform active:scale-95 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <ArrowLeft className="size-5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>

          <div className="px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <ProductDetailBody
              product={mobileRenderedProduct}
              currency={currency}
              locale={locale}
              dict={dict}
              isMobileLayout
            />
          </div>
        </div>
      </div>
    </div>
  );
}
