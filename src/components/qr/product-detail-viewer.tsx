"use client";

import Image from "next/image";
import { AlertCircle, AlertTriangle, X } from "lucide-react";
import type { PublicProductDto } from "@/application/services/public-qr.service";
import { useMediaQuery } from "@/components/qr/use-media-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  TGK_ALLERGENS,
  type AllergenKey,
  type CurrencyCode,
  type DietaryNoticeKey,
  type ProductTagKey,
} from "@/core/domain";
import { formatPrice } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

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
  currency,
}: {
  product: PublicProductDto;
  currency: CurrencyCode;
}) {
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
      {product.imageUrl ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 512px"
            className={cn(
              "object-cover",
              product.isSoldOut ? "opacity-65 grayscale-[30%]" : "",
            )}
          />
        </div>
      ) : null}

      {product.isSoldOut ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{tr.qr.soldOutNotice}</span>
        </div>
      ) : null}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-xl font-bold tracking-tight text-foreground">
            {product.name}
          </h3>
          {product.variations.length === 0 ? (
            <span className="shrink-0 text-lg font-bold tabular-nums text-foreground">
              {formatPrice(product.price, currency)}
            </span>
          ) : null}
        </div>

        {product.description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>
        ) : null}

        {product.tagKeys.length > 0 || product.dietaryKeys.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {product.tagKeys.map((tagKey) => {
              const label = TAG_MAP.get(tagKey);
              if (!label) return null;
              return (
                <Badge key={tagKey} variant="secondary" className="text-xs">
                  {label}
                </Badge>
              );
            })}
            {product.dietaryKeys.map((dietKey) => {
              const label = DIETARY_MAP.get(dietKey);
              if (!label) return null;
              return (
                <Badge
                  key={dietKey}
                  variant="outline"
                  className="border-emerald-600/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300"
                >
                  {label}
                </Badge>
              );
            })}
          </div>
        ) : null}
      </div>

      {product.variations.length > 0 ? (
        <section className="space-y-2.5">
          <h4 className="text-sm font-semibold tracking-tight text-foreground">
            {tr.product.variations}
          </h4>
          <div className="divide-y rounded-xl border bg-muted/20">
            {product.variations.map((variation) => (
              <div
                key={variation.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">
                    {variation.label}
                  </span>
                  {variation.isDefault ? (
                    <Badge variant="outline" className="text-[11px]">
                      {tr.product.variationDefault}
                    </Badge>
                  ) : null}
                </div>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatPrice(variation.price, currency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {product.optionGroups.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold tracking-tight text-foreground">
            {tr.product.optionGroups}
          </h4>
          <div className="space-y-3">
            {product.optionGroups.map((group) => (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border bg-muted/15"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3.5 py-2.5">
                  <span className="text-sm font-semibold text-foreground">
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

                <div className="divide-y">
                  {group.options.map((option) => (
                    <div
                      key={option.id}
                      className={cn(
                        "flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm",
                        !option.isAvailable ? "opacity-55" : "",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "text-foreground",
                            !option.isAvailable ? "line-through" : "",
                          )}
                        >
                          {option.name}
                        </span>
                        {!option.isAvailable ? (
                          <span className="text-xs text-muted-foreground">
                            ({tr.qr.unavailableOption})
                          </span>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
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
  currency: CurrencyCode;
  onClose: () => void;
}

export function ProductDetailViewer({
  product,
  currency,
  onClose,
}: ProductDetailViewerProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Dialog
        open={product !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto p-6 sm:max-w-lg">
          <DialogTitle className="sr-only">
            {product?.name ?? "Ürün Detayı"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {product?.description || "Ürün detay bilgileri ve içerik uyarıları"}
          </DialogDescription>
          {product ? (
            <ProductDetailBody product={product} currency={currency} />
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={product !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="flex max-h-[85vh] flex-col">
        <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-1">
          <DrawerTitle className="sr-only">
            {product?.name ?? "Ürün Detayı"}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            {product?.description || "Ürün detay bilgileri ve içerik uyarıları"}
          </DrawerDescription>
          <span className="text-xs font-medium text-muted-foreground">
            Ürün Detayı
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label={tr.common.close}
          >
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-8">
          {product ? (
            <ProductDetailBody product={product} currency={currency} />
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
