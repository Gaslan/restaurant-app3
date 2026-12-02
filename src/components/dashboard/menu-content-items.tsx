"use client";

import Image from "next/image";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  ImageIcon,
  Layers,
  Pencil,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  type Category,
  type CurrencyCode,
  type Product,
} from "@/core/domain";
import { formatPrice } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

export function toCategoryDragId(id: string): string {
  return `cat:${id}`;
}

export function toCategoryDropId(id: string): string {
  return `cat-drop:${id}`;
}

export function toProductDragId(id: string): string {
  return `prod:${id}`;
}

export type DragItemData =
  | { type: "category"; categoryId: string }
  | { type: "category-dropzone"; categoryId: string }
  | { type: "product"; productId: string; categoryId: string };

const TAG_LABEL_MAP = new Map<string, string>(
  PRODUCT_TAGS.map((item) => [item.key, item.label]),
);

const DIETARY_LABEL_MAP = new Map<string, string>(
  DIETARY_NOTICES.map((item) => [item.key, item.label]),
);

function getLowestVariationPrice(product: Product): number {
  if (product.variations.length === 0) {
    return product.price;
  }
  let minPrice = product.variations[0].price;
  for (let index = 1; index < product.variations.length; index += 1) {
    if (product.variations[index].price < minPrice) {
      minPrice = product.variations[index].price;
    }
  }
  return minPrice;
}

function getProductBadgeInfo(product: Product): {
  visibleBadges: string[];
  hiddenBadgeCount: number;
} {
  const badgeLabels: string[] = [];
  for (const tagKey of product.tagKeys) {
    const label = TAG_LABEL_MAP.get(tagKey);
    if (label) badgeLabels.push(label);
  }
  for (const dietaryKey of product.dietaryKeys) {
    const label = DIETARY_LABEL_MAP.get(dietaryKey);
    if (label) badgeLabels.push(label);
  }
  const visibleBadges = badgeLabels.slice(0, 3);
  return {
    visibleBadges,
    hiddenBadgeCount: Math.max(0, badgeLabels.length - visibleBadges.length),
  };
}

interface ProductRowContentProps {
  product: Product;
  currency: CurrencyCode;
  isTogglingActive?: boolean;
  isTogglingSoldOut?: boolean;
  isReordering?: boolean;
  isDragging?: boolean;
  isOverlay?: boolean;
  dragHandleProps?: Record<string, unknown>;
  onToggleActive?: (product: Product, nextActive: boolean) => void;
  onToggleSoldOut?: (product: Product, nextSoldOut: boolean) => void;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
}

