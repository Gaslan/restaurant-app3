"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMediaQuery } from "@/components/qr/use-media-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DIETARY_NOTICES,
  TGK_ALLERGENS,
  type AllergenKey,
  type DietaryNoticeKey,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const DIETARY_LABEL_MAP = new Map<DietaryNoticeKey, string>(
  DIETARY_NOTICES.map((item) => [item.key, item.label]),
);

const ALLERGEN_LABEL_MAP = new Map<AllergenKey, string>(
  TGK_ALLERGENS.map((item) => [item.key, item.label]),
);

interface FilterPanelBodyProps {
  excludedAllergens: AllergenKey[];
  onToggleAllergen: (key: AllergenKey) => void;
  requiredDietary: DietaryNoticeKey[];
  onToggleDietary: (key: DietaryNoticeKey) => void;
  onClearFilters: () => void;
  onApply: () => void;
  matchedProductCount: number;
  hasActiveFilters: boolean;
}

function FilterPanelBody({
  excludedAllergens,
  onToggleAllergen,
  requiredDietary,
  onToggleDietary,
  onClearFilters,
  onApply,
  matchedProductCount,
  hasActiveFilters,
}: FilterPanelBodyProps) {
  const excludedSet = new Set(excludedAllergens);
  const dietarySet = new Set(requiredDietary);

  return (
    <div className="space-y-6">
      <section className="space-y-2.5">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            {tr.qr.dietarySectionTitle}
          </h3>
          <p className="text-xs text-muted-foreground">
            {tr.qr.dietarySectionHint}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DIETARY_NOTICES.map((item) => {
            const isSelected = dietarySet.has(item.key);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleDietary(item.key)}
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  isSelected
                    ? "border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-card text-foreground hover:bg-muted/50",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5 border-t border-border pt-5">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            {tr.qr.allergenExcludeTitle}
          </h3>
          <p className="text-xs text-muted-foreground">
            {tr.qr.allergenExcludeHint}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TGK_ALLERGENS.map((allergen) => {
            const isExcluded = excludedSet.has(allergen.key);
            return (
              <button
                key={allergen.key}
                type="button"
                aria-pressed={isExcluded}
                onClick={() => onToggleAllergen(allergen.key)}
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  isExcluded
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border bg-card text-foreground hover:bg-muted/50",
                )}
              >
                {allergen.label}
              </button>
            );
          })}
        </div>
      </section>

      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {tr.qr.allergenDisclaimer}
      </p>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={!hasActiveFilters}
          onClick={onClearFilters}
        >
          {tr.qr.filterClear}
        </Button>

        <Button
          type="button"
          onClick={onApply}
          className="flex-1 sm:flex-initial tabular-nums"
        >
          {tr.qr.filterApplyPrefix} ({matchedProductCount}{" "}
          {tr.qr.filterProductUnit})
        </Button>
      </div>
    </div>
  );
}

interface MenuFilterControlsProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  excludedAllergens: AllergenKey[];
  onToggleAllergen: (key: AllergenKey) => void;
  requiredDietary: DietaryNoticeKey[];
  onToggleDietary: (key: DietaryNoticeKey) => void;
  onClearFilters: () => void;
  onClearAll: () => void;
  matchedProductCount: number;
}

