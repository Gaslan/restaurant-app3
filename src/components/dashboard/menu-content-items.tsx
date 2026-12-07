"use client";

import { useState } from "react";
import Image from "next/image";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  ImageIcon,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { PriceNumberInput } from "@/components/dashboard/price-number-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  roundToTwoDecimals,
  type Category,
  type CurrencyCode,
  type Product,
} from "@/core/domain";
import { formatPrice, getCurrencySymbol } from "@/lib/formatters/currency";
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

const PRODUCT_TABLE_GRID =
  "lg:grid lg:grid-cols-[minmax(0,1fr)_216px_228px_84px] lg:items-center lg:gap-3";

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

interface InlinePriceEditorProps {
  productName: string;
  currency: CurrencyCode;
  currentPrice: number;
  draftPrice: number;
  isDirty: boolean;
  isSaving: boolean;
  variant?: "desktop" | "mobile";
  onDraftChange: (nextPrice: number) => void;
  onSave: () => void;
  onCancel: () => void;
}

function InlinePriceEditor({
  productName,
  currency,
  currentPrice,
  draftPrice,
  isDirty,
  isSaving,
  variant = "desktop",
  onDraftChange,
  onSave,
  onCancel,
}: InlinePriceEditorProps) {
  const isMobileVariant = variant === "mobile";

  const checkButtonClassName = cn(
    "shrink-0 shadow-none transition-colors",
    isDirty || isSaving
      ? "border-emerald-600/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
      : "border-border bg-muted/40 text-muted-foreground",
  );

  const controls = (
    <div
      className={cn(
        "flex w-full items-center",
        isMobileVariant ? "gap-1.5" : "gap-1",
      )}
    >
      <div className="min-w-0 flex-1">
        <PriceNumberInput
          size={isMobileVariant ? "lg" : "md"}
          autoFocus
          value={draftPrice}
          currencySymbol={getCurrencySymbol(currency)}
          onChange={onDraftChange}
          disabled={isSaving}
          isModified={isDirty}
          ariaLabel={`${productName} fiyatı`}
          onEnter={onSave}
          onEscape={onCancel}
        />
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={!isDirty || isSaving}
        aria-label={`${productName} fiyatını kaydet`}
        onClick={onSave}
        className={checkButtonClassName}
      >
        {isSaving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Check className="size-4" />
        )}
      </Button>

      <Button
        type="button"
        variant={isMobileVariant ? "outline" : "ghost"}
        size="icon-sm"
        disabled={isSaving}
        aria-label={`${productName} fiyat düzenlemesini iptal et`}
        onClick={onCancel}
        className={cn(
          "shrink-0 text-muted-foreground shadow-none hover:bg-muted hover:text-foreground",
          isMobileVariant && "border-border bg-background",
        )}
      >
        <X className="size-4" />
      </Button>
    </div>
  );

  if (!isMobileVariant) {
    return controls;
  }

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-2.5">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-medium">{tr.product.quickPriceEditHint}</span>
        <span className="tabular-nums">
          {formatPrice(currentPrice, currency)}
        </span>
      </div>
      {controls}
    </div>
  );
}

interface ProductRowContentProps {
  product: Product;
  currency: CurrencyCode;
  isTogglingActive?: boolean;
  isTogglingSoldOut?: boolean;
  isUpdatingPrice?: boolean;
  isReordering?: boolean;
  isDragDisabled?: boolean;
  isDragging?: boolean;
  isOverlay?: boolean;
  dragHandleProps?: Record<string, unknown>;
  onToggleActive?: (product: Product, nextActive: boolean) => void;
  onToggleSoldOut?: (product: Product, nextSoldOut: boolean) => void;
  onUpdatePrice?: (product: Product, nextPrice: number) => Promise<boolean>;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
}

