"use client";

import { Check, Info, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CurrencyCode, PriceVariation } from "@/core/domain";
import { formatPrice, getCurrencySymbol } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface ProductVariationsEditorProps {
  variations: PriceVariation[];
  currency: CurrencyCode;
  onChange: (variations: PriceVariation[]) => void;
  disabled?: boolean;
  error?: string;
}

function getEffectiveSynchronizedPrice(variations: PriceVariation[]): number {
  if (variations.length === 0) return 0;
  const defaultItem = variations.find((item) => item.isDefault);
  if (defaultItem) return defaultItem.price;
  let minPrice = variations[0].price;
  for (let index = 1; index < variations.length; index += 1) {
    if (variations[index].price < minPrice) {
      minPrice = variations[index].price;
    }
  }
  return minPrice;
}

export function ProductVariationsEditor({
  variations,
  currency,
  onChange,
  disabled = false,
  error,
}: ProductVariationsEditorProps) {
  const currencySymbol = getCurrencySymbol(currency);
  const syncedPrice = getEffectiveSynchronizedPrice(variations);

  function handleAddVariation() {
    if (disabled) return;
    const nextItem: PriceVariation = {
      id: crypto.randomUUID(),
      label: "",
      price: 0,
      isDefault: variations.length === 0,
    };
    onChange([...variations, nextItem]);
  }

  function handleUpdateLabel(id: string, label: string) {
    onChange(
      variations.map((item) => (item.id === id ? { ...item, label } : item)),
    );
  }

  function handleUpdatePrice(id: string, rawValue: string) {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    const safePrice =
      Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    onChange(
      variations.map((item) =>
        item.id === id ? { ...item, price: safePrice } : item,
      ),
    );
  }

  function handleToggleDefault(id: string) {
    onChange(
      variations.map((item) => {
        if (item.id === id) {
          return { ...item, isDefault: !item.isDefault };
        }
        return { ...item, isDefault: false };
      }),
    );
  }

  function handleRemoveVariation(id: string) {
    onChange(variations.filter((item) => item.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-foreground">
            {tr.product.variations}
          </p>
          <p className="text-xs text-muted-foreground">
            {tr.product.variationsDescription}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || variations.length >= 20}
          onClick={handleAddVariation}
          className="shrink-0 gap-1.5"
        >
          <Plus className="size-3.5" />
          <span>{tr.product.addVariation}</span>
        </Button>
      </div>

      {variations.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs text-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="space-y-0.5">
              <p className="font-medium">
                {tr.product.variationSyncedBanner}{" "}
                <span className="font-semibold tabular-nums">
                  {formatPrice(syncedPrice, currency)}
                </span>
              </p>
              <p className="text-muted-foreground">
                {tr.product.variationSyncedNote}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {variations.map((variation, index) => (
              <div
                key={variation.id}
                className="grid grid-cols-1 gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-[1fr_150px_auto_auto] sm:items-end"
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`variation-label-${variation.id}`}>
                    {tr.product.variationLabel} #{index + 1}
                  </Label>
                  <Input
                    id={`variation-label-${variation.id}`}
                    value={variation.label}
                    onChange={(event) =>
                      handleUpdateLabel(variation.id, event.target.value)
                    }
                    placeholder={tr.product.variationLabelPlaceholder}
                    maxLength={60}
                    disabled={disabled}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`variation-price-${variation.id}`}>
                    {tr.product.variationPrice}
                  </Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                      {currencySymbol}
                    </span>
                    <Input
                      id={`variation-price-${variation.id}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={variation.price}
                      onFocus={(event) => event.currentTarget.select()}
                      onChange={(event) =>
                        handleUpdatePrice(variation.id, event.target.value)
                      }
                      disabled={disabled}
                      className="pl-7 tabular-nums"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  variant={variation.isDefault ? "default" : "outline"}
                  size="sm"
                  disabled={disabled}
                  onClick={() => handleToggleDefault(variation.id)}
                  aria-pressed={variation.isDefault}
                  className="gap-1.5 sm:h-8"
                >
                  {variation.isDefault ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Star className="size-3.5" />
                  )}
                  <span>{tr.product.variationDefault}</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled}
                  aria-label={`${variation.label || "Varyasyon"} kaldır`}
                  onClick={() => handleRemoveVariation(variation.id)}
                  className={cn(
                    "justify-self-end text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
                  )}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-5 text-center text-xs text-muted-foreground">
          {tr.product.variationsEmpty}
        </div>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
