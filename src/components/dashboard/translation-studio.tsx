"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Languages,
  Loader2,
  Save,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  saveManualTranslationsAction,
  toggleLocalePublishAction,
} from "@/actions/translation.actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  SUPPORTED_LOCALES,
  type AutoTranslateResult,
  type LocaleCoverageSummary,
  type LocaleTranslationBundle,
  type LocalizedTextFields,
  type ProductLocalizedFields,
  type TargetLocaleCode,
  type TranslatableProductItem,
  type TranslationMode,
  type TranslationQuotaStatus,
  type TranslationWorkspaceData,
} from "@/core/domain";
import { buildQrHref } from "@/lib/i18n/qr-locales";
import { tr } from "@/lib/i18n/tr";
import { normalizeTurkishText } from "@/lib/search/turkish-normalize";
import { cn } from "@/lib/utils";

interface TranslationStudioProps {
  workspace: TranslationWorkspaceData;
}

type EditorFilter = "all" | "missing";

function normalizeValue(value: string | undefined): string {
  return (value ?? "").trim();
}

function isSimpleEntryMissing(
  sourceName: string,
  sourceDescription: string,
  fields: LocalizedTextFields | undefined,
): boolean {
  if (!normalizeValue(fields?.name)) {
    return true;
  }
  if (normalizeValue(sourceDescription) && !normalizeValue(fields?.description)) {
    return true;
  }
  return false;
}

function isProductEntryMissing(
  product: TranslatableProductItem,
  fields: ProductLocalizedFields | undefined,
): boolean {
  if (isSimpleEntryMissing(product.name, product.description, fields)) {
    return true;
  }
  for (const variation of product.variations) {
    if (!normalizeValue(fields?.variationLabels?.[variation.id])) {
      return true;
    }
  }
  for (const group of product.optionGroups) {
    if (!normalizeValue(fields?.optionGroupNames?.[group.id])) {
      return true;
    }
    for (const option of group.options) {
      if (!normalizeValue(fields?.optionItemNames?.[option.id])) {
        return true;
      }
    }
  }
  return false;
}

function areSimpleFieldsEqual(
  a: LocalizedTextFields | undefined,
  b: LocalizedTextFields | undefined,
): boolean {
  return (
    normalizeValue(a?.name) === normalizeValue(b?.name) &&
    normalizeValue(a?.description) === normalizeValue(b?.description)
  );
}

function areRecordsEqual(
  a: Record<string, string> | undefined,
  b: Record<string, string> | undefined,
): boolean {
  const keysA = Object.keys(a ?? {}).filter((k) => normalizeValue(a?.[k]));
  const keysB = Object.keys(b ?? {}).filter((k) => normalizeValue(b?.[k]));
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (normalizeValue(a?.[key]) !== normalizeValue(b?.[key])) {
      return false;
    }
  }
  return true;
}

function areProductFieldsEqual(
  a: ProductLocalizedFields | undefined,
  b: ProductLocalizedFields | undefined,
): boolean {
  return (
    areSimpleFieldsEqual(a, b) &&
    areRecordsEqual(a?.variationLabels, b?.variationLabels) &&
    areRecordsEqual(a?.optionGroupNames, b?.optionGroupNames) &&
    areRecordsEqual(a?.optionItemNames, b?.optionItemNames)
  );
}

function matchesSearchTexts(
  texts: Array<string | undefined>,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) {
    return true;
  }
  return texts.some(
    (text) =>
      typeof text === "string" &&
      normalizeTurkishText(text).includes(normalizedQuery),
  );
}