export function MenuFilterControls({
  searchQuery,
  onSearchChange,
  excludedAllergens,
  onToggleAllergen,
  requiredDietary,
  onToggleDietary,
  onClearFilters,
  onClearAll,
  matchedProductCount,
}: MenuFilterControlsProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const activeFilterCount =
    excludedAllergens.length + requiredDietary.length;
  const hasSearch = searchQuery.trim().length > 0;
  const hasAnyActive = hasSearch || activeFilterCount > 0;

  return (
    <div className="mb-6 space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 opacity-60"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={tr.qr.searchPlaceholder}
            aria-label={tr.qr.searchPlaceholder}
            className="h-10 w-full rounded-xl border pr-9 pl-9 text-sm outline-none transition-colors placeholder:opacity-65 focus-visible:ring-2 [&::-webkit-search-cancel-button]:hidden"
            style={{
              borderColor: "var(--brand-border, var(--border))",
              backgroundColor: "var(--brand-surface, var(--card))",
              color: "var(--brand-fg, var(--foreground))",
            }}
          />
          {searchQuery.length > 0 ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={tr.qr.clearSearch}
              className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:outline-none"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
          style={
            activeFilterCount > 0
              ? {
                  borderColor: "var(--brand-primary, var(--border))",
                  backgroundColor: "var(--brand-primary, var(--primary))",
                  color: "var(--brand-on-primary, var(--primary-foreground))",
                }
              : {
                  borderColor: "var(--brand-border, var(--border))",
                  backgroundColor: "var(--brand-surface, var(--card))",
                  color: "var(--brand-fg, var(--foreground))",
                }
          }
        >
          <SlidersHorizontal className="size-4 shrink-0" />
          <span>{tr.qr.filterButton}</span>
          {activeFilterCount > 0 ? (
            <span
              className="inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: "var(--brand-accent, var(--accent))",
                color: "var(--brand-on-accent, var(--accent-foreground))",
              }}
            >
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      </div>

      {hasAnyActive ? (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-xs font-medium tabular-nums"
            style={{ color: "var(--brand-muted-fg, var(--muted-foreground))" }}
          >
            {matchedProductCount} {tr.qr.filterResultsSuffix}
          </span>

          {requiredDietary.map((dietKey) => {
            const label = DIETARY_LABEL_MAP.get(dietKey);
            if (!label) return null;
            return (
              <button
                key={`diet-${dietKey}`}
                type="button"
                onClick={() => onToggleDietary(dietKey)}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-600/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-700 transition-opacity hover:opacity-80 dark:text-emerald-300"
              >
                <span>{label}</span>
                <X className="size-3 shrink-0" />
              </button>
            );
          })}

          {excludedAllergens.map((allergenKey) => {
            const label = ALLERGEN_LABEL_MAP.get(allergenKey);
            if (!label) return null;
            return (
              <button
                key={`allergen-${allergenKey}`}
                type="button"
                onClick={() => onToggleAllergen(allergenKey)}
                className="inline-flex items-center gap-1 rounded-full border border-destructive/35 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive transition-opacity hover:opacity-80"
              >
                <span>
                  {tr.qr.filterExcludeChipPrefix} {label}
                </span>
                <X className="size-3 shrink-0" />
              </button>
            );
          })}

          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium underline underline-offset-4 transition-opacity hover:opacity-75"
            style={{ color: "var(--brand-primary, var(--foreground))" }}
          >
            {tr.qr.filterClearAll}
          </button>
        </div>
      ) : null}

      {isDesktop ? (
        <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto p-6 sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{tr.qr.filterDialogTitle}</DialogTitle>
              <DialogDescription>
                {tr.qr.filterDialogDescription}
              </DialogDescription>
            </DialogHeader>
            <div className="pt-2">
              <FilterPanelBody
                excludedAllergens={excludedAllergens}
                onToggleAllergen={onToggleAllergen}
                requiredDietary={requiredDietary}
                onToggleDietary={onToggleDietary}
                onClearFilters={onClearFilters}
                onApply={() => setFilterOpen(false)}
                matchedProductCount={matchedProductCount}
                hasActiveFilters={activeFilterCount > 0}
              />
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={filterOpen} onOpenChange={setFilterOpen}>
          <DrawerContent className="flex max-h-[85vh] flex-col">
            <DrawerHeader className="flex flex-row items-start justify-between gap-2 border-b pb-3 text-left">
              <div className="space-y-1">
                <DrawerTitle>{tr.qr.filterDialogTitle}</DrawerTitle>
                <DrawerDescription>
                  {tr.qr.filterDialogDescription}
                </DrawerDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setFilterOpen(false)}
                aria-label={tr.common.close}
              >
                <X className="size-4" />
              </Button>
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-8">
              <FilterPanelBody
                excludedAllergens={excludedAllergens}
                onToggleAllergen={onToggleAllergen}
                requiredDietary={requiredDietary}
                onToggleDietary={onToggleDietary}
                onClearFilters={onClearFilters}
                onApply={() => setFilterOpen(false)}
                matchedProductCount={matchedProductCount}
                hasActiveFilters={activeFilterCount > 0}
              />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