function ProductRowContent({
  product,
  currency,
  isTogglingActive = false,
  isTogglingSoldOut = false,
  isUpdatingPrice = false,
  isReordering = false,
  isDragDisabled = false,
  isDragging = false,
  isOverlay = false,
  dragHandleProps,
  onToggleActive,
  onToggleSoldOut,
  onUpdatePrice,
  onEdit,
  onDelete,
}: ProductRowContentProps) {
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [draftPrice, setDraftPrice] = useState(product.price);

  const hasVariations = product.variations.length > 0;
  const displayPrice = hasVariations
    ? getLowestVariationPrice(product)
    : product.price;
  const formattedPrice = formatPrice(displayPrice, currency);
  const trimmedDescription = product.description.trim();
  const isDirty =
    roundToTwoDecimals(draftPrice) !== roundToTwoDecimals(product.price);
  const effectiveDragDisabled = isDragDisabled || isEditingPrice;

  function handleOpenPriceEdit() {
    if (isOverlay || isReordering || isUpdatingPrice) return;
    if (hasVariations) {
      onEdit?.(product);
      return;
    }
    setDraftPrice(product.price);
    setIsEditingPrice(true);
  }

  function handleCancelPriceEdit() {
    if (isUpdatingPrice) return;
    setDraftPrice(product.price);
    setIsEditingPrice(false);
  }

  async function handleSavePriceEdit() {
    if (isUpdatingPrice) return;
    const normalizedPrice = roundToTwoDecimals(draftPrice);
    if (normalizedPrice === roundToTwoDecimals(product.price)) {
      setIsEditingPrice(false);
      return;
    }
    if (!onUpdatePrice) {
      setIsEditingPrice(false);
      return;
    }
    const saved = await onUpdatePrice(product, normalizedPrice);
    if (saved) {
      setIsEditingPrice(false);
    }
  }

  return (
    <div
      className={cn(
        "group/row flex flex-col gap-2.5 px-4 py-2.5 transition-colors",
        PRODUCT_TABLE_GRID,
        isOverlay
          ? "rounded-lg border border-primary/50 bg-card shadow-lg ring-2 ring-primary/20"
          : isDragging
            ? "bg-muted/40 opacity-35"
            : "hover:bg-muted/40",
        !product.isActive && !isDragging && !isOverlay ? "opacity-75" : null,
      )}
    >
      {/* Column 1: Drag handle + Thumbnail + Product Title & Description (+ mobile price) */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          {...(effectiveDragDisabled ? {} : dragHandleProps)}
          disabled={effectiveDragDisabled}
          aria-label={`${product.name} — ${tr.product.dragHandleLabel}`}
          className={cn(
            "flex h-(--control-height) w-7 shrink-0 touch-none items-center justify-center rounded text-muted-foreground/30 transition-colors hover:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            isOverlay
              ? "cursor-grabbing text-primary"
              : effectiveDragDisabled
                ? "pointer-events-none opacity-20"
                : "cursor-grab",
          )}
        >
          <GripVertical className="size-3.5" />
        </button>

        <div
          className={cn(
            "relative size-11 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted/40",
            !product.isActive || product.isSoldOut ? "opacity-70" : null,
          )}
        >
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.name}
              fill
              sizes="44px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/60">
              <ImageIcon className="size-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <button
            type="button"
            disabled={isOverlay}
            onClick={() => onEdit?.(product)}
            className={cn(
              "block max-w-full truncate text-left text-sm font-medium transition-colors hover:text-primary focus-visible:underline focus-visible:outline-none",
              product.isActive
                ? "text-foreground"
                : "text-muted-foreground line-through",
            )}
          >
            {product.name}
          </button>
          {trimmedDescription.length > 0 ? (
            <p className="truncate text-xs text-muted-foreground">
              {trimmedDescription}
            </p>
          ) : null}
        </div>

        {!isEditingPrice ? (
          <button
            type="button"
            disabled={isOverlay || isReordering}
            onClick={handleOpenPriceEdit}
            title={
              hasVariations
                ? tr.product.variationPriceEditHint
                : tr.product.quickPriceEditHint
            }
            aria-label={`${product.name} — ${
              hasVariations
                ? tr.product.variationPriceEditHint
                : tr.product.quickPriceEditHint
            }`}
            className="group/price inline-flex h-(--control-height) shrink-0 cursor-pointer items-center gap-1 rounded-md border border-dashed border-border/90 bg-muted/20 px-2.5 text-sm font-medium text-foreground tabular-nums transition-colors hover:border-foreground/40 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 lg:hidden"
          >
            <span>{formattedPrice}</span>
            <Pencil className="size-3 text-muted-foreground transition-colors group-hover/price:text-foreground" />
          </button>
        ) : null}
      </div>

      {/* Mobile Inline Price Editor */}
      {isEditingPrice && !hasVariations ? (
        <div className="lg:hidden">
          <InlinePriceEditor
            variant="mobile"
            productName={product.name}
            currency={currency}
            currentPrice={product.price}
            draftPrice={draftPrice}
            isDirty={isDirty}
            isSaving={isUpdatingPrice}
            onDraftChange={setDraftPrice}
            onSave={() => void handleSavePriceEdit()}
            onCancel={handleCancelPriceEdit}
          />
        </div>
      ) : null}

      {/* Column 2: Price (Desktop) */}
      <div className="hidden min-w-0 items-center gap-1.5 lg:flex">
        {isEditingPrice && !hasVariations ? (
          <InlinePriceEditor
            variant="desktop"
            productName={product.name}
            currency={currency}
            currentPrice={product.price}
            draftPrice={draftPrice}
            isDirty={isDirty}
            isSaving={isUpdatingPrice}
            onDraftChange={setDraftPrice}
            onSave={() => void handleSavePriceEdit()}
            onCancel={handleCancelPriceEdit}
          />
        ) : (
          <>
            <button
              type="button"
              disabled={isOverlay || isReordering}
              onClick={handleOpenPriceEdit}
              title={
                hasVariations
                  ? tr.product.variationPriceEditHint
                  : tr.product.quickPriceEditHint
              }
              aria-label={`${product.name} — ${
                hasVariations
                  ? tr.product.variationPriceEditHint
                  : tr.product.quickPriceEditHint
              }`}
              className="group/price inline-flex h-(--control-height) min-w-0 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-border/90 bg-muted/20 px-2.5 text-sm font-medium text-foreground tabular-nums transition-colors hover:border-foreground/40 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="truncate">{formattedPrice}</span>
              <Pencil className="size-3 shrink-0 text-muted-foreground transition-colors group-hover/price:text-foreground" />
            </button>
            {hasVariations ? (
              <span className="shrink-0 text-[11px] text-muted-foreground">
                başlayan
              </span>
            ) : null}
          </>
        )}
      </div>

      {/* Mobile Line 2 Wrapper for Status + Actions */}
      <div className="flex items-center justify-between gap-2 pl-8 lg:contents">
        {/* Column 4: Status Switches */}
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
            <Switch
              checked={product.isActive}
              disabled={isOverlay || isTogglingActive || isReordering}
              aria-label={`${product.name} yayın durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleActive?.(product, checked)
              }
            />
            <span className={product.isActive ? "text-foreground" : undefined}>
              {product.isActive
                ? tr.product.statusActive
                : tr.product.statusInactive}
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
            <Switch
              checked={product.isSoldOut}
              disabled={isOverlay || isTogglingSoldOut || isReordering}
              aria-label={`${product.name} tükendi durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleSoldOut?.(product, checked)
              }
            />
            <span
              className={
                product.isSoldOut ? "font-medium text-destructive" : undefined
              }
            >
              {tr.product.soldOut}
            </span>
          </label>
        </div>

        {/* Column 5: Actions */}
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isOverlay}
            aria-label={`${product.name} ${tr.common.edit}`}
            onClick={() => onEdit?.(product)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-4" />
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
  isUpdatingPrice: boolean;
  isReordering: boolean;
  isDragDisabled: boolean;
  onToggleActive: (product: Product, nextActive: boolean) => void;
  onToggleSoldOut: (product: Product, nextSoldOut: boolean) => void;
  onUpdatePrice: (product: Product, nextPrice: number) => Promise<boolean>;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function SortableProductItem({
  product,
  currency,
  isTogglingActive,
  isTogglingSoldOut,
  isUpdatingPrice,
  isReordering,
  isDragDisabled,
  onToggleActive,
  onToggleSoldOut,
  onUpdatePrice,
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
    disabled: isDragDisabled,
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
        isUpdatingPrice={isUpdatingPrice}
        isReordering={isReordering}
        isDragDisabled={isDragDisabled}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggleActive={onToggleActive}
        onToggleSoldOut={onToggleSoldOut}
        onUpdatePrice={onUpdatePrice}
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
    <div className="rounded-xl border border-primary/50 bg-card p-4 shadow-lg ring-2 ring-primary/20">
      <div className="flex items-center gap-2.5">
        <span className="flex size-6 shrink-0 items-center justify-center rounded text-primary">
          <GripVertical className="size-4" />
        </span>

        <div
          className={cn(
            "relative size-8 shrink-0 overflow-hidden rounded-md border border-border/70 bg-muted/40",
            !category.isActive ? "opacity-70" : null,
          )}
        >
          {category.image ? (
            <Image
              src={category.image.url}
              alt={category.name}
              fill
              sizes="32px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/60">
              <ImageIcon className="size-4" />
            </div>
          )}
        </div>

        <span
          className={cn(
            "min-w-0 truncate text-base font-medium",
            category.isActive
              ? "text-foreground"
              : "text-muted-foreground line-through",
          )}
        >
          {category.name}
        </span>

        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md border border-border/80 bg-background px-1.5 text-xs font-medium text-muted-foreground tabular-nums">
          {products.length}
        </span>

        <span className="ml-auto text-xs font-medium text-primary tabular-nums">
          {products.length} {tr.menuContent.movingWithProductsSuffix}
        </span>
      </div>

      {previewProducts.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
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
  isDragDisabled: boolean;
  isTogglingCategory: boolean;
  togglingProductActiveId: string | null;
  togglingProductSoldOutId: string | null;
  updatingProductPriceId: string | null;
  isProductDragActive: boolean;
  isDropHighlighted: boolean;
  onToggleCollapse: (categoryId: string) => void;
  onToggleCategoryActive: (category: Category, nextActive: boolean) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  onAddProduct: (category: Category) => void;
  onToggleProductActive: (product: Product, nextActive: boolean) => void;
  onToggleProductSoldOut: (product: Product, nextSoldOut: boolean) => void;
  onUpdateProductPrice: (product: Product, nextPrice: number) => Promise<boolean>;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
}

export function SortableCategorySection({
  category,
  products,
  currency,
  isCollapsed,
  isReordering,
  isDragDisabled,
  isTogglingCategory,
  togglingProductActiveId,
  togglingProductSoldOutId,
  updatingProductPriceId,
  isProductDragActive,
  isDropHighlighted,
  onToggleCollapse,
  onToggleCategoryActive,
  onEditCategory,
  onDeleteCategory,
  onAddProduct,
  onToggleProductActive,
  onToggleProductSoldOut,
  onUpdateProductPrice,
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
    disabled: isDragDisabled,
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
        "overflow-hidden rounded-xl border bg-card transition-colors",
        isDragging
          ? "border-dashed border-primary/60 opacity-40"
          : "border-border/80",
        isDropHighlighted && !isDragging
          ? "ring-2 ring-primary/40"
          : null,
      )}
    >
      <div ref={setDropzoneNodeRef}>
        {/* Category Group Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              {...(isDragDisabled ? {} : attributes)}
              {...(isDragDisabled ? {} : listeners)}
              disabled={isDragDisabled}
              aria-label={`${category.name} — ${tr.category.dragHandleLabel}`}
              className={cn(
                "flex h-(--control-height) w-7 shrink-0 touch-none items-center justify-center rounded text-muted-foreground/30 transition-colors hover:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                isDragging ? "cursor-grabbing text-primary" : "cursor-grab",
                isDragDisabled ? "pointer-events-none opacity-20" : null,
              )}
            >
              <GripVertical className="size-3.5" />
            </button>

            <div
              className={cn(
                "relative size-8 shrink-0 overflow-hidden rounded-md border border-border/70 bg-muted/40",
                !category.isActive ? "opacity-70" : null,
              )}
            >
              {category.image ? (
                <Image
                  src={category.image.url}
                  alt={category.name}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground/60">
                  <ImageIcon className="size-4" />
                </div>
              )}
            </div>

            <h2
              className={cn(
                "min-w-0 truncate text-base font-medium",
                category.isActive
                  ? "text-foreground"
                  : "text-muted-foreground line-through",
              )}
            >
              {category.name}
            </h2>

            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md border border-border/80 bg-background px-1.5 text-xs font-medium text-muted-foreground tabular-nums">
              {products.length}
            </span>

            {!category.isActive ? (
              <span className="text-xs text-muted-foreground">
                {tr.category.statusInactive}
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger
                type="button"
                aria-label={`${category.name} — ${tr.menuContent.categoryActionsLabel}`}
                className="flex size-(--control-height) shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-popup-open:bg-muted/70 data-popup-open:text-foreground"
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  disabled={isReordering}
                  onClick={() => onAddProduct(category)}
                >
                  <Plus />
                  <span>{tr.menuContent.addProductToCategory}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEditCategory(category)}>
                  <Pencil />
                  <span>{tr.menuContent.categoryEditAction}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isTogglingCategory || isReordering}
                  onClick={() =>
                    onToggleCategoryActive(category, !category.isActive)
                  }
                >
                  {category.isActive ? <EyeOff /> : <Eye />}
                  <span>
                    {category.isActive
                      ? tr.menuContent.categoryDeactivateAction
                      : tr.menuContent.categoryActivateAction}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onDeleteCategory(category)}
                >
                  <Trash2 />
                  <span>{tr.menuContent.categoryDeleteAction}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => onToggleCollapse(category.id)}
              aria-expanded={!isCollapsed}
              aria-label={
                isCollapsed
                  ? `${category.name} — ${tr.menuContent.expandCategory}`
                  : `${category.name} — ${tr.menuContent.collapseCategory}`
              }
              className="flex size-(--control-height) shrink-0 items-center justify-center rounded-md bg-muted/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {isCollapsed ? (
                <ChevronRight className="size-4" />
              ) : (
                <ChevronDown className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Category Products Table Body */}
        {!isCollapsed ? (
          <SortableContext
            items={products.map((product) => toProductDragId(product.id))}
            strategy={verticalListSortingStrategy}
          >
            {products.length > 0 ? (
              <div className="divide-y divide-border/50 border-t border-border/60">
                {products.map((product) => (
                  <SortableProductItem
                    key={product.id}
                    product={product}
                    currency={currency}
                    isTogglingActive={togglingProductActiveId === product.id}
                    isTogglingSoldOut={
                      togglingProductSoldOutId === product.id
                    }
                    isUpdatingPrice={updatingProductPriceId === product.id}
                    isReordering={isReordering}
                    isDragDisabled={isDragDisabled}
                    onToggleActive={onToggleProductActive}
                    onToggleSoldOut={onToggleProductSoldOut}
                    onUpdatePrice={onUpdateProductPrice}
                    onEdit={onEditProduct}
                    onDelete={onDeleteProduct}
                  />
                ))}
              </div>
            ) : (
              <div className="border-t border-border/60 p-3.5">
                <div
                  className={cn(
                    "flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
                    isDropHighlighted || isProductDragActive
                      ? "border-primary/50 bg-primary/[0.04]"
                      : "border-border/80 bg-muted/20",
                  )}
                >
                  <span
                    className={cn(
                      "mb-2.5 flex size-9 items-center justify-center rounded-full",
                      isDropHighlighted || isProductDragActive
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <UtensilsCrossed className="size-4" />
                  </span>
                  {isProductDragActive ? (
                    <p className="text-xs font-medium text-primary">
                      {tr.menuContent.dropProductHere}
                    </p>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-foreground">
                        {tr.menuContent.emptyCategoryTitle}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isReordering}
                        onClick={() => onAddProduct(category)}
                        className="mt-3.5 gap-1.5 bg-background"
                      >
                        <Plus className="size-3.5" />
                        <span>{tr.menuContent.addProductToCategory}</span>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </SortableContext>
        ) : null}
      </div>
    </section>
  );
}