export function TranslationStudio({ workspace }: TranslationStudioProps) {
  const router = useRouter();
  const { activeLocale, snapshot } = workspace;
  const activeMeta = SUPPORTED_LOCALES[activeLocale];

  const [bundle, setBundle] = useState<LocaleTranslationBundle>(
    workspace.translations,
  );
  const [baseline, setBaseline] = useState<LocaleTranslationBundle>(
    workspace.translations,
  );
  const [coverages, setCoverages] = useState<LocaleCoverageSummary[]>(
    workspace.coverages,
  );
  const [quota, setQuota] = useState<TranslationQuotaStatus>(workspace.quota);
  const [mode, setMode] = useState<TranslationMode>("missing_only");
  const [filter, setFilter] = useState<EditorFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedProductIds, setExpandedProductIds] = useState<Set<string>>(
    () => new Set(),
  );

  const [isAutoTranslating, setIsAutoTranslating] = useState(false);
  const [isSaving, startSavingTransition] = useTransition();
  const [isTogglingPublish, startPublishTransition] = useTransition();

  const activeCoverage =
    coverages.find((item) => item.locale === activeLocale) ?? coverages[0];

  const dirtySummary = useMemo(() => {
    const sloganDirty =
      normalizeValue(bundle.slogan) !== normalizeValue(baseline.slogan);

    const dirtyMenuIds: string[] = [];
    for (const menu of snapshot.menus) {
      if (!areSimpleFieldsEqual(bundle.menus[menu.id], baseline.menus[menu.id])) {
        dirtyMenuIds.push(menu.id);
      }
    }

    const dirtyCategoryIds: string[] = [];
    for (const category of snapshot.categories) {
      if (
        !areSimpleFieldsEqual(
          bundle.categories[category.id],
          baseline.categories[category.id],
        )
      ) {
        dirtyCategoryIds.push(category.id);
      }
    }

    const dirtyProductIds: string[] = [];
    for (const product of snapshot.products) {
      if (
        !areProductFieldsEqual(
          bundle.products[product.id],
          baseline.products[product.id],
        )
      ) {
        dirtyProductIds.push(product.id);
      }
    }

    const dirtyCount =
      (sloganDirty ? 1 : 0) +
      dirtyMenuIds.length +
      dirtyCategoryIds.length +
      dirtyProductIds.length;

    return {
      sloganDirty,
      dirtyMenuIds,
      dirtyCategoryIds,
      dirtyProductIds,
      dirtyCount,
    };
  }, [bundle, baseline, snapshot]);

  const [prevWorkspace, setPrevWorkspace] = useState(workspace);
  if (prevWorkspace !== workspace) {
    setPrevWorkspace(workspace);
    setCoverages(workspace.coverages);
    setQuota(workspace.quota);
    if (dirtySummary.dirtyCount === 0) {
      setBundle(workspace.translations);
      setBaseline(workspace.translations);
    }
  }

  const missingCounts = useMemo(() => {
    const hasSlogan = Boolean(normalizeValue(snapshot.slogan));
    const sloganMissing =
      hasSlogan && !normalizeValue(bundle.slogan) ? 1 : 0;
    const menusMissing = snapshot.menus.filter((m) =>
      isSimpleEntryMissing(m.name, m.description, bundle.menus[m.id]),
    ).length;
    const categoriesMissing = snapshot.categories.filter((c) =>
      isSimpleEntryMissing(c.name, c.description, bundle.categories[c.id]),
    ).length;
    const productsMissing = snapshot.products.filter((p) =>
      isProductEntryMissing(p, bundle.products[p.id]),
    ).length;

    const totalItems =
      (hasSlogan ? 1 : 0) +
      snapshot.menus.length +
      snapshot.categories.length +
      snapshot.products.length;
    const totalMissing =
      sloganMissing + menusMissing + categoriesMissing + productsMissing;

    return { totalItems, totalMissing };
  }, [bundle, snapshot]);

  const menuNameMap = useMemo(
    () => new Map(snapshot.menus.map((m) => [m.id, m.name])),
    [snapshot.menus],
  );
  const categoryNameMap = useMemo(
    () => new Map(snapshot.categories.map((c) => [c.id, c.name])),
    [snapshot.categories],
  );

  const normalizedQuery = normalizeTurkishText(searchQuery);

  const showSloganSection = useMemo(() => {
    if (!normalizeValue(snapshot.slogan)) {
      return false;
    }
    const isMissing = !normalizeValue(bundle.slogan);
    if (filter === "missing" && !isMissing) {
      return false;
    }
    return matchesSearchTexts([snapshot.slogan, bundle.slogan], normalizedQuery);
  }, [snapshot.slogan, bundle.slogan, filter, normalizedQuery]);

  const filteredMenus = useMemo(() => {
    return snapshot.menus.filter((menu) => {
      const translated = bundle.menus[menu.id];
      if (
        filter === "missing" &&
        !isSimpleEntryMissing(menu.name, menu.description, translated)
      ) {
        return false;
      }
      return matchesSearchTexts(
        [
          menu.name,
          menu.description,
          translated?.name,
          translated?.description,
        ],
        normalizedQuery,
      );
    });
  }, [snapshot.menus, bundle.menus, filter, normalizedQuery]);

  const filteredCategories = useMemo(() => {
    return snapshot.categories.filter((category) => {
      const translated = bundle.categories[category.id];
      if (
        filter === "missing" &&
        !isSimpleEntryMissing(category.name, category.description, translated)
      ) {
        return false;
      }
      return matchesSearchTexts(
        [
          category.name,
          category.description,
          translated?.name,
          translated?.description,
        ],
        normalizedQuery,
      );
    });
  }, [snapshot.categories, bundle.categories, filter, normalizedQuery]);

  const filteredProducts = useMemo(() => {
    return snapshot.products.filter((product) => {
      const translated = bundle.products[product.id];
      if (
        filter === "missing" &&
        !isProductEntryMissing(product, translated)
      ) {
        return false;
      }
      return matchesSearchTexts(
        [
          product.name,
          product.description,
          translated?.name,
          translated?.description,
          ...product.variations.map((v) => v.label),
          ...Object.values(translated?.variationLabels ?? {}),
          ...product.optionGroups.flatMap((g) => [
            g.name,
            ...g.options.map((o) => o.label),
          ]),
          ...Object.values(translated?.optionGroupNames ?? {}),
          ...Object.values(translated?.optionItemNames ?? {}),
        ],
        normalizedQuery,
      );
    });
  }, [snapshot.products, bundle.products, filter, normalizedQuery]);

  const hasAnyTranslatableContent =
    Boolean(normalizeValue(snapshot.slogan)) ||
    snapshot.menus.length > 0 ||
    snapshot.categories.length > 0 ||
    snapshot.products.length > 0;

  const hasVisibleEditorItems =
    showSloganSection ||
    filteredMenus.length > 0 ||
    filteredCategories.length > 0 ||
    filteredProducts.length > 0;

  function handleLocaleSwitch(nextLocale: TargetLocaleCode) {
    if (nextLocale === activeLocale) {
      return;
    }
    if (
      dirtySummary.dirtyCount > 0 &&
      !window.confirm(tr.translations.unsavedSwitchConfirm)
    ) {
      return;
    }
    router.push(
      `/dashboard/${snapshot.restaurantId}/translations?locale=${nextLocale}`,
    );
  }

  function handleTogglePublish(checked: boolean) {
    startPublishTransition(async () => {
      const result = await toggleLocalePublishAction(snapshot.restaurantId, {
        targetLocale: activeLocale,
        isPublished: checked,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setCoverages((prev) =>
        prev.map((item) =>
          item.locale === activeLocale
            ? { ...item, isPublished: checked }
            : item,
        ),
      );

      if (checked) {
        toast.success(tr.translations.publishSuccess);
        if (activeCoverage && activeCoverage.coveragePercent === 0) {
          toast.warning(tr.translations.publishZeroCoverageWarning);
        }
      } else {
        toast.success(tr.translations.unpublishSuccess);
      }

      router.refresh();
    });
  }

  async function handleAutoTranslate() {
    if (isAutoTranslating || !quota.canTranslate) {
      return;
    }

    setIsAutoTranslating(true);
    try {
      const response = await fetch(
        `/api/dashboard/restaurants/${snapshot.restaurantId}/translations/auto`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            targetLocale: activeLocale,
            mode,
          }),
        },
      );

      const data = (await response.json()) as
        | AutoTranslateResult
        | { error?: string };

      if (!response.ok) {
        const message =
          "error" in data && data.error
            ? data.error
            : tr.translations.autoTranslateError;
        toast.error(message);
        return;
      }

      const result = data as AutoTranslateResult;
      setQuota(result.quota);
      setCoverages(result.coverages);

      if (result.skippedAll) {
        toast.info(tr.translations.autoTranslateSkippedAll);
        return;
      }

      setBundle(result.translations);
      setBaseline(result.translations);

      toast.success(
        `${result.translatedCount} ${tr.translations.autoTranslateSuccessSuffix}`,
      );
      router.refresh();
    } catch {
      toast.error(tr.translations.autoTranslateError);
    } finally {
      setIsAutoTranslating(false);
    }
  }

  function handleSaveManualChanges() {
    if (dirtySummary.dirtyCount === 0) {
      toast.info(tr.translations.saveNoChanges);
      return;
    }

    startSavingTransition(async () => {
      const menusPayload: Record<string, LocalizedTextFields> = {};
      for (const id of dirtySummary.dirtyMenuIds) {
        const entry = bundle.menus[id];
        menusPayload[id] = {
          name: normalizeValue(entry?.name),
          description: normalizeValue(entry?.description),
        };
      }

      const categoriesPayload: Record<string, LocalizedTextFields> = {};
      for (const id of dirtySummary.dirtyCategoryIds) {
        const entry = bundle.categories[id];
        categoriesPayload[id] = {
          name: normalizeValue(entry?.name),
          description: normalizeValue(entry?.description),
        };
      }

      const productsPayload: Record<string, ProductLocalizedFields> = {};
      for (const id of dirtySummary.dirtyProductIds) {
        const entry = bundle.products[id];
        productsPayload[id] = {
          name: normalizeValue(entry?.name),
          description: normalizeValue(entry?.description),
          ...(entry?.variationLabels
            ? { variationLabels: entry.variationLabels }
            : {}),
          ...(entry?.optionGroupNames
            ? { optionGroupNames: entry.optionGroupNames }
            : {}),
          ...(entry?.optionItemNames
            ? { optionItemNames: entry.optionItemNames }
            : {}),
        };
      }

      const result = await saveManualTranslationsAction(snapshot.restaurantId, {
        targetLocale: activeLocale,
        ...(dirtySummary.sloganDirty
          ? { slogan: normalizeValue(bundle.slogan) }
          : {}),
        ...(Object.keys(menusPayload).length > 0
          ? { menus: menusPayload }
          : {}),
        ...(Object.keys(categoriesPayload).length > 0
          ? { categories: categoriesPayload }
          : {}),
        ...(Object.keys(productsPayload).length > 0
          ? { products: productsPayload }
          : {}),
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setBaseline(bundle);
      const savedTotalItems = missingCounts.totalItems;
      const savedTranslatedItems =
        savedTotalItems - missingCounts.totalMissing;
      const savedPercent =
        savedTotalItems === 0
          ? 100
          : Math.round((savedTranslatedItems / savedTotalItems) * 100);

      setCoverages((prev) =>
        prev.map((item) =>
          item.locale === activeLocale
            ? {
                ...item,
                totalItems: savedTotalItems,
                translatedItems: savedTranslatedItems,
                coveragePercent: savedPercent,
              }
            : item,
        ),
      );

      toast.success(
        `${result.data.updatedCount} ${tr.translations.saveSuccessSuffix}`,
      );
      router.refresh();
    });
  }

  function updateMenuField(
    id: string,
    field: "name" | "description",
    value: string,
  ) {
    setBundle((prev) => ({
      ...prev,
      menus: {
        ...prev.menus,
        [id]: {
          ...prev.menus[id],
          [field]: value,
        },
      },
    }));
  }

  function updateCategoryField(
    id: string,
    field: "name" | "description",
    value: string,
  ) {
    setBundle((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [id]: {
          ...prev.categories[id],
          [field]: value,
        },
      },
    }));
  }

  function updateProductField(
    id: string,
    field: "name" | "description",
    value: string,
  ) {
    setBundle((prev) => ({
      ...prev,
      products: {
        ...prev.products,
        [id]: {
          ...prev.products[id],
          [field]: value,
        },
      },
    }));
  }

  function updateProductNestedField(
    productId: string,
    bucket: "variationLabels" | "optionGroupNames" | "optionItemNames",
    nestedId: string,
    value: string,
  ) {
    setBundle((prev) => {
      const currentProduct = prev.products[productId] ?? {};
      return {
        ...prev,
        products: {
          ...prev.products,
          [productId]: {
            ...currentProduct,
            [bucket]: {
              ...currentProduct[bucket],
              [nestedId]: value,
            },
          },
        },
      };
    });
  }

  function toggleProductExpanded(productId: string) {
    setExpandedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }

  const publicPreviewHref = buildQrHref(`/qr/${snapshot.slug}`, activeLocale);

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.translations.pageTitle}
        description={tr.translations.pageDescription}
        actions={
          <Badge
            variant="outline"
            className="h-7 gap-1.5 px-2.5 text-xs font-medium tabular-nums"
          >
            <Sparkles className="size-3.5 text-muted-foreground" />
            <span>
              {tr.translations.quotaBadgePrefix} {quota.used} / {quota.limit}{" "}
              {tr.translations.quotaBadgeSuffix}
            </span>
          </Badge>
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        {coverages.map((item) => {
          const meta = SUPPORTED_LOCALES[item.locale];
          const isSelected = item.locale === activeLocale;

          return (
            <button
              key={item.locale}
              type="button"
              onClick={() => handleLocaleSwitch(item.locale)}
              aria-current={isSelected ? "page" : undefined}
              className={cn(
                "flex flex-col justify-between gap-3 p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none",
                isSelected
                  ? "bg-card"
                  : "bg-muted/30 hover:bg-muted/60",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold uppercase text-muted-foreground">
                      {meta.code}
                    </span>
                    <span className="truncate text-sm font-semibold text-foreground">
                      {meta.labelTr}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {meta.nativeLabel}
                  </p>
                </div>

                {item.isPublished ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                    />
                    {tr.translations.publishedBadge}
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {tr.translations.draftBadge}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-semibold text-foreground">
                    %{item.coveragePercent}
                  </span>
                  <span className="text-muted-foreground">
                    {item.translatedItems}/{item.totalItems} öğe
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full transition-all",
                      isSelected ? "bg-primary" : "bg-foreground/45",
                    )}
                    style={{ width: `${item.coveragePercent}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {activeMeta.labelTr} ({activeMeta.nativeLabel})
            </h2>
            {activeMeta.dir === "rtl" ? (
              <Badge variant="outline" className="text-[11px]">
                {tr.translations.rtlBadge}
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5 border-l border-border pl-4">
            <Switch
              id="locale-publish-switch"
              checked={activeCoverage?.isPublished ?? false}
              disabled={isTogglingPublish}
              onCheckedChange={handleTogglePublish}
            />
            <label
              htmlFor="locale-publish-switch"
              className="cursor-pointer text-sm font-medium text-foreground"
            >
              {tr.translations.publishToggleLabel}
            </label>
          </div>

          {activeCoverage?.isPublished ? (
            <Link
              href={publicPreviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shadow-none",
              )}
            >
              <ExternalLink className="size-3.5" />
              <span>Önizle</span>
            </Link>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={mode}
            onValueChange={(value) => {
              if (value === "missing_only" || value === "overwrite_all") {
                setMode(value);
              }
            }}
          >
            <SelectTrigger className="w-48 shadow-none">
              <SelectValue>
                {mode === "missing_only"
                  ? tr.translations.modeMissingOnly
                  : tr.translations.modeOverwriteAll}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="shadow-none">
              <SelectItem value="missing_only">
                {tr.translations.modeMissingOnly}
              </SelectItem>
              <SelectItem value="overwrite_all">
                {tr.translations.modeOverwriteAll}
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={handleAutoTranslate}
            disabled={
              isAutoTranslating ||
              !quota.canTranslate ||
              !hasAnyTranslatableContent
            }
            className="shadow-none"
          >
            {isAutoTranslating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            <span>
              {isAutoTranslating
                ? tr.translations.autoTranslatingButton
                : tr.translations.autoTranslateButton}
            </span>
          </Button>

          {!quota.canTranslate ? (
            <Link
              href={`/dashboard/${snapshot.restaurantId}/subscription`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-amber-500/40 bg-amber-500/10 text-amber-700 shadow-none dark:text-amber-300",
              )}
            >
              {tr.translations.upgradePlanLink}
            </Link>
          ) : null}
        </div>
      </div>

      {!hasAnyTranslatableContent ? (
        <EmptyState
          icon={<Languages className="size-5" />}
          title={tr.translations.emptyContentTitle}
          description={tr.translations.emptyContentDescription}
          action={
            <Link
              href={`/dashboard/${snapshot.restaurantId}/menus`}
              className={cn(buttonVariants({ size: "sm" }), "shadow-none")}
            >
              {tr.translations.emptyContentAction}
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 p-3.5 sm:px-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-(--control-height) items-center rounded-md border border-border bg-background p-0.5">
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className={cn(
                    "inline-flex h-full items-center rounded-sm px-3 text-xs font-medium tabular-nums transition-colors",
                    filter === "all"
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tr.translations.filterAll} ({missingCounts.totalItems})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("missing")}
                  className={cn(
                    "inline-flex h-full items-center rounded-sm px-3 text-xs font-medium tabular-nums transition-colors",
                    filter === "missing"
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tr.translations.filterMissing} ({missingCounts.totalMissing})
                </button>
              </div>

              <div className="relative w-full min-w-56 sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={tr.translations.searchPlaceholder}
                  aria-label={tr.translations.searchPlaceholder}
                  className="pl-8 text-sm shadow-none"
                />
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant={dirtySummary.dirtyCount > 0 ? "default" : "outline"}
              disabled={dirtySummary.dirtyCount === 0 || isSaving}
              onClick={handleSaveManualChanges}
              className="tabular-nums shadow-none"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>
                {isSaving
                  ? tr.translations.savingChangesButton
                  : dirtySummary.dirtyCount > 0
                    ? `${tr.translations.saveChangesButton} (${dirtySummary.dirtyCount})`
                    : tr.translations.saveChangesButton}
              </span>
            </Button>
          </div>

          {!hasVisibleEditorItems ? (
            <div className="p-6">
              <EmptyState
                icon={<Search className="size-5" />}
                title={tr.translations.emptyFilterTitle}
                description={tr.translations.emptyFilterDescription}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilter("all");
                      setSearchQuery("");
                    }}
                  >
                    {tr.translations.emptyFilterAction}
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-border">
              {showSloganSection ? (
                <section aria-labelledby="section-slogan">
                  <div className="border-b border-border bg-muted/40 px-4 py-2.5">
                    <h3
                      id="section-slogan"
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {tr.translations.sectionSlogan}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {tr.translations.sourceColumnTitle}
                        </span>
                        {!normalizeValue(bundle.slogan) ? (
                          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {tr.translations.missingBadge}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm leading-relaxed text-foreground">
                        {snapshot.slogan}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="translation-slogan"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {activeMeta.labelTr}
                      </label>
                      <Textarea
                        id="translation-slogan"
                        dir={activeMeta.dir}
                        rows={2}
                        maxLength={200}
                        value={bundle.slogan ?? ""}
                        onChange={(event) =>
                          setBundle((prev) => ({
                            ...prev,
                            slogan: event.target.value,
                          }))
                        }
                        className="resize-none text-sm shadow-none"
                      />
                    </div>
                  </div>
                </section>
              ) : null}

              {filteredMenus.length > 0 ? (
                <section aria-labelledby="section-menus">
                  <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                    <h3
                      id="section-menus"
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {tr.translations.sectionMenus}
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {filteredMenus.length}
                    </span>
                  </div>

                  <div className="divide-y divide-border">
                    {filteredMenus.map((menu) => {
                      const translated = bundle.menus[menu.id];
                      const isMissing = isSimpleEntryMissing(
                        menu.name,
                        menu.description,
                        translated,
                      );

                      return (
                        <div
                          key={menu.id}
                          className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-foreground">
                                {menu.name}
                              </span>
                              {isMissing ? (
                                <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  {tr.translations.missingBadge}
                                </span>
                              ) : null}
                            </div>
                            {menu.description ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {menu.description}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Input
                              dir={activeMeta.dir}
                              maxLength={120}
                              aria-label={`${menu.name} (${activeMeta.code})`}
                              value={translated?.name ?? ""}
                              onChange={(event) =>
                                updateMenuField(
                                  menu.id,
                                  "name",
                                  event.target.value,
                                )
                              }
                              className="text-sm shadow-none"
                            />
                            {menu.description ? (
                              <Textarea
                                dir={activeMeta.dir}
                                rows={2}
                                maxLength={600}
                                aria-label={`${menu.name} açıklama (${activeMeta.code})`}
                                value={translated?.description ?? ""}
                                onChange={(event) =>
                                  updateMenuField(
                                    menu.id,
                                    "description",
                                    event.target.value,
                                  )
                                }
                                className="resize-none text-xs shadow-none"
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {filteredCategories.length > 0 ? (
                <section aria-labelledby="section-categories">
                  <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                    <h3
                      id="section-categories"
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {tr.translations.sectionCategories}
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {filteredCategories.length}
                    </span>
                  </div>

                  <div className="divide-y divide-border">
                    {filteredCategories.map((category) => {
                      const translated = bundle.categories[category.id];
                      const isMissing = isSimpleEntryMissing(
                        category.name,
                        category.description,
                        translated,
                      );
                      const parentMenuName = menuNameMap.get(category.menuId);

                      return (
                        <div
                          key={category.id}
                          className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-foreground">
                                {category.name}
                              </span>
                              {parentMenuName ? (
                                <span className="text-xs text-muted-foreground">
                                  ({parentMenuName})
                                </span>
                              ) : null}
                              {isMissing ? (
                                <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  {tr.translations.missingBadge}
                                </span>
                              ) : null}
                            </div>
                            {category.description ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {category.description}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Input
                              dir={activeMeta.dir}
                              maxLength={120}
                              aria-label={`${category.name} (${activeMeta.code})`}
                              value={translated?.name ?? ""}
                              onChange={(event) =>
                                updateCategoryField(
                                  category.id,
                                  "name",
                                  event.target.value,
                                )
                              }
                              className="text-sm shadow-none"
                            />
                            {category.description ? (
                              <Textarea
                                dir={activeMeta.dir}
                                rows={2}
                                maxLength={600}
                                aria-label={`${category.name} açıklama (${activeMeta.code})`}
                                value={translated?.description ?? ""}
                                onChange={(event) =>
                                  updateCategoryField(
                                    category.id,
                                    "description",
                                    event.target.value,
                                  )
                                }
                                className="resize-none text-xs shadow-none"
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {filteredProducts.length > 0 ? (
                <section aria-labelledby="section-products">
                  <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                    <h3
                      id="section-products"
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {tr.translations.sectionProducts}
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {filteredProducts.length}
                    </span>
                  </div>

                  <div className="divide-y divide-border">
                    {filteredProducts.map((product) => {
                      const translated = bundle.products[product.id];
                      const isMissing = isProductEntryMissing(
                        product,
                        translated,
                      );
                      const hasNestedFields =
                        product.variations.length > 0 ||
                        product.optionGroups.length > 0;
                      const isExpanded = expandedProductIds.has(product.id);
                      const parentCategoryName = categoryNameMap.get(
                        product.categoryId,
                      );

                      return (
                        <div key={product.id} className="space-y-3 p-4">
                          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">
                                  {product.name}
                                </span>
                                {parentCategoryName ? (
                                  <span className="text-xs text-muted-foreground">
                                    ({parentCategoryName})
                                  </span>
                                ) : null}
                                {isMissing ? (
                                  <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                    {tr.translations.missingBadge}
                                  </span>
                                ) : null}
                              </div>
                              {product.description ? (
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                  {product.description}
                                </p>
                              ) : null}

                              {hasNestedFields ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleProductExpanded(product.id)
                                  }
                                  className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="size-3.5" />
                                  ) : (
                                    <ChevronRight className="size-3.5" />
                                  )}
                                  <span>
                                    {tr.translations.variationsAndOptionsLabel} (
                                    <span className="tabular-nums">
                                      {product.variations.length +
                                        product.optionGroups.length}
                                    </span>
                                    )
                                  </span>
                                </button>
                              ) : null}
                            </div>

                            <div className="space-y-2">
                              <Input
                                dir={activeMeta.dir}
                                maxLength={120}
                                aria-label={`${product.name} (${activeMeta.code})`}
                                value={translated?.name ?? ""}
                                onChange={(event) =>
                                  updateProductField(
                                    product.id,
                                    "name",
                                    event.target.value,
                                  )
                                }
                                className="text-sm shadow-none"
                              />
                              {product.description ? (
                                <Textarea
                                  dir={activeMeta.dir}
                                  rows={2}
                                  maxLength={600}
                                  aria-label={`${product.name} açıklama (${activeMeta.code})`}
                                  value={translated?.description ?? ""}
                                  onChange={(event) =>
                                    updateProductField(
                                      product.id,
                                      "description",
                                      event.target.value,
                                    )
                                  }
                                  className="resize-none text-xs shadow-none"
                                />
                              ) : null}
                            </div>
                          </div>

                          {hasNestedFields && isExpanded ? (
                            <div className="space-y-4 rounded-md border border-border bg-muted/25 p-3.5">
                              {product.variations.length > 0 ? (
                                <div className="space-y-2">
                                  <p className="text-xs font-semibold text-muted-foreground">
                                    {tr.translations.variationsGroupTitle}
                                  </p>
                                  <div className="divide-y divide-border rounded-md border border-border bg-card">
                                    {product.variations.map((variation) => (
                                      <div
                                        key={variation.id}
                                        className="grid grid-cols-1 items-center gap-3 p-2.5 lg:grid-cols-2"
                                      >
                                        <span className="text-xs font-medium text-foreground">
                                          {variation.label}
                                        </span>
                                        <Input
                                          dir={activeMeta.dir}
                                          maxLength={80}
                                          aria-label={`${variation.label} (${activeMeta.code})`}
                                          value={
                                            translated?.variationLabels?.[
                                              variation.id
                                            ] ?? ""
                                          }
                                          onChange={(event) =>
                                            updateProductNestedField(
                                              product.id,
                                              "variationLabels",
                                              variation.id,
                                              event.target.value,
                                            )
                                          }
                                          className="text-xs shadow-none"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : null}

                              {product.optionGroups.length > 0 ? (
                                <div className="space-y-2">
                                  <p className="text-xs font-semibold text-muted-foreground">
                                    {tr.translations.optionGroupsTitle}
                                  </p>
                                  <div className="space-y-2.5">
                                    {product.optionGroups.map((group) => (
                                      <div
                                        key={group.id}
                                        className="divide-y divide-border rounded-md border border-border bg-card"
                                      >
                                        <div className="grid grid-cols-1 items-center gap-3 bg-muted/30 p-2.5 lg:grid-cols-2">
                                          <span className="text-xs font-semibold text-foreground">
                                            {group.name}
                                          </span>
                                          <Input
                                            dir={activeMeta.dir}
                                            maxLength={80}
                                            aria-label={`${group.name} (${activeMeta.code})`}
                                            value={
                                              translated?.optionGroupNames?.[
                                                group.id
                                              ] ?? ""
                                            }
                                            onChange={(event) =>
                                              updateProductNestedField(
                                                product.id,
                                                "optionGroupNames",
                                                group.id,
                                                event.target.value,
                                              )
                                            }
                                            className="text-xs shadow-none"
                                          />
                                        </div>

                                        {group.options.map((option) => (
                                          <div
                                            key={option.id}
                                            className="grid grid-cols-1 items-center gap-3 p-2.5 lg:grid-cols-2"
                                          >
                                            <span className="pl-2 text-xs text-muted-foreground">
                                              {option.label}
                                            </span>
                                            <Input
                                              dir={activeMeta.dir}
                                              maxLength={80}
                                              aria-label={`${option.label} (${activeMeta.code})`}
                                              value={
                                                translated?.optionItemNames?.[
                                                  option.id
                                                ] ?? ""
                                              }
                                              onChange={(event) =>
                                                updateProductNestedField(
                                                  product.id,
                                                  "optionItemNames",
                                                  option.id,
                                                  event.target.value,
                                                )
                                              }
                                              className="text-xs shadow-none"
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
