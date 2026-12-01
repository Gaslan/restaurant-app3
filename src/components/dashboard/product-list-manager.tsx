"use client";

import { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { generateKeyBetween } from "fractional-indexing";
import {
  ChevronRight,
  GripVertical,
  ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteProductAction,
  reorderProductAction,
  toggleProductActiveAction,
  toggleProductSoldOutAction,
} from "@/actions/product.actions";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  DIETARY_NOTICES,
  PRODUCT_TAGS,
  type CurrencyCode,
  type Product,
} from "@/core/domain";
import { formatPrice } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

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

interface ProductListManagerProps {
  restaurantId: string;
  currency: CurrencyCode;
  menu: {
    id: string;
    name: string;
  };
  category: {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
  };
  initialProducts: Product[];
}

interface SortableProductRowProps {
  product: Product;
  restaurantId: string;
  menuId: string;
  categoryId: string;
  currency: CurrencyCode;
  isTogglingActive: boolean;
  isTogglingSoldOut: boolean;
  isReordering: boolean;
  onToggleActive: (product: Product, nextActive: boolean) => void;
  onToggleSoldOut: (product: Product, nextSoldOut: boolean) => void;
  onDelete: (product: Product) => void;
}

function SortableProductRow({
  product,
  restaurantId,
  menuId,
  categoryId,
  currency,
  isTogglingActive,
  isTogglingSoldOut,
  isReordering,
  onToggleActive,
  onToggleSoldOut,
  onDelete,
}: SortableProductRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id, disabled: isReordering });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const hasVariations = product.variations.length > 0;
  const displayPrice = hasVariations
    ? getLowestVariationPrice(product)
    : product.price;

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
  const hiddenBadgeCount = Math.max(0, badgeLabels.length - visibleBadges.length);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex flex-col gap-3.5 rounded-xl border bg-card p-3.5 transition-colors lg:flex-row lg:items-center lg:justify-between lg:p-4",
        isDragging
          ? "relative z-20 border-primary/60 ring-2 ring-primary/20"
          : "hover:border-border/80",
        !product.isActive ? "bg-muted/30" : null,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={isReordering}
          aria-label={`${product.name} — ${tr.product.dragHandleLabel}`}
          className={cn(
            "mt-1 flex size-8 shrink-0 touch-none items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:mt-0",
            isDragging ? "cursor-grabbing text-primary" : "cursor-grab",
            isReordering ? "pointer-events-none opacity-50" : null,
          )}
        >
          <GripVertical className="size-4" />
        </button>

        <div
          className={cn(
            "relative size-16 shrink-0 overflow-hidden rounded-lg border bg-muted/50",
            !product.isActive || product.isSoldOut ? "opacity-70" : null,
          )}
        >
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.name}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/70">
              <ImageIcon className="size-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={cn(
                "truncate text-base font-semibold tracking-tight",
                product.isActive
                  ? "text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {product.name}
            </h2>
            <Badge variant={product.isActive ? "default" : "secondary"}>
              {product.isActive
                ? tr.product.statusActive
                : tr.product.statusInactive}
            </Badge>
            {product.isSoldOut ? (
              <Badge variant="destructive">{tr.product.soldOut}</Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-foreground tabular-nums">
              {hasVariations
                ? `${formatPrice(displayPrice, currency)}${tr.product.startingFromSuffix}`
                : formatPrice(displayPrice, currency)}
            </span>

            {hasVariations ? (
              <Badge variant="outline" className="gap-1 font-normal tabular-nums">
                <Layers className="size-3" />
                <span>{product.variations.length} varyasyon</span>
              </Badge>
            ) : null}

            {product.optionGroups.length > 0 ? (
              <Badge variant="outline" className="gap-1 font-normal tabular-nums">
                <SlidersHorizontal className="size-3" />
                <span>{product.optionGroups.length} opsiyon grubu</span>
              </Badge>
            ) : null}
          </div>

          {visibleBadges.length > 0 || product.allergenKeys.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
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
                <Badge variant="outline" className="text-[11px] font-normal tabular-nums">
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
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch
              size="sm"
              checked={product.isSoldOut}
              disabled={isTogglingSoldOut || isReordering}
              aria-label={`${product.name} tükendi durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleSoldOut(product, checked)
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

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch
              size="sm"
              checked={product.isActive}
              disabled={isTogglingActive || isReordering}
              aria-label={`${product.name} yayın durumu`}
              onCheckedChange={(checked: boolean) =>
                onToggleActive(product, checked)
              }
            />
            <span>
              {product.isActive
                ? tr.product.statusActive
                : tr.product.statusInactive}
            </span>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/dashboard/${restaurantId}/menus/${menuId}/categories/${categoryId}/${product.id}/edit`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <Pencil className="size-3.5" />
            <span>{tr.common.edit}</span>
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${product.name} ${tr.common.delete}`}
            onClick={() => onDelete(product)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProductListManager({
  restaurantId,
  currency,
  menu,
  category,
  initialProducts,
}: ProductListManagerProps) {
  const dndContextId = useId();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [prevInitialProducts, setPrevInitialProducts] =
    useState<Product[]>(initialProducts);
  if (initialProducts !== prevInitialProducts) {
    setPrevInitialProducts(initialProducts);
    setProducts(initialProducts);
  }

  const [isReordering, setIsReordering] = useState(false);
  const [togglingActiveId, setTogglingActiveId] = useState<string | null>(null);
  const [togglingSoldOutId, setTogglingSoldOutId] = useState<string | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const activeCount = products.filter((item) => item.isActive).length;
  const soldOutCount = products.filter((item) => item.isSoldOut).length;
  const newProductHref = `/dashboard/${restaurantId}/menus/${menu.id}/categories/${category.id}/new`;

  async function handleToggleActive(product: Product, nextActive: boolean) {
    const previousProducts = products;
    setTogglingActiveId(product.id);
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, isActive: nextActive } : item,
      ),
    );

    try {
      const result = await toggleProductActiveAction(
        restaurantId,
        menu.id,
        category.id,
        product.id,
        nextActive,
      );

      if (!result.success) {
        setProducts(previousProducts);
        toast.error(result.error);
        return;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item)),
      );
      toast.success(
        nextActive ? tr.product.activatedSuccess : tr.product.deactivatedSuccess,
      );
    } catch {
      setProducts(previousProducts);
      toast.error(tr.product.toggleError);
    } finally {
      setTogglingActiveId(null);
    }
  }

  async function handleToggleSoldOut(product: Product, nextSoldOut: boolean) {
    const previousProducts = products;
    setTogglingSoldOutId(product.id);
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, isSoldOut: nextSoldOut } : item,
      ),
    );

    try {
      const result = await toggleProductSoldOutAction(
        restaurantId,
        menu.id,
        category.id,
        product.id,
        nextSoldOut,
      );

      if (!result.success) {
        setProducts(previousProducts);
        toast.error(result.error);
        return;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item)),
      );
      toast.success(
        nextSoldOut
          ? tr.product.soldOutMarkedSuccess
          : tr.product.soldOutClearedSuccess,
      );
    } catch {
      setProducts(previousProducts);
      toast.error(tr.product.toggleError);
    } finally {
      setTogglingSoldOutId(null);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || isReordering) {
      return;
    }

    const oldIndex = products.findIndex((item) => item.id === active.id);
    const newIndex = products.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const previousProducts = products;
    const reordered = arrayMove(products, oldIndex, newIndex);
    const movedItem = reordered[newIndex];
    const prevSortOrder = reordered[newIndex - 1]?.sortOrder ?? null;
    const nextSortOrder = reordered[newIndex + 1]?.sortOrder ?? null;

    let optimisticSortOrder: string;
    try {
      optimisticSortOrder = generateKeyBetween(prevSortOrder, nextSortOrder);
    } catch {
      toast.error(tr.product.reorderError);
      return;
    }

    const optimisticProducts = reordered.map((item, idx) =>
      idx === newIndex ? { ...item, sortOrder: optimisticSortOrder } : item,
    );

    setProducts(optimisticProducts);
    setIsReordering(true);

    try {
      const result = await reorderProductAction(
        restaurantId,
        menu.id,
        category.id,
        {
          itemId: movedItem.id,
          prevSortOrder,
          nextSortOrder,
        },
      );

      if (!result.success) {
        setProducts(previousProducts);
        toast.error(result.error);
        return;
      }

      setProducts((prev) =>
        prev.map((item) =>
          item.id === result.data.id
            ? { ...item, sortOrder: result.data.sortOrder }
            : item,
        ),
      );
      toast.success(tr.product.reorderedSuccess);
    } catch {
      setProducts(previousProducts);
      toast.error(tr.product.reorderError);
    } finally {
      setIsReordering(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    const targetId = deleteTarget.id;

    try {
      const result = await deleteProductAction(
        restaurantId,
        menu.id,
        category.id,
        targetId,
      );
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setProducts((prev) => prev.filter((item) => item.id !== targetId));
      setDeleteTarget(null);
      toast.success(tr.product.deletedSuccess);
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <nav
          aria-label="İçerik Haritası"
          className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link
            href={`/dashboard/${restaurantId}/menus`}
            className="font-medium transition-colors hover:text-foreground"
          >
            {tr.menu.title}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <Link
            href={`/dashboard/${restaurantId}/menus/${menu.id}`}
            className="max-w-[180px] truncate font-medium transition-colors hover:text-foreground"
          >
            {menu.name}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <span className="truncate font-semibold text-foreground">
            {category.name}
          </span>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {category.name}
              </h1>
              <Badge variant={category.isActive ? "default" : "secondary"}>
                {category.isActive
                  ? tr.category.statusActive
                  : tr.category.statusInactive}
              </Badge>
              {products.length > 0 ? (
                <Badge variant="outline" className="tabular-nums">
                  {activeCount} / {products.length} Ürün
                </Badge>
              ) : null}
              {soldOutCount > 0 ? (
                <Badge variant="destructive" className="tabular-nums">{soldOutCount} Tükendi</Badge>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {category.description || tr.product.subtitle}
            </p>
          </div>

          <Link
            href={newProductHref}
            className={cn(buttonVariants({ size: "default" }), "shrink-0 gap-1.5")}
          >
            <Plus className="size-4" />
            <span>{tr.product.createButton}</span>
          </Link>
        </div>
      </div>

      {products.length === 0 ? (
        <Card className="border border-dashed border-border ring-0 shadow-none">
          <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UtensilsCrossed className="size-5" />
            </span>
            <h2 className="text-base font-semibold text-foreground">
              {tr.product.emptyTitle}
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              {tr.product.emptyDescription}
            </p>
            <Link
              href={newProductHref}
              className={cn(
                buttonVariants({ size: "default" }),
                "mt-5 gap-1.5",
              )}
            >
              <Plus className="size-4" />
              <span>{tr.product.createButton}</span>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {products.length > 1 ? (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <GripVertical className="size-3.5" />
                <span>{tr.product.reorderHint}</span>
              </span>
              {isReordering ? (
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{tr.common.saving}</span>
                </span>
              ) : null}
            </div>
          ) : null}

          <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={products.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2.5">
                {products.map((product) => (
                  <SortableProductRow
                    key={product.id}
                    product={product}
                    restaurantId={restaurantId}
                    menuId={menu.id}
                    categoryId={category.id}
                    currency={currency}
                    isTogglingActive={togglingActiveId === product.id}
                    isTogglingSoldOut={togglingSoldOutId === product.id}
                    isReordering={isReordering}
                    onToggleActive={handleToggleActive}
                    onToggleSoldOut={handleToggleSoldOut}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open: boolean) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tr.product.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                &ldquo;{deleteTarget?.name}&rdquo;
              </span>{" "}
              {tr.product.deleteDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {tr.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="gap-1.5"
            >
              {isDeleting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              <span>
                {isDeleting ? tr.common.deleting : tr.product.deleteConfirm}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
