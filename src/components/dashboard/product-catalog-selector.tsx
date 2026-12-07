"use client";

import { Check, ShieldAlert, Sparkles, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  TGK_ALLERGENS,
  type AllergenKey,
  type DietaryNoticeKey,
  type ProductTagKey,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface ProductCatalogSelectorProps {
  allergenKeys: AllergenKey[];
  dietaryKeys: DietaryNoticeKey[];
  tagKeys: ProductTagKey[];
  onAllergenKeysChange: (keys: AllergenKey[]) => void;
  onDietaryKeysChange: (keys: DietaryNoticeKey[]) => void;
  onTagKeysChange: (keys: ProductTagKey[]) => void;
  disabled?: boolean;
  errors?: {
    allergenKeys?: string;
    dietaryKeys?: string;
    tagKeys?: string;
  };
}

function toggleKeyInList<T extends string>(list: T[], key: T): T[] {
  return list.includes(key)
    ? list.filter((item) => item !== key)
    : [...list, key];
}

export function ProductCatalogSelector({
  allergenKeys,
  dietaryKeys,
  tagKeys,
  onAllergenKeysChange,
  onDietaryKeysChange,
  onTagKeysChange,
  disabled = false,
  errors,
}: ProductCatalogSelectorProps) {
  const selectedAllergens = new Set<AllergenKey>(allergenKeys);
  const selectedDietary = new Set<DietaryNoticeKey>(dietaryKeys);
  const selectedTags = new Set<ProductTagKey>(tagKeys);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400" />
              <p className="text-sm font-medium text-foreground">
                {tr.product.allergens}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {tr.product.allergensHint}
            </p>
          </div>
          <Badge variant="outline" className="tabular-nums">
            {allergenKeys.length} / {TGK_ALLERGENS.length} seçili
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {TGK_ALLERGENS.map((allergen) => {
            const isSelected = selectedAllergens.has(allergen.key);
            return (
              <button
                key={allergen.key}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() =>
                  onAllergenKeysChange(
                    toggleKeyInList(allergenKeys, allergen.key),
                  )
                }
                className={cn(
                  "flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  isSelected
                    ? "border-amber-500/60 bg-amber-500/10 text-foreground"
                    : "border-border bg-card hover:border-border/80 hover:bg-muted/40",
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold",
                        isSelected
                          ? "bg-amber-500/20 text-amber-900 dark:text-amber-200"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {allergen.code}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {allergen.label}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {allergen.description}
                  </p>
                </div>

                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                    isSelected
                      ? "border-amber-600 bg-amber-600 text-primary-foreground"
                      : "border-border bg-background",
                  )}
                >
                  {isSelected ? <Check className="size-3.5" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {errors?.allergenKeys ? (
          <p className="text-xs text-destructive">{errors.allergenKeys}</p>
        ) : null}
      </div>

      <div className="space-y-3 border-t pt-5">
        <div className="flex items-center gap-2">
          <Utensils className="size-4 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">
            {tr.product.dietaryNotices}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DIETARY_NOTICES.map((notice) => {
            const isSelected = selectedDietary.has(notice.key);
            return (
              <button
                key={notice.key}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() =>
                  onDietaryKeysChange(toggleKeyInList(dietaryKeys, notice.key))
                }
                className={cn(
                  "inline-flex h-(--control-height) items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                {isSelected ? <Check className="size-3.5" /> : null}
                <span>{notice.label}</span>
              </button>
            );
          })}
        </div>

        {errors?.dietaryKeys ? (
          <p className="text-xs text-destructive">{errors.dietaryKeys}</p>
        ) : null}
      </div>

      <div className="space-y-3 border-t pt-5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">
            {tr.product.tagsTitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRODUCT_TAGS.map((tag) => {
            const isSelected = selectedTags.has(tag.key);
            return (
              <button
                key={tag.key}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() =>
                  onTagKeysChange(toggleKeyInList(tagKeys, tag.key))
                }
                className={cn(
                  "inline-flex h-(--control-height) items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                {isSelected ? <Check className="size-3.5" /> : null}
                <span>{tag.label}</span>
              </button>
            );
          })}
        </div>

        {errors?.tagKeys ? (
          <p className="text-xs text-destructive">{errors.tagKeys}</p>
        ) : null}
      </div>
    </div>
  );
}
