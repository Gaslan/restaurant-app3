"use client";

import { useId, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Percent,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  applyBulkPriceUpdateAction,
  previewBulkPriceUpdateAction,
} from "@/actions/pricing.actions";
import type { PricingScopeOptions } from "@/application/services/bulk-pricing.service";
import type { BulkPriceUpdateFormInput } from "@/application/validators/pricing.schema";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { PriceNumberInput } from "@/components/dashboard/price-number-input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  PRICE_ROUNDING_RULES,
  resolveSynchronizedVariationPrice,
  roundToTwoDecimals,
  type BulkPriceManualOverride,
  type BulkPricePreviewItem,
  type BulkPricePreviewResult,
  type BulkPriceVariationPreview,
  type PriceAdjustmentMode,
  type PriceRoundingRule,
} from "@/core/domain";
import { formatPrice, getCurrencySymbol } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

type ScopeType = "restaurant" | "menu" | "category";
type AdjustmentDirection = "increase" | "decrease";

interface ManualOverrideEntry {
  price?: number;
  variationPrices?: Record<string, number>;
}

interface EffectivePreviewItem extends BulkPricePreviewItem {
  effectiveNewPrice: number;
  effectivePriceDiff: number;
  effectiveVariations: BulkPriceVariationPreview[];
  effectiveVariationChangesCount: number;
  isManuallyEdited: boolean;
  hasProductOverride: boolean;
  variationOverrides: Record<string, number>;
}

interface BulkPricingManagerProps {
  scopeOptions: PricingScopeOptions;
}

const SCOPE_OPTIONS: ReadonlyArray<{ value: ScopeType; label: string }> = [
  { value: "restaurant", label: tr.pricing.scopeRestaurant },
  { value: "menu", label: tr.pricing.scopeMenu },
  { value: "category", label: tr.pricing.scopeCategory },
];