function ProductRowContent({
  product,
  currency,
  isTogglingActive = false,
  isTogglingSoldOut = false,
  isReordering = false,
  isDragging = false,
  isOverlay = false,
  dragHandleProps,
  onToggleActive,
  onToggleSoldOut,
  onEdit,
  onDelete,
}: ProductRowContentProps) {
  const hasVariations = product.variations.length > 0;
  const displayPrice = hasVariations
    ? getLowestVariationPrice(product)
    : product.price;
  const { visibleBadges, hiddenBadgeCount } = getProductBadgeInfo(product);

  return (
    <div
      className={cn(
        "group flex flex-col gap-3 rounded-lg border bg-background p-3 transition-colors lg:flex-row lg:items-center lg:justify-between lg:px-3.5 lg:py-3",
        isOverlay
          ? "border-primary/60 shadow-lg ring-2 ring-primary/30"
          : isDragging
            ? "border-dashed border-primary/50 bg-muted/40 opacity-35"
            : "hover:border-border/80",
        !product.isActive && !isDragging ? "bg-muted/30" : null,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
        <button
          type="button"
          {...dragHandleProps}
          disabled={isReordering}
          aria-label={`${product.name} — ${tr.product.dragHandleLabel}`}
          className={cn(
            "mt-0.5 flex size-8 shrink-0 touch-none items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:mt-0",
            isOverlay ? "cursor-grabbing text-primary" : "cursor-grab",
            isReordering ? "pointer-events-none opacity-50" : null,
          )}
        >
          <GripVertical className="size-4" />
        </button>

        <div
          className={cn(
            "relative size-12 shrink-0 overflow-hidden rounded-md border bg-muted/50",
            !product.isActive || product.isSoldOut ? "opacity-70" : null,
          )}
        >
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/70">
              <ImageIcon className="size-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3
              className={cn(
                "truncate text-sm font-semibold tracking-tight",
                product.isActive
                  ? "text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {product.name}
            </h3>
            <Badge
              variant={product.isActive ? "default" : "secondary"}
              className="text-[11px]"
            >
              {product.isActive
                ? tr.product.statusActive
                : tr.product.statusInactive}
            </Badge>
            {product.isSoldOut ? (
              <Badge variant="destructive" className="text-[11px]">
                {tr.product.soldOut}
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-foreground tabular-nums">
              {hasVariations
                ? `${formatPrice(displayPrice, currency)}${tr.product.startingFromSuffix}`
                : formatPrice(displayPrice, currency)}
            </span>

            {hasVariations ? (
              <Badge
                variant="outline"
                className="gap-1 text-[11px] font-normal tabular-nums"
              >
                <Layers className="size-3" />
                <span>{product.variations.length} varyasyon</span>
              </Badge>
            ) : null}

            {product.optionGroups.length > 0 ? (
              <Badge
                variant="outline"
                className="gap-1 text-[11px] font-normal tabular-nums"
              >
                <SlidersHorizontal className="size-3" />
                <span>{product.optionGroups.length} opsiyon grubu</span>
              </Badge>
            ) : null}

            {visibleBadges.map((label) => (
              <Badge
                key={label}
                variant="secondary"
                className="text-[11px] font-normal"
              >
                {label}
              </Badge>
            ))}

            {hiddenBadgeCount > 0 ? (
              <Badge
                variant="outline"
                className="text-[11px] font-normal tabular-nums"
              >
                +{hiddenBadgeCount}
              </Badge>
            ) : null}

            {product.allergenKeys.length > 0 ? (
              <Badge
                variant="outline"
                className="gap-1 border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-800 tabular-nums dark:text-amber-300"
              >
                <ShieldAlert className="size-3" />
                <span>{product.allergenKeys.length} alerjen</span>
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-2.5 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0">
        <div className="flex flex-wrap items-center gap-3.5">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Switch
              size="sm"
              checked={product.isSoldOut}
              disabled={isOverlay || isTogglingSoldOut || isReordering}
              aria-label={`${product.name} tükendi durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleSoldOut?.(product, checked)
              }
            />
            <span
              className={
                product.isSoldOut ? "font-semibold text-destructive" : undefined
              }
            >
              {tr.product.soldOut}
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Switch
              size="sm"
              checked={product.isActive}
              disabled={isOverlay || isTogglingActive || isReordering}
              aria-label={`${product.name} yayın durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleActive?.(product, checked)
              }
            />
            <span>
              {product.isActive
                ? tr.product.statusActive
                : tr.product.statusInactive}
            </span>
          </label>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isOverlay}
            onClick={() => onEdit?.(product)}
            className="gap-1.5"
          >
            <Pencil className="size-3.5" />
            <span>{tr.common.edit}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isOverlay}
            aria-label={`${product.name} ${tr.common.delete}`}
            onClick={() => onDelete?.(product)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface SortableProductItemProps {
  product: Product;
  currency: CurrencyCode;
  isTogglingActive: boolean;
  isTogglingSoldOut: boolean;
  isReordering: boolean;
  onToggleActive: (product: Product, nextActive: boolean) => void;
  onToggleSoldOut: (product: Product, nextSoldOut: boolean) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function SortableProductItem({
  product,
  currency,
  isTogglingActive,
  isTogglingSoldOut,
  isReordering,
  onToggleActive,
  onToggleSoldOut,
  onEdit,
  onDelete,
}: SortableProductItemProps) {
  const dragData: DragItemData = {
    type: "product",
    productId: product.id,
    categoryId: product.categoryId,
  };

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: toProductDragId(product.id),
    data: dragData,
    disabled: isReordering,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <ProductRowContent
        product={product}
        currency={currency}
        isTogglingActive={isTogglingActive}
        isTogglingSoldOut={isTogglingSoldOut}
        isReordering={isReordering}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggleActive={onToggleActive}
        onToggleSoldOut={onToggleSoldOut}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}

export function ProductDragOverlayCard({
  product,
  currency,
}: {
  product: Product;
  currency: CurrencyCode;
}) {
  return <ProductRowContent product={product} currency={currency} isOverlay />;
}

export function CategoryDragOverlayCard({
  category,
  products,
}: {
  category: Category;
  products: Product[];
}) {
  const previewProducts = products.slice(0, 3);
  const remainingCount = Math.max(0, products.length - previewProducts.length);

  return (
    <div className="rounded-xl border border-primary/60 bg-card p-4 shadow-xl ring-2 ring-primary/30">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <GripVertical className="size-4" />
        </span>

        <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border bg-muted/50">
          {category.image ? (
            <Image
              src={category.image.url}
              alt={category.name}
              fill
              sizes="44px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/70">
              <ImageIcon className="size-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
              {category.name}
            </h2>
            <Badge variant={category.isActive ? "default" : "secondary"}>
              {category.isActive
                ? tr.category.statusActive
                : tr.category.statusInactive}
            </Badge>
          </div>
          <p className="text-xs font-medium text-primary tabular-nums">
            {products.length} {tr.menuContent.movingWithProductsSuffix}
          </p>
        </div>
      </div>

      {previewProducts.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
          {previewProducts.map((product) => (
            <Badge
              key={product.id}
              variant="secondary"
              className="max-w-44 truncate text-[11px] font-normal"
            >
              {product.name}
            </Badge>
          ))}
          {remainingCount > 0 ? (
            <Badge
              variant="outline"
              className="text-[11px] font-normal tabular-nums"
            >
              +{remainingCount}
            </Badge>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface SortableCategorySectionProps {
  category: Category;
  products: Product[];
  currency: CurrencyCode;
  isCollapsed: boolean;
  isReordering: boolean;
  isTogglingCategory: boolean;
  togglingProductActiveId: string | null;
  togglingProductSoldOutId: string | null;
  isProductDragActive: boolean;
  isDropHighlighted: boolean;
  onToggleCollapse: (categoryId: string) => void;
  onToggleCategoryActive: (category: Category, nextActive: boolean) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  onAddProduct: (category: Category) => void;
  onToggleProductActive: (product: Product, nextActive: boolean) => void;
  onToggleProductSoldOut: (product: Product, nextSoldOut: boolean) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
}

export function SortableCategorySection({
  category,
  products,
  currency,
  isCollapsed,
  isReordering,
  isTogglingCategory,
  togglingProductActiveId,
  togglingProductSoldOutId,
  isProductDragActive,
  isDropHighlighted,
  onToggleCollapse,
  onToggleCategoryActive,
  onEditCategory,
  onDeleteCategory,
  onAddProduct,
  onToggleProductActive,
  onToggleProductSoldOut,
  onEditProduct,
  onDeleteProduct,
}: SortableCategorySectionProps) {
  const categoryDragData: DragItemData = {
    type: "category",
    categoryId: category.id,
  };
  const categoryDropData: DragItemData = {
    type: "category-dropzone",
    categoryId: category.id,
  };

  const {
    attributes,
    listeners,
    setNodeRef: setSortableNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: toCategoryDragId(category.id),
    data: categoryDragData,
    disabled: isReordering,
  });

  const { setNodeRef: setDropzoneNodeRef } = useDroppable({
    id: toCategoryDropId(category.id),
    data: categoryDropData,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <section
      ref={setSortableNodeRef}
      style={style}
      aria-label={category.name}
      className={cn(
        "rounded-xl border bg-card transition-colors",
        isDragging
          ? "border-dashed border-primary/60 bg-muted/30 opacity-40"
          : "border-border",
        isDropHighlighted && !isDragging
          ? "bg-primary/[0.03] ring-2 ring-primary/40"
          : null,
        !category.isActive && !isDragging ? "bg-muted/25" : null,
      )}
    >
      <div ref={setDropzoneNodeRef} className="divide-y divide-border/70">
        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              {...attributes}
              {...listeners}
              disabled={isReordering}
              aria-label={`${category.name} — ${tr.category.dragHandleLabel}`}
              className={cn(
                "flex size-8 shrink-0 touch-none items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                isDragging ? "cursor-grabbing text-primary" : "cursor-grab",
                isReordering ? "pointer-events-none opacity-50" : null,
              )}
            >
              <GripVertical className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleCollapse(category.id)}
              aria-expanded={!isCollapsed}
              aria-label={
                isCollapsed
                  ? `${category.name} — ${tr.menuContent.expandCategory}`
                  : `${category.name} — ${tr.menuContent.collapseCategory}`
              }
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {isCollapsed ? (
                <ChevronRight className="size-4" />
              ) : (
                <ChevronDown className="size-4" />
              )}
            </button>

            <div
              className={cn(
                "relative size-11 shrink-0 overflow-hidden rounded-lg border bg-muted/50",
                !category.isActive ? "opacity-70" : null,
              )}
            >
              {category.image ? (
                <Image
                  src={category.image.url}
                  alt={category.name}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground/70">
                  <ImageIcon className="size-4" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  className={cn(
                    "truncate text-base font-semibold tracking-tight",
                    category.isActive
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {category.name}
                </h2>
                <Badge variant={category.isActive ? "default" : "secondary"}>
                  {category.isActive
                    ? tr.category.statusActive
                    : tr.category.statusInactive}
                </Badge>
                <Badge variant="outline" className="tabular-nums">
                  {products.length} {tr.menuContent.productsCountSuffix}
                </Badge>
              </div>
              {category.description ? (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {category.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
            <div className="flex items-center gap-2 pr-1">
              <Switch
                checked={category.isActive}
                disabled={isTogglingCategory || isReordering}
                aria-label={`${category.name} yayın durumu`}
                onCheckedChange={(checked: boolean) =>
                  onToggleCategoryActive(category, checked)
                }
              />
              <span className="text-xs font-medium text-muted-foreground sm:hidden">
                {category.isActive
                  ? tr.category.statusActive
                  : tr.category.statusInactive}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isReordering}
                onClick={() => onAddProduct(category)}
                className="gap-1.5"
              >
                <Plus className="size-3.5" />
                <span>{tr.menuContent.addProductToCategory}</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${category.name} ${tr.common.edit}`}
                onClick={() => onEditCategory(category)}
              >
                <Pencil className="size-4" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${category.name} ${tr.common.delete}`}
                onClick={() => onDeleteCategory(category)}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        {!isCollapsed ? (
          <div className="bg-muted/20 p-3">
            <SortableContext
              items={products.map((product) => toProductDragId(product.id))}
              strategy={verticalListSortingStrategy}
            >
              {products.length > 0 ? (
                <div className="space-y-2">
                  {products.map((product) => (
                    <SortableProductItem
                      key={product.id}
                      product={product}
                      currency={currency}
                      isTogglingActive={togglingProductActiveId === product.id}
                      isTogglingSoldOut={
                        togglingProductSoldOutId === product.id
                      }
                      isReordering={isReordering}
                      onToggleActive={onToggleProductActive}
                      onToggleSoldOut={onToggleProductSoldOut}
                      onEdit={onEditProduct}
                      onDelete={onDeleteProduct}
                    />
                  ))}
                </div>
              ) : (
                <div
                  className={cn(
                    "flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-5 text-center transition-colors",
                    isDropHighlighted || isProductDragActive
                      ? "border-primary/50 bg-primary/5"
                      : "border-border/80 bg-background/60",
                  )}
                >
                  <UtensilsCrossed className="mb-2 size-4 text-muted-foreground" />
                  {isProductDragActive ? (
                    <p className="text-xs font-medium text-primary">
                      {tr.menuContent.dropProductHere}
                    </p>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-foreground">
                        {tr.menuContent.emptyCategoryTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {tr.menuContent.emptyCategoryHint}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={isReordering}
                        onClick={() => onAddProduct(category)}
                        className="mt-3 gap-1"
                      >
                        <Plus className="size-3" />
                        <span>{tr.menuContent.addProductToCategory}</span>
                      </Button>
                    </>
                  )}
                </div>
              )}
            </SortableContext>
          </div>
        ) : null}
      </div>
    </section>
  );
}