export function BulkPricingManager({ scopeOptions }: BulkPricingManagerProps) {
  const menuSelectId = useId();
  const categorySelectId = useId();
  const amountInputId = useId();
  const roundingSelectId = useId();
  const includeOptionsSwitchId = useId();
  const includeInactiveSwitchId = useId();

  const firstMenu = scopeOptions.menus[0];
  const [scopeType, setScopeType] = useState<ScopeType>("restaurant");
  const [selectedMenuId, setSelectedMenuId] = useState<string>(
    firstMenu?.id ?? "",
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    firstMenu?.categories[0]?.id ?? "",
  );

  const [mode, setMode] = useState<PriceAdjustmentMode>("percentage");
  const [direction, setDirection] = useState<AdjustmentDirection>("increase");
  const [amountRaw, setAmountRaw] = useState<string>("10");
  const [rounding, setRounding] = useState<PriceRoundingRule>("none");
  const [includeOptionGroups, setIncludeOptionGroups] = useState<boolean>(false);
  const [includeInactive, setIncludeInactive] = useState<boolean>(true);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);

  const [previewResult, setPreviewResult] =
    useState<BulkPricePreviewResult | null>(null);
  const [previewRuleKey, setPreviewRuleKey] = useState<string | null>(null);
  const [expandedProductIds, setExpandedProductIds] = useState<
    Record<string, boolean>
  >({});
  const [manualOverrides, setManualOverrides] = useState<
    Record<string, ManualOverrideEntry>
  >({});

  const currencySymbol = getCurrencySymbol(scopeOptions.currency);
  const activeMenu = scopeOptions.menus.find((m) => m.id === selectedMenuId);
  const availableCategories = activeMenu?.categories ?? [];
  const activeCategory = availableCategories.find(
    (c) => c.id === selectedCategoryId,
  );

  const parsedMagnitude = Number(amountRaw.replace(",", "."));
  const signedAmount =
    Number.isFinite(parsedMagnitude) && parsedMagnitude !== 0
      ? direction === "decrease"
        ? -Math.abs(parsedMagnitude)
        : Math.abs(parsedMagnitude)
      : 0;

  const currentRuleKey = JSON.stringify({
    scopeType,
    menuId: scopeType === "restaurant" ? "" : selectedMenuId,
    categoryId: scopeType === "category" ? selectedCategoryId : "",
    mode,
    amountRaw: amountRaw.trim(),
    direction,
    rounding,
    includeOptionGroups,
    includeInactive,
  });

  const isPreviewStale = Boolean(
    previewResult && previewRuleKey !== currentRuleKey,
  );

  function buildPayload(includeOverrides = false): BulkPriceUpdateFormInput {
    const overrides: BulkPriceManualOverride[] = [];
    if (includeOverrides) {
      for (const [productId, entry] of Object.entries(manualOverrides)) {
        const hasPrice = typeof entry.price === "number";
        const hasVarPrices =
          entry.variationPrices !== undefined &&
          Object.keys(entry.variationPrices).length > 0;
        if (hasPrice || hasVarPrices) {
          overrides.push({
            productId,
            ...(hasPrice ? { price: entry.price } : {}),
            ...(hasVarPrices ? { variationPrices: entry.variationPrices } : {}),
          });
        }
      }
    }

    return {
      scopeType,
      menuId: scopeType === "restaurant" ? undefined : selectedMenuId,
      categoryId: scopeType === "category" ? selectedCategoryId : undefined,
      mode,
      amount: signedAmount,
      rounding,
      includeOptionGroups,
      includeInactive,
      ...(overrides.length > 0 ? { overrides } : {}),
    };
  }

  function handleScopeTypeChange(nextScope: ScopeType) {
    setScopeType(nextScope);
    setFieldErrors({});
    if (nextScope !== "restaurant" && !selectedMenuId && firstMenu) {
      setSelectedMenuId(firstMenu.id);
      setSelectedCategoryId(firstMenu.categories[0]?.id ?? "");
    }
    if (nextScope === "category") {
      const targetMenu =
        scopeOptions.menus.find((m) => m.id === selectedMenuId) ?? firstMenu;
      if (targetMenu) {
        setSelectedMenuId(targetMenu.id);
        if (
          !targetMenu.categories.some((c) => c.id === selectedCategoryId)
        ) {
          setSelectedCategoryId(targetMenu.categories[0]?.id ?? "");
        }
      }
    }
  }

  function handleMenuChange(nextMenuId: string) {
    setSelectedMenuId(nextMenuId);
    setFieldErrors((prev) => ({ ...prev, menuId: [], categoryId: [] }));
    const nextMenu = scopeOptions.menus.find((m) => m.id === nextMenuId);
    setSelectedCategoryId(nextMenu?.categories[0]?.id ?? "");
  }

  function validateClientInput(): boolean {
    const errors: Record<string, string[]> = {};

    if (!amountRaw.trim() || !Number.isFinite(parsedMagnitude)) {
      errors.amount = ["Lütfen geçerli bir sayı girin."];
    } else if (parsedMagnitude <= 0) {
      errors.amount = ["Değişim miktarı 0'dan büyük olmalıdır."];
    } else if (mode === "percentage") {
      if (direction === "decrease" && parsedMagnitude > 90) {
        errors.amount = ["Yüzdelik indirim en fazla %90 olabilir."];
      } else if (direction === "increase" && parsedMagnitude > 500) {
        errors.amount = ["Yüzdelik artış en fazla %500 olabilir."];
      }
    } else if (parsedMagnitude > 1_000_000) {
      errors.amount = ["Sabit tutar değişimi geçerli aralıkta olmalıdır."];
    }

    if (scopeType === "menu" || scopeType === "category") {
      if (!selectedMenuId) {
        errors.menuId = ["Lütfen bir menü seçin."];
      }
    }

    if (scopeType === "category" && !selectedCategoryId) {
      errors.categoryId = ["Lütfen bir kategori seçin."];
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handlePreviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPreviewing || isApplying) return;

    if (!validateClientInput()) {
      return;
    }

    setIsPreviewing(true);
    setFieldErrors({});

    try {
      const result = await previewBulkPriceUpdateAction(
        scopeOptions.restaurantId,
        buildPayload(),
      );

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      setPreviewResult(result.data);
      setPreviewRuleKey(currentRuleKey);
      setExpandedProductIds({});
      setManualOverrides({});
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleConfirmApply() {
    if (isApplying || !previewResult || isPreviewStale) return;

    setIsApplying(true);

    try {
      const result = await applyBulkPriceUpdateAction(
        scopeOptions.restaurantId,
        buildPayload(true),
      );

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      setConfirmOpen(false);
      setPreviewResult(null);
      setPreviewRuleKey(null);
      setExpandedProductIds({});
      setManualOverrides({});

      if (result.data.updatedCount === 0) {
        toast.info(tr.pricing.applyNoChangesInfo);
      } else {
        toast.success(
          `${result.data.updatedCount} ${tr.pricing.applySuccessSuffix}`,
        );
      }
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsApplying(false);
    }
  }

  function toggleProductExpanded(productId: string) {
    setExpandedProductIds((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }));
  }

  function handleSimplePriceOverride(
    productId: string,
    calculatedPrice: number,
    nextPrice: number,
  ) {
    const normalized = Math.max(0, roundToTwoDecimals(nextPrice));
    setManualOverrides((prev) => {
      const next = { ...prev };
      if (normalized === roundToTwoDecimals(calculatedPrice)) {
        delete next[productId];
        return next;
      }
      next[productId] = { price: normalized };
      return next;
    });
  }

  function handleVariationPriceOverride(
    productId: string,
    variationId: string,
    calculatedPrice: number,
    nextPrice: number,
  ) {
    const normalized = Math.max(0, roundToTwoDecimals(nextPrice));
    setManualOverrides((prev) => {
      const next = { ...prev };
      const existing = next[productId];
      const nextVarPrices = { ...(existing?.variationPrices ?? {}) };

      if (normalized === roundToTwoDecimals(calculatedPrice)) {
        delete nextVarPrices[variationId];
      } else {
        nextVarPrices[variationId] = normalized;
      }

      if (Object.keys(nextVarPrices).length === 0) {
        delete next[productId];
      } else {
        next[productId] = { variationPrices: nextVarPrices };
      }

      return next;
    });
  }

  function handleResetProductOverride(productId: string) {
    setManualOverrides((prev) => {
      if (!(productId in prev)) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  const effectiveItems: EffectivePreviewItem[] = previewResult
    ? previewResult.items.map((item) => {
        const entry = manualOverrides[item.productId];
        if (item.variations.length > 0) {
          const variationOverrides = entry?.variationPrices ?? {};
          const effectiveVariations = item.variations.map((variation) => {
            const overridePrice = variationOverrides[variation.id];
            const nextVariationPrice =
              typeof overridePrice === "number"
                ? overridePrice
                : variation.newPrice;
            return {
              ...variation,
              newPrice: nextVariationPrice,
            };
          });
          const effectiveNewPrice = resolveSynchronizedVariationPrice(
            effectiveVariations.map((variation) => ({
              price: variation.newPrice,
              isDefault: variation.isDefault,
            })),
          );
          const effectivePriceDiff = roundToTwoDecimals(
            effectiveNewPrice - item.oldPrice,
          );
          const effectiveVariationChangesCount = effectiveVariations.filter(
            (v) => v.newPrice !== v.oldPrice,
          ).length;
          const isManuallyEdited = Object.keys(variationOverrides).length > 0;

          return {
            ...item,
            effectiveNewPrice,
            effectivePriceDiff,
            effectiveVariations,
            effectiveVariationChangesCount,
            isManuallyEdited,
            hasProductOverride: false,
            variationOverrides,
          };
        }

        const hasProductOverride = typeof entry?.price === "number";
        const effectiveNewPrice = hasProductOverride
          ? entry.price!
          : item.newPrice;
        const effectivePriceDiff = roundToTwoDecimals(
          effectiveNewPrice - item.oldPrice,
        );

        return {
          ...item,
          effectiveNewPrice,
          effectivePriceDiff,
          effectiveVariations: item.variations,
          effectiveVariationChangesCount: 0,
          isManuallyEdited: hasProductOverride,
          hasProductOverride,
          variationOverrides: {},
        };
      })
    : [];

  let effectiveChangedCount = 0;
  let manualOverridesCount = 0;
  for (const item of effectiveItems) {
    if (
      item.effectivePriceDiff !== 0 ||
      item.effectiveVariationChangesCount > 0 ||
      item.optionChangesCount > 0
    ) {
      effectiveChangedCount += 1;
    }
    if (item.isManuallyEdited) {
      manualOverridesCount += 1;
    }
  }

  const canSubmitPreview =
    !isPreviewing &&
    !isApplying &&
    (scopeType === "restaurant" ||
      (scopeType === "menu" && Boolean(selectedMenuId)) ||
      (scopeType === "category" &&
        Boolean(selectedMenuId) &&
        Boolean(selectedCategoryId)));

  const canApply =
    Boolean(previewResult) &&
    !isPreviewStale &&
    effectiveChangedCount > 0 &&
    !isPreviewing &&
    !isApplying;

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.pricing.title}
        description={tr.pricing.description}
        badge={
          <Badge variant="outline" className="font-medium tabular-nums">
            {scopeOptions.currency} ({currencySymbol})
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Sol Ayar Paneli */}
        <form
          onSubmit={handlePreviewSubmit}
          className="space-y-5 rounded-lg border border-border bg-card p-5 shadow-none lg:col-span-5"
        >
          {/* Kapsam Seçimi */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {tr.pricing.scopeSectionTitle}
            </h2>

            <div
              role="radiogroup"
              aria-label={tr.pricing.scopeSectionTitle}
              className="grid grid-cols-3 gap-1.5 rounded-md border border-border bg-muted/40 p-1"
            >
              {SCOPE_OPTIONS.map((option) => {
                const isSelected = scopeType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isPreviewing || isApplying}
                    onClick={() => handleScopeTypeChange(option.value)}
                    className={cn(
                      "inline-flex h-(--control-height) items-center justify-center rounded-sm px-2.5 text-xs font-medium transition-colors",
                      isSelected
                        ? "border border-border bg-background text-foreground shadow-none"
                        : "border border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {scopeType !== "restaurant" ? (
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor={menuSelectId}>{tr.pricing.menuLabel}</Label>
                  {scopeOptions.menus.length === 0 ? (
                    <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                      {tr.pricing.noMenusHint}
                    </p>
                  ) : (
                    <Select
                      value={selectedMenuId}
                      onValueChange={(value) => {
                        if (typeof value === "string" && value.length > 0) {
                          handleMenuChange(value);
                        }
                      }}
                      disabled={isPreviewing || isApplying}
                    >
                      <SelectTrigger
                        id={menuSelectId}
                        className="w-full shadow-none"
                        aria-invalid={Boolean(fieldErrors.menuId?.length)}
                      >
                        <SelectValue>
                          {activeMenu?.name ?? tr.pricing.menuPlaceholder}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="shadow-none">
                        {scopeOptions.menus.map((menu) => (
                          <SelectItem key={menu.id} value={menu.id}>
                            {menu.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {fieldErrors.menuId?.[0] ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.menuId[0]}
                    </p>
                  ) : null}
                </div>

                {scopeType === "category" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor={categorySelectId}>
                      {tr.pricing.categoryLabel}
                    </Label>
                    {availableCategories.length === 0 ? (
                      <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                        {tr.pricing.noCategoriesHint}
                      </p>
                    ) : (
                      <Select
                        value={selectedCategoryId}
                        onValueChange={(value) => {
                          if (typeof value === "string" && value.length > 0) {
                            setSelectedCategoryId(value);
                            setFieldErrors((prev) => ({
                              ...prev,
                              categoryId: [],
                            }));
                          }
                        }}
                        disabled={isPreviewing || isApplying}
                      >
                        <SelectTrigger
                          id={categorySelectId}
                          className="w-full shadow-none"
                          aria-invalid={Boolean(fieldErrors.categoryId?.length)}
                        >
                          <SelectValue>
                            {activeCategory?.name ??
                              tr.pricing.categoryPlaceholder}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="shadow-none">
                          {availableCategories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {fieldErrors.categoryId?.[0] ? (
                      <p className="text-xs text-destructive">
                        {fieldErrors.categoryId[0]}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <Separator />

          {/* Değişim Türü, Yönü ve Yuvarlama */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {tr.pricing.ruleSectionTitle}
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  disabled={isPreviewing || isApplying}
                  onClick={() => {
                    setMode("percentage");
                    setFieldErrors((prev) => ({ ...prev, amount: [] }));
                  }}
                  className={cn(
                    "inline-flex h-(--control-height) items-center justify-center rounded-sm px-2 text-xs font-medium transition-colors",
                    mode === "percentage"
                      ? "border border-border bg-background text-foreground shadow-none"
                      : "border border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  %
                </button>
                <button
                  type="button"
                  disabled={isPreviewing || isApplying}
                  onClick={() => {
                    setMode("fixed");
                    setFieldErrors((prev) => ({ ...prev, amount: [] }));
                  }}
                  className={cn(
                    "inline-flex h-(--control-height) items-center justify-center rounded-sm px-2 text-xs font-medium transition-colors",
                    mode === "fixed"
                      ? "border border-border bg-background text-foreground shadow-none"
                      : "border border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {currencySymbol}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  disabled={isPreviewing || isApplying}
                  onClick={() => {
                    setDirection("increase");
                    setFieldErrors((prev) => ({ ...prev, amount: [] }));
                  }}
                  className={cn(
                    "inline-flex h-(--control-height) items-center justify-center rounded-sm px-2 text-xs font-medium transition-colors",
                    direction === "increase"
                      ? "border border-border bg-background text-foreground shadow-none"
                      : "border border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tr.pricing.directionIncrease}
                </button>
                <button
                  type="button"
                  disabled={isPreviewing || isApplying}
                  onClick={() => {
                    setDirection("decrease");
                    setFieldErrors((prev) => ({ ...prev, amount: [] }));
                  }}
                  className={cn(
                    "inline-flex h-(--control-height) items-center justify-center rounded-sm px-2 text-xs font-medium transition-colors",
                    direction === "decrease"
                      ? "border border-border bg-background text-foreground shadow-none"
                      : "border border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tr.pricing.directionDecrease}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={amountInputId}>
                {mode === "percentage"
                  ? tr.pricing.amountLabelPercentage
                  : `${tr.pricing.amountLabelFixed} (${currencySymbol})`}
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground tabular-nums">
                  {direction === "decrease" ? "-" : "+"}
                  {mode === "percentage" ? "%" : currencySymbol}
                </span>
                <Input
                  id={amountInputId}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  max={
                    mode === "percentage"
                      ? direction === "decrease"
                        ? 90
                        : 500
                      : 1_000_000
                  }
                  value={amountRaw}
                  onChange={(event) => {
                    setAmountRaw(event.target.value);
                    if (fieldErrors.amount?.length) {
                      setFieldErrors((prev) => ({ ...prev, amount: [] }));
                    }
                  }}
                  placeholder={
                    mode === "percentage"
                      ? tr.pricing.amountPlaceholderPercentage
                      : tr.pricing.amountPlaceholderFixed
                  }
                  disabled={isPreviewing || isApplying}
                  aria-invalid={Boolean(fieldErrors.amount?.length)}
                  className="pl-11 tabular-nums shadow-none"
                />
              </div>
              {fieldErrors.amount?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.amount[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={roundingSelectId}>
                {tr.pricing.roundingLabel}
              </Label>
              <Select
                value={rounding}
                onValueChange={(value) => {
                  if (typeof value === "string" && value.length > 0) {
                    setRounding(value as PriceRoundingRule);
                  }
                }}
                disabled={isPreviewing || isApplying}
              >
                <SelectTrigger
                  id={roundingSelectId}
                  className="w-full shadow-none"
                >
                  <SelectValue>
                    {tr.pricing.roundingOptions[rounding]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="shadow-none">
                  {PRICE_ROUNDING_RULES.map((ruleKey) => (
                    <SelectItem key={ruleKey} value={ruleKey}>
                      {tr.pricing.roundingOptions[ruleKey]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Ek Seçenekler */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {tr.pricing.optionsSectionTitle}
            </h2>

            <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-muted/20 p-3">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor={includeOptionsSwitchId}
                  className="cursor-pointer text-xs font-medium leading-snug text-foreground"
                >
                  {tr.pricing.includeOptionGroupsLabel}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {tr.pricing.includeOptionGroupsHint}
                </p>
              </div>
              <Switch
                id={includeOptionsSwitchId}
                checked={includeOptionGroups}
                onCheckedChange={setIncludeOptionGroups}
                disabled={isPreviewing || isApplying}
                className="shrink-0 shadow-none"
              />
            </div>

            <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-muted/20 p-3">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor={includeInactiveSwitchId}
                  className="cursor-pointer text-xs font-medium leading-snug text-foreground"
                >
                  {tr.pricing.includeInactiveLabel}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {tr.pricing.includeInactiveHint}
                </p>
              </div>
              <Switch
                id={includeInactiveSwitchId}
                checked={includeInactive}
                onCheckedChange={setIncludeInactive}
                disabled={isPreviewing || isApplying}
                className="shrink-0 shadow-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={!canSubmitPreview}
            className="w-full gap-2 shadow-none"
          >
            {isPreviewing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Calculator className="size-4" />
            )}
            <span>
              {isPreviewing
                ? tr.pricing.previewingButton
                : tr.pricing.previewButton}
            </span>
          </Button>
        </form>

        {/* Sağ Canlı Önizleme Alanı */}
        <div className="lg:col-span-7">
          {!previewResult ? (
            <EmptyState
              icon={<Percent className="size-5" />}
              title={tr.pricing.emptyInitialTitle}
              description={tr.pricing.emptyInitialDescription}
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-none">
              {isPreviewStale ? (
                <div className="flex items-center gap-2 border-b border-border bg-amber-500/15 px-4 py-2.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>{tr.pricing.staleWarning}</span>
                </div>
              ) : null}

              <div className="flex flex-col gap-3 border-b border-border bg-muted/30 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-foreground tabular-nums">
                    {previewResult.totalMatchedProducts} ürün etkilenecek (
                    {effectiveChangedCount} üründe fiyat değişiyor)
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>Para birimi: {previewResult.currency}</span>
                    {manualOverridesCount > 0 ? (
                      <button
                        type="button"
                        disabled={isPreviewing || isApplying}
                        onClick={() => setManualOverrides({})}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline disabled:opacity-50"
                      >
                        <RotateCcw className="size-3" />
                        <span>
                          {tr.pricing.resetAllOverrides} ({manualOverridesCount})
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={!canApply}
                  onClick={() => setConfirmOpen(true)}
                  className="shrink-0 gap-2 shadow-none"
                >
                  {isApplying ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  <span>
                    {isApplying
                      ? tr.pricing.applyingButton
                      : tr.pricing.applyButton}
                  </span>
                </Button>
              </div>

              {effectiveItems.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    icon={<Percent className="size-5" />}
                    title={tr.pricing.emptyMatchedTitle}
                    description={tr.pricing.emptyMatchedDescription}
                  />
                </div>
              ) : (
                <div>
                  <div className="hidden border-b border-border bg-muted/20 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_5.75rem_1rem_8.5rem_6.25rem] sm:items-center sm:gap-x-2">
                    <span>Ürün</span>
                    <span className="text-right">Eski Fiyat</span>
                    <span aria-hidden="true" />
                    <span className="text-right">Yeni Fiyat</span>
                    <span className="text-right">Değişim</span>
                  </div>
                  <div className="divide-y divide-border">
                    {effectiveItems.map((item) => (
                      <PreviewItemRow
                        key={item.productId}
                        item={item}
                        currency={previewResult.currency}
                        currencySymbol={currencySymbol}
                        disabled={isPreviewStale || isPreviewing || isApplying}
                        expanded={Boolean(expandedProductIds[item.productId])}
                        onToggleExpand={() =>
                          toggleProductExpanded(item.productId)
                        }
                        onSimplePriceChange={(nextPrice) =>
                          handleSimplePriceOverride(
                            item.productId,
                            item.newPrice,
                            nextPrice,
                          )
                        }
                        onVariationPriceChange={(
                          variationId,
                          calculatedPrice,
                          nextPrice,
                        ) =>
                          handleVariationPriceOverride(
                            item.productId,
                            variationId,
                            calculatedPrice,
                            nextPrice,
                          )
                        }
                        onResetOverride={() =>
                          handleResetProductOverride(item.productId)
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!isApplying) {
            setConfirmOpen(open);
          }
        }}
      >
        <AlertDialogContent className="border border-border shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle>{tr.pricing.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground tabular-nums">
                {effectiveChangedCount}
              </span>{" "}
              ürünün fiyatı kalıcı olarak güncellenecek ve canlı QR menüye
              anında yansıyacaktır. Devam etmek istiyor musunuz?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isApplying} className="shadow-none">
              {tr.pricing.confirmCancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isApplying}
              onClick={handleConfirmApply}
              className="gap-2 shadow-none"
            >
              {isApplying ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              <span>
                {isApplying
                  ? tr.pricing.applyingButton
                  : tr.pricing.confirmAction}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface PriceDiffBadgeProps {
  diff: number;
  currency: BulkPricePreviewResult["currency"];
}

function PriceDiffBadge({ diff, currency }: PriceDiffBadgeProps) {
  const isIncrease = diff > 0;
  const isDecrease = diff < 0;

  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-0.5 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums whitespace-nowrap",
        isIncrease
          ? "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400"
          : isDecrease
            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            : "border-border bg-muted/40 text-muted-foreground",
      )}
    >
      {isIncrease ? (
        <ArrowUpRight className="size-3 shrink-0" />
      ) : isDecrease ? (
        <ArrowDownRight className="size-3 shrink-0" />
      ) : null}
      <span>
        {diff === 0
          ? tr.pricing.unchangedBadge
          : `${diff > 0 ? "+" : ""}${formatPrice(diff, currency)}`}
      </span>
    </span>
  );
}

interface PreviewItemRowProps {
  item: EffectivePreviewItem;
  currency: BulkPricePreviewResult["currency"];
  currencySymbol: string;
  disabled: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onSimplePriceChange: (nextPrice: number) => void;
  onVariationPriceChange: (
    variationId: string,
    calculatedPrice: number,
    nextPrice: number,
  ) => void;
  onResetOverride: () => void;
}

function PreviewItemRow({
  item,
  currency,
  currencySymbol,
  disabled,
  expanded,
  onToggleExpand,
  onSimplePriceChange,
  onVariationPriceChange,
  onResetOverride,
}: PreviewItemRowProps) {
  const hasVariations = item.effectiveVariations.length > 0;
  const hasSubSection = hasVariations || item.optionChangesCount > 0;

  return (
    <div className="px-4 py-3">
      <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_5.75rem_1rem_8.5rem_7.25rem] sm:items-center sm:gap-x-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-medium text-foreground">
              {item.productName}
            </span>
            {!item.isActive ? (
              <Badge
                variant="secondary"
                className="px-1.5 py-0 text-[10px] font-medium"
              >
                {tr.pricing.inactiveBadge}
              </Badge>
            ) : null}
            {item.isManuallyEdited ? (
              <Badge
                variant="outline"
                className="border-primary/40 px-1.5 py-0 text-[10px] font-medium text-primary"
              >
                {tr.pricing.manualEditedBadge}
              </Badge>
            ) : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {item.menuName} / {item.categoryName}
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_0.75rem_7.75rem_auto] items-center gap-x-1.5 sm:contents">
          <span className="text-right text-sm text-muted-foreground line-through tabular-nums whitespace-nowrap">
            {formatPrice(item.oldPrice, currency)}
          </span>
          <ArrowRight
            aria-hidden="true"
            className="mx-auto size-3.5 shrink-0 text-muted-foreground"
          />
          <div className="flex items-center justify-end gap-1">
            {hasVariations ? (
              <span className="text-right text-sm font-semibold text-foreground tabular-nums whitespace-nowrap">
                {formatPrice(item.effectiveNewPrice, currency)}
              </span>
            ) : (
              <PriceNumberInput
                value={item.effectiveNewPrice}
                currencySymbol={currencySymbol}
                disabled={disabled}
                isModified={item.hasProductOverride}
                onChange={onSimplePriceChange}
                ariaLabel={`${item.productName} yeni fiyatı`}
              />
            )}
          </div>
          <div className="flex items-center justify-end gap-1">
            <PriceDiffBadge diff={item.effectivePriceDiff} currency={currency} />
            {item.isManuallyEdited ? (
              <button
                type="button"
                disabled={disabled}
                onClick={onResetOverride}
                title={tr.pricing.resetRowOverride}
                aria-label={`${item.productName} - ${tr.pricing.resetRowOverride}`}
                className="inline-flex h-(--control-height) w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground disabled:pointer-events-none disabled:opacity-40 sm:size-(--control-height)"
              >
                <RotateCcw className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {hasSubSection ? (
        <div className="mt-2">
          <div className="flex flex-wrap items-center gap-2">
            {hasVariations ? (
              <button
                type="button"
                onClick={onToggleExpand}
                className="inline-flex h-(--control-height) items-center gap-1 rounded-sm border border-border bg-muted/30 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground tabular-nums"
              >
                <span>
                  {item.effectiveVariations.length}{" "}
                  {tr.pricing.variationsEditLabel}
                  {item.effectiveVariationChangesCount > 0
                    ? ` (${item.effectiveVariationChangesCount} değişti)`
                    : ""}
                </span>
                {expanded ? (
                  <ChevronUp className="size-3" />
                ) : (
                  <ChevronDown className="size-3" />
                )}
              </button>
            ) : null}

            {item.optionChangesCount > 0 ? (
              <span className="inline-flex items-center rounded-sm border border-border bg-muted/30 px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {item.optionChangesCount} {tr.pricing.optionsLabel}
              </span>
            ) : null}
          </div>

          {expanded && hasVariations ? (
            <div className="mt-2 divide-y divide-border rounded-md border border-border bg-muted/20">
              {item.effectiveVariations.map((variation, idx) => {
                const calculatedVariation = item.variations[idx];
                const variationDiff = roundToTwoDecimals(
                  variation.newPrice - variation.oldPrice,
                );
                const isVarModified =
                  variation.id in item.variationOverrides;

                return (
                  <div
                    key={variation.id}
                    className="flex flex-col gap-1.5 px-3 py-2 text-xs sm:grid sm:grid-cols-[minmax(0,1fr)_5.25rem_1rem_8.25rem_6rem] sm:items-center sm:gap-x-2"
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium text-foreground">
                        {variation.label}
                      </span>
                      {variation.isDefault ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 px-1 py-0 text-[10px] font-medium"
                        >
                          Varsayılan
                        </Badge>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)_0.875rem_7.25rem_5rem] items-center gap-x-1.5 sm:contents">
                      <span className="text-right text-muted-foreground line-through tabular-nums whitespace-nowrap">
                        {formatPrice(variation.oldPrice, currency)}
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="mx-auto size-3 shrink-0 text-muted-foreground"
                      />
                      <PriceNumberInput
                        size="sm"
                        value={variation.newPrice}
                        currencySymbol={currencySymbol}
                        disabled={disabled}
                        isModified={isVarModified}
                        onChange={(nextPrice) =>
                          onVariationPriceChange(
                            variation.id,
                            calculatedVariation?.newPrice ?? variation.newPrice,
                            nextPrice,
                          )
                        }
                        ariaLabel={`${item.productName} - ${variation.label} yeni fiyatı`}
                      />
                      <div className="flex justify-end">
                        <PriceDiffBadge
                          diff={variationDiff}
                          currency={currency}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
