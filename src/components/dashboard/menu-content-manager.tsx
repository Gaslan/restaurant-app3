"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  AutoScrollActivator,
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { generateKeyBetween } from "fractional-indexing";
import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderOpen,
  Loader2,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  deleteCategoryAction,
  reorderCategoryAction,
  toggleCategoryActiveAction,
  updateCategoryAction,
} from "@/actions/category.actions";
import {
  deleteProductAction,
  moveProductAction,
  toggleProductActiveAction,
  toggleProductSoldOutAction,
} from "@/actions/product.actions";
import { ImageUploadField } from "@/components/dashboard/image-upload-field";
import {
  CategoryDragOverlayCard,
  ProductDragOverlayCard,
  SortableCategorySection,
  toCategoryDragId,
  type DragItemData,
} from "@/components/dashboard/menu-content-items";
import { ProductFormDialog } from "@/components/dashboard/product-form-dialog";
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
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type {
  Category,
  CurrencyCode,
  ImageAsset,
  Product,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";

interface MenuContentManagerProps {
  restaurantId: string;
  currency: CurrencyCode;
  menu: {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
  };
  initialCategories: Category[];
  initialProducts: Product[];
}

type ActiveDragState =
  | { type: "category"; categoryId: string }
  | { type: "product"; productId: string }
  | null;

interface DragSnapshot {
  categories: Category[];
  productsByCategory: Record<string, Product[]>;
  sourceCategoryId: string | null;
  sourceIndex: number;
}

const MENU_CONTENT_AUTO_SCROLL = {
  activator: AutoScrollActivator.DraggableRect,
};

function compareSortOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function buildProductsByCategory(
  categories: Category[],
  products: Product[],
): Record<string, Product[]> {
  const map: Record<string, Product[]> = {};
  for (const category of categories) {
    map[category.id] = [];
  }
  for (const product of products) {
    if (!map[product.categoryId]) {
      map[product.categoryId] = [];
    }
    map[product.categoryId].push(product);
  }
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => compareSortOrder(a.sortOrder, b.sortOrder));
  }
  return map;
}

function cloneProductsMap(
  map: Record<string, Product[]>,
): Record<string, Product[]> {
  const cloned: Record<string, Product[]> = {};
  for (const key of Object.keys(map)) {
    cloned[key] = [...map[key]];
  }
  return cloned;
}

function findProductLocation(
  map: Record<string, Product[]>,
  productId: string,
): { categoryId: string; index: number } | null {
  for (const categoryId of Object.keys(map)) {
    const index = map[categoryId].findIndex((item) => item.id === productId);
    if (index !== -1) {
      return { categoryId, index };
    }
  }
  return null;
}

export function MenuContentManager({
  restaurantId,
  currency,
  menu,
  initialCategories,
  initialProducts,
}: MenuContentManagerProps) {
  const dndContextId = useId();
  const categoryNameInputId = useId();
  const categoryDescInputId = useId();

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [productsByCategory, setProductsByCategory] = useState<
    Record<string, Product[]>
  >(() => buildProductsByCategory(initialCategories, initialProducts));

  const [prevInitialCategories, setPrevInitialCategories] =
    useState<Category[]>(initialCategories);
  const [prevInitialProducts, setPrevInitialProducts] =
    useState<Product[]>(initialProducts);

  if (
    initialCategories !== prevInitialCategories ||
    initialProducts !== prevInitialProducts
  ) {
    setPrevInitialCategories(initialCategories);
    setPrevInitialProducts(initialProducts);
    setCategories(initialCategories);
    setProductsByCategory(
      buildProductsByCategory(initialCategories, initialProducts),
    );
  }

  const productsByCategoryRef = useRef<Record<string, Product[]>>(
    productsByCategory,
  );
  useEffect(() => {
    productsByCategoryRef.current = productsByCategory;
  }, [productsByCategory]);

  const dragSnapshotRef = useRef<DragSnapshot | null>(null);

  const [activeDrag, setActiveDrag] = useState<ActiveDragState>(null);
  const [overCategoryId, setOverCategoryId] = useState<string | null>(null);
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<
    Record<string, boolean>
  >({});

  const [isReordering, setIsReordering] = useState(false);
  const [togglingCategoryId, setTogglingCategoryId] = useState<string | null>(
    null,
  );
  const [togglingProductActiveId, setTogglingProductActiveId] = useState<
    string | null
  >(null);
  const [togglingProductSoldOutId, setTogglingProductSoldOutId] = useState<
    string | null
  >(null);

  // Category create/edit dialog state
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [categoryImage, setCategoryImage] = useState<ImageAsset | null>(null);
  const [categoryIsActive, setCategoryIsActive] = useState(true);
  const [categoryFieldErrors, setCategoryFieldErrors] = useState<
    Record<string, string[]>
  >({});
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Category delete dialog state
  const [deleteCategoryTarget, setDeleteCategoryTarget] =
    useState<Category | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // Product create/edit dialog state
  const [productDialogState, setProductDialogState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    categoryId: string;
    product: Product | null;
  }>({
    open: false,
    mode: "create",
    categoryId: "",
    product: null,
  });

  // Product delete dialog state
  const [deleteProductTarget, setDeleteProductTarget] =
    useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);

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

  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const activeData = args.active.data.current as DragItemData | undefined;

    if (activeData?.type === "category") {
      const categoryContainers = args.droppableContainers.filter(
        (container) =>
          (container.data.current as DragItemData | undefined)?.type ===
          "category",
      );
      return closestCenter({
        ...args,
        droppableContainers: categoryContainers,
      });
    }

    if (activeData?.type === "product") {
      const productAndDropzoneContainers = args.droppableContainers.filter(
        (container) => {
          const type = (container.data.current as DragItemData | undefined)
            ?.type;
          return type === "product" || type === "category-dropzone";
        },
      );

      const pointerHits = pointerWithin({
        ...args,
        droppableContainers: productAndDropzoneContainers,
      });

      if (pointerHits.length > 0) {
        const containerById = new Map(
          productAndDropzoneContainers.map((container) => [
            container.id,
            container,
          ]),
        );

        const productHitContainers = pointerHits
          .map((hit) => containerById.get(hit.id))
          .filter((container): container is NonNullable<typeof container> => {
            if (!container) return false;
            return (
              (container.data.current as DragItemData | undefined)?.type ===
              "product"
            );
          });

        if (productHitContainers.length > 0) {
          return closestCenter({
            ...args,
            droppableContainers: productHitContainers,
          });
        }

        const dropzoneHits = pointerHits.filter((hit) => {
          const container = containerById.get(hit.id);
          return (
            (container?.data.current as DragItemData | undefined)?.type ===
            "category-dropzone"
          );
        });

        if (dropzoneHits.length > 0) {
          return [dropzoneHits[0]];
        }
      }

      return closestCenter({
        ...args,
        droppableContainers: productAndDropzoneContainers,
      });
    }

    return closestCenter(args);
  }, []);

  const activeCategoriesCount = categories.filter(
    (item) => item.isActive,
  ).length;
  const totalProductsCount = categories.reduce(
    (sum, category) => sum + (productsByCategory[category.id]?.length ?? 0),
    0,
  );
  const areAllCollapsed =
    categories.length > 0 &&
    categories.every((category) => Boolean(collapsedCategoryIds[category.id]));

  function toggleCategoryCollapse(categoryId: string) {
    setCollapsedCategoryIds((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  }

  function handleToggleCollapseAll() {
    if (areAllCollapsed) {
      setCollapsedCategoryIds({});
      return;
    }
    const nextCollapsed: Record<string, boolean> = {};
    for (const category of categories) {
      nextCollapsed[category.id] = true;
    }
    setCollapsedCategoryIds(nextCollapsed);
  }

  // Category CRUD handlers
  function openCreateCategoryDialog() {
    setEditingCategory(null);
    setCategoryName("");
    setCategoryDescription("");
    setCategoryImage(null);
    setCategoryIsActive(true);
    setCategoryFieldErrors({});
    setCategoryFormOpen(true);
  }

  function openEditCategoryDialog(category: Category) {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description);
    setCategoryImage(category.image);
    setCategoryIsActive(category.isActive);
    setCategoryFieldErrors({});
    setCategoryFormOpen(true);
  }

  function handleCategoryFormOpenChange(open: boolean) {
    if (isSavingCategory) return;
    setCategoryFormOpen(open);
    if (!open) {
      setCategoryFieldErrors({});
      setEditingCategory(null);
    }
  }

  async function handleSaveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSavingCategory) return;

    setIsSavingCategory(true);
    setCategoryFieldErrors({});

    try {
      if (editingCategory) {
        const result = await updateCategoryAction(
          restaurantId,
          menu.id,
          editingCategory.id,
          {
            name: categoryName,
            description: categoryDescription,
            image: categoryImage,
            isActive: categoryIsActive,
          },
        );

        if (!result.success) {
          if (result.fieldErrors) {
            setCategoryFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setCategories((prev) =>
          prev.map((item) =>
            item.id === result.data.id ? result.data : item,
          ),
        );
        setCategoryFormOpen(false);
        setEditingCategory(null);
        toast.success(tr.category.updatedSuccess);
      } else {
        const result = await createCategoryAction(restaurantId, menu.id, {
          name: categoryName,
          description: categoryDescription,
          image: categoryImage,
          isActive: categoryIsActive,
        });

        if (!result.success) {
          if (result.fieldErrors) {
            setCategoryFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setCategories((prev) => [...prev, result.data]);
        setProductsByCategory((prev) => ({
          ...prev,
          [result.data.id]: prev[result.data.id] ?? [],
        }));
        setCategoryFormOpen(false);
        toast.success(tr.category.createdSuccess);
      }
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function handleToggleCategoryActive(
    category: Category,
    nextActive: boolean,
  ) {
    const previousCategories = categories;
    setTogglingCategoryId(category.id);
    setCategories((prev) =>
      prev.map((item) =>
        item.id === category.id ? { ...item, isActive: nextActive } : item,
      ),
    );

    try {
      const result = await toggleCategoryActiveAction(
        restaurantId,
        menu.id,
        category.id,
        nextActive,
      );

      if (!result.success) {
        setCategories(previousCategories);
        toast.error(result.error);
        return;
      }

      setCategories((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item)),
      );
      toast.success(
        nextActive
          ? tr.category.activatedSuccess
          : tr.category.deactivatedSuccess,
      );
    } catch {
      setCategories(previousCategories);
      toast.error(tr.category.toggleError);
    } finally {
      setTogglingCategoryId(null);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deleteCategoryTarget || isDeletingCategory) return;

    setIsDeletingCategory(true);
    const targetId = deleteCategoryTarget.id;

    try {
      const result = await deleteCategoryAction(
        restaurantId,
        menu.id,
        targetId,
      );
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setCategories((prev) => prev.filter((item) => item.id !== targetId));
      setProductsByCategory((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      setCollapsedCategoryIds((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      setDeleteCategoryTarget(null);
      toast.success(tr.category.deletedSuccess);
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsDeletingCategory(false);
    }
  }

  // Product CRUD & Toggle handlers
  function openCreateProductDialog(category: Category) {
    setProductDialogState({
      open: true,
      mode: "create",
      categoryId: category.id,
      product: null,
    });
  }

  function openEditProductDialog(product: Product) {
    setProductDialogState({
      open: true,
      mode: "edit",
      categoryId: product.categoryId,
      product,
    });
  }

  function handleProductSaved(savedProduct: Product, previousCategoryId?: string) {
    setProductsByCategory((prev) => {
      const next = cloneProductsMap(prev);
      if (previousCategoryId && previousCategoryId !== savedProduct.categoryId) {
        next[previousCategoryId] = (next[previousCategoryId] ?? []).filter(
          (item) => item.id !== savedProduct.id,
        );
      }

      const targetList = next[savedProduct.categoryId] ?? [];
      const existingIndex = targetList.findIndex(
        (item) => item.id === savedProduct.id,
      );

      if (existingIndex !== -1) {
        targetList[existingIndex] = savedProduct;
      } else {
        targetList.push(savedProduct);
      }

      targetList.sort((a, b) => compareSortOrder(a.sortOrder, b.sortOrder));
      next[savedProduct.categoryId] = targetList;
      return next;
    });

    setCollapsedCategoryIds((prev) => {
      if (!prev[savedProduct.categoryId]) return prev;
      const next = { ...prev };
      delete next[savedProduct.categoryId];
      return next;
    });
  }

  async function handleToggleProductActive(
    product: Product,
    nextActive: boolean,
  ) {
    const previousMap = productsByCategory;
    setTogglingProductActiveId(product.id);
    setProductsByCategory((prev) => ({
      ...prev,
      [product.categoryId]: (prev[product.categoryId] ?? []).map((item) =>
        item.id === product.id ? { ...item, isActive: nextActive } : item,
      ),
    }));

    try {
      const result = await toggleProductActiveAction(
        restaurantId,
        menu.id,
        product.categoryId,
        product.id,
        nextActive,
      );

      if (!result.success) {
        setProductsByCategory(previousMap);
        toast.error(result.error);
        return;
      }

      setProductsByCategory((prev) => ({
        ...prev,
        [result.data.categoryId]: (prev[result.data.categoryId] ?? []).map(
          (item) => (item.id === result.data.id ? result.data : item),
        ),
      }));
      toast.success(
        nextActive ? tr.product.activatedSuccess : tr.product.deactivatedSuccess,
      );
    } catch {
      setProductsByCategory(previousMap);
      toast.error(tr.product.toggleError);
    } finally {
      setTogglingProductActiveId(null);
    }
  }

  async function handleToggleProductSoldOut(
    product: Product,
    nextSoldOut: boolean,
  ) {
    const previousMap = productsByCategory;
    setTogglingProductSoldOutId(product.id);
    setProductsByCategory((prev) => ({
      ...prev,
      [product.categoryId]: (prev[product.categoryId] ?? []).map((item) =>
        item.id === product.id ? { ...item, isSoldOut: nextSoldOut } : item,
      ),
    }));

    try {
      const result = await toggleProductSoldOutAction(
        restaurantId,
        menu.id,
        product.categoryId,
        product.id,
        nextSoldOut,
      );

      if (!result.success) {
        setProductsByCategory(previousMap);
        toast.error(result.error);
        return;
      }

      setProductsByCategory((prev) => ({
        ...prev,
        [result.data.categoryId]: (prev[result.data.categoryId] ?? []).map(
          (item) => (item.id === result.data.id ? result.data : item),
        ),
      }));
      toast.success(
        nextSoldOut
          ? tr.product.soldOutMarkedSuccess
          : tr.product.soldOutClearedSuccess,
      );
    } catch {
      setProductsByCategory(previousMap);
      toast.error(tr.product.toggleError);
    } finally {
      setTogglingProductSoldOutId(null);
    }
  }

  async function handleConfirmDeleteProduct() {
    if (!deleteProductTarget || isDeletingProduct) return;

    setIsDeletingProduct(true);
    const target = deleteProductTarget;

    try {
      const result = await deleteProductAction(
        restaurantId,
        menu.id,
        target.categoryId,
        target.id,
      );
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setProductsByCategory((prev) => ({
        ...prev,
        [target.categoryId]: (prev[target.categoryId] ?? []).filter(
          (item) => item.id !== target.id,
        ),
      }));
      setDeleteProductTarget(null);
      toast.success(tr.product.deletedSuccess);
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsDeletingProduct(false);
    }
  }

  // DnD lifecycle handlers
  function handleDragStart(event: DragStartEvent) {
    if (isReordering) return;
    const activeData = event.active.data.current as DragItemData | undefined;
    if (!activeData) return;

    const currentMap = productsByCategoryRef.current;

    if (activeData.type === "category") {
      dragSnapshotRef.current = {
        categories,
        productsByCategory: cloneProductsMap(currentMap),
        sourceCategoryId: null,
        sourceIndex: -1,
      };
      setActiveDrag({ type: "category", categoryId: activeData.categoryId });
      setOverCategoryId(null);
      return;
    }

    if (activeData.type === "product") {
      const location = findProductLocation(currentMap, activeData.productId);
      dragSnapshotRef.current = {
        categories,
        productsByCategory: cloneProductsMap(currentMap),
        sourceCategoryId: location?.categoryId ?? activeData.categoryId,
        sourceIndex: location?.index ?? -1,
      };
      setActiveDrag({ type: "product", productId: activeData.productId });
      setOverCategoryId(location?.categoryId ?? activeData.categoryId);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || isReordering) return;

    const activeData = active.data.current as DragItemData | undefined;
    if (activeData?.type !== "product") return;

    const overData = over.data.current as DragItemData | undefined;
    if (!overData) return;

    const currentMap = productsByCategoryRef.current;
    const activeLocation = findProductLocation(currentMap, activeData.productId);
    if (!activeLocation) return;

    let targetCategoryId: string | null = null;
    if (overData.type === "product") {
      const overLocation = findProductLocation(currentMap, overData.productId);
      targetCategoryId = overLocation?.categoryId ?? null;
    } else if (overData.type === "category-dropzone") {
      targetCategoryId = overData.categoryId;
    }

    if (!targetCategoryId) return;

    setOverCategoryId((prev) =>
      prev === targetCategoryId ? prev : targetCategoryId,
    );

    if (activeLocation.categoryId === targetCategoryId) {
      return;
    }

    const nextMap = cloneProductsMap(currentMap);
    const sourceItems = nextMap[activeLocation.categoryId] ?? [];
    const [movedProduct] = sourceItems.splice(activeLocation.index, 1);
    if (!movedProduct) return;

    const targetItems = nextMap[targetCategoryId] ?? [];
    let insertIndex = targetItems.length;

    if (overData.type === "product") {
      const overIndex = targetItems.findIndex(
        (item) => item.id === overData.productId,
      );
      if (overIndex !== -1) {
        const activeTop = active.rect.current.translated?.top;
        const isBelowOverItem =
          typeof activeTop === "number" &&
          activeTop > over.rect.top + over.rect.height / 2;
        insertIndex = isBelowOverItem ? overIndex + 1 : overIndex;
      }
    }

    targetItems.splice(insertIndex, 0, {
      ...movedProduct,
      categoryId: targetCategoryId,
    });

    nextMap[activeLocation.categoryId] = sourceItems;
    nextMap[targetCategoryId] = targetItems;
    productsByCategoryRef.current = nextMap;
    setProductsByCategory(nextMap);
  }

  function handleDragCancel() {
    const snapshot = dragSnapshotRef.current;
    dragSnapshotRef.current = null;
    setActiveDrag(null);
    setOverCategoryId(null);

    if (snapshot) {
      setCategories(snapshot.categories);
      productsByCategoryRef.current = snapshot.productsByCategory;
      setProductsByCategory(snapshot.productsByCategory);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const snapshot = dragSnapshotRef.current;
    dragSnapshotRef.current = null;
    setActiveDrag(null);
    setOverCategoryId(null);

    if (!over || isReordering) {
      if (snapshot) {
        setCategories(snapshot.categories);
        productsByCategoryRef.current = snapshot.productsByCategory;
        setProductsByCategory(snapshot.productsByCategory);
      }
      return;
    }

    const activeData = active.data.current as DragItemData | undefined;
    const overData = over.data.current as DragItemData | undefined;

    if (activeData?.type === "category") {
      const targetCategoryId =
        overData?.type === "category" ? overData.categoryId : null;
      if (!targetCategoryId || activeData.categoryId === targetCategoryId) {
        return;
      }

      const oldIndex = categories.findIndex(
        (item) => item.id === activeData.categoryId,
      );
      const newIndex = categories.findIndex(
        (item) => item.id === targetCategoryId,
      );
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
        return;
      }

      const previousCategories = snapshot?.categories ?? categories;
      const reordered = arrayMove(categories, oldIndex, newIndex);
      const movedCategory = reordered[newIndex];
      const prevSortOrder = reordered[newIndex - 1]?.sortOrder ?? null;
      const nextSortOrder = reordered[newIndex + 1]?.sortOrder ?? null;

      let optimisticSortOrder: string;
      try {
        optimisticSortOrder = generateKeyBetween(prevSortOrder, nextSortOrder);
      } catch {
        setCategories(previousCategories);
        toast.error(tr.category.reorderError);
        return;
      }

      setCategories(
        reordered.map((item, idx) =>
          idx === newIndex
            ? { ...item, sortOrder: optimisticSortOrder }
            : item,
        ),
      );
      setIsReordering(true);

      try {
        const result = await reorderCategoryAction(restaurantId, menu.id, {
          itemId: movedCategory.id,
          prevSortOrder,
          nextSortOrder,
        });

        if (!result.success) {
          setCategories(previousCategories);
          toast.error(result.error);
          return;
        }

        setCategories((prev) =>
          prev.map((item) =>
            item.id === result.data.id
              ? { ...item, sortOrder: result.data.sortOrder }
              : item,
          ),
        );
        toast.success(tr.category.reorderedSuccess);
      } catch {
        setCategories(previousCategories);
        toast.error(tr.category.reorderError);
      } finally {
        setIsReordering(false);
      }
      return;
    }

    if (activeData?.type === "product") {
      const workingMap = cloneProductsMap(productsByCategoryRef.current);
      const currentLocation = findProductLocation(
        workingMap,
        activeData.productId,
      );
      if (!currentLocation) {
        if (snapshot) {
          productsByCategoryRef.current = snapshot.productsByCategory;
          setProductsByCategory(snapshot.productsByCategory);
        }
        return;
      }

      let targetCategoryId = currentLocation.categoryId;
      if (overData?.type === "product") {
        const overLocation = findProductLocation(workingMap, overData.productId);
        if (overLocation) {
          targetCategoryId = overLocation.categoryId;
        }
      } else if (overData?.type === "category-dropzone") {
        targetCategoryId = overData.categoryId;
      }

      if (currentLocation.categoryId === targetCategoryId) {
        if (overData?.type === "product") {
          const targetList = workingMap[targetCategoryId] ?? [];
          const overIndex = targetList.findIndex(
            (item) => item.id === overData.productId,
          );
          if (overIndex !== -1 && currentLocation.index !== overIndex) {
            workingMap[targetCategoryId] = arrayMove(
              targetList,
              currentLocation.index,
              overIndex,
            );
          }
        }
      } else {
        const sourceItems = workingMap[currentLocation.categoryId] ?? [];
        const [movedItem] = sourceItems.splice(currentLocation.index, 1);
        if (movedItem) {
          const targetList = workingMap[targetCategoryId] ?? [];
          let insertIndex = targetList.length;
          if (overData?.type === "product") {
            const overIndex = targetList.findIndex(
              (item) => item.id === overData.productId,
            );
            if (overIndex !== -1) {
              insertIndex = overIndex;
            }
          }
          targetList.splice(insertIndex, 0, {
            ...movedItem,
            categoryId: targetCategoryId,
          });
          workingMap[currentLocation.categoryId] = sourceItems;
          workingMap[targetCategoryId] = targetList;
        }
      }

      const targetList = workingMap[targetCategoryId] ?? [];
      const finalIndex = targetList.findIndex(
        (item) => item.id === activeData.productId,
      );

      if (finalIndex === -1) {
        if (snapshot) {
          productsByCategoryRef.current = snapshot.productsByCategory;
          setProductsByCategory(snapshot.productsByCategory);
        }
        return;
      }

      if (
        snapshot &&
        targetCategoryId === snapshot.sourceCategoryId &&
        finalIndex === snapshot.sourceIndex
      ) {
        productsByCategoryRef.current = snapshot.productsByCategory;
        setProductsByCategory(snapshot.productsByCategory);
        return;
      }

      const prevSortOrder = targetList[finalIndex - 1]?.sortOrder ?? null;
      const nextSortOrder = targetList[finalIndex + 1]?.sortOrder ?? null;

      let optimisticSortOrder: string;
      try {
        optimisticSortOrder = generateKeyBetween(prevSortOrder, nextSortOrder);
      } catch {
        if (snapshot) {
          productsByCategoryRef.current = snapshot.productsByCategory;
          setProductsByCategory(snapshot.productsByCategory);
        }
        toast.error(tr.menuContent.moveError);
        return;
      }

      workingMap[targetCategoryId] = targetList.map((item, idx) =>
        idx === finalIndex
          ? {
              ...item,
              categoryId: targetCategoryId,
              sortOrder: optimisticSortOrder,
            }
          : item,
      );

      productsByCategoryRef.current = workingMap;
      setProductsByCategory(workingMap);
      setIsReordering(true);

      const categoryChanged = Boolean(
        snapshot && targetCategoryId !== snapshot.sourceCategoryId,
      );

      try {
        const result = await moveProductAction(restaurantId, menu.id, {
          productId: activeData.productId,
          targetCategoryId,
          prevSortOrder,
          nextSortOrder,
        });

        if (!result.success) {
          if (snapshot) {
            productsByCategoryRef.current = snapshot.productsByCategory;
            setProductsByCategory(snapshot.productsByCategory);
          }
          toast.error(result.error);
          return;
        }

        setProductsByCategory((prev) => {
          const updatedMap = cloneProductsMap(prev);
          updatedMap[result.data.categoryId] = (
            updatedMap[result.data.categoryId] ?? []
          ).map((item) => (item.id === result.data.id ? result.data : item));
          productsByCategoryRef.current = updatedMap;
          return updatedMap;
        });

        if (categoryChanged) {
          setCollapsedCategoryIds((prev) => {
            if (!prev[targetCategoryId]) return prev;
            const next = { ...prev };
            delete next[targetCategoryId];
            return next;
          });
          toast.success(tr.menuContent.productMovedSuccess);
        } else {
          toast.success(tr.product.reorderedSuccess);
        }
      } catch {
        if (snapshot) {
          productsByCategoryRef.current = snapshot.productsByCategory;
          setProductsByCategory(snapshot.productsByCategory);
        }
        toast.error(tr.menuContent.moveError);
      } finally {
        setIsReordering(false);
      }
    }
  }

  // Active overlay lookup from state
  const activeOverlayCategory =
    activeDrag?.type === "category"
      ? (categories.find((item) => item.id === activeDrag.categoryId) ?? null)
      : null;

  let activeOverlayProduct: Product | null = null;
  if (activeDrag?.type === "product") {
    for (const category of categories) {
      const found = (productsByCategory[category.id] ?? []).find(
        (item) => item.id === activeDrag.productId,
      );
      if (found) {
        activeOverlayProduct = found;
        break;
      }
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
          <span className="truncate font-semibold text-foreground">
            {menu.name}
          </span>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {menu.name}
              </h1>
              <Badge variant={menu.isActive ? "default" : "secondary"}>
                {menu.isActive ? tr.menu.statusActive : tr.menu.statusInactive}
              </Badge>
              {categories.length > 0 ? (
                <>
                  <Badge variant="outline" className="tabular-nums">
                    {activeCategoriesCount} / {categories.length}{" "}
                    {tr.category.title}
                  </Badge>
                  <Badge variant="outline" className="tabular-nums">
                    {totalProductsCount} {tr.menuContent.productsCountSuffix}
                  </Badge>
                </>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {menu.description || tr.menuContent.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleToggleCollapseAll}
                className="gap-1.5"
              >
                {areAllCollapsed ? (
                  <ChevronsUpDown className="size-4" />
                ) : (
                  <ChevronsDownUp className="size-4" />
                )}
                <span>
                  {areAllCollapsed
                    ? tr.menuContent.expandAll
                    : tr.menuContent.collapseAll}
                </span>
              </Button>
            ) : null}

            <Button
              type="button"
              onClick={openCreateCategoryDialog}
              className="shrink-0 gap-1.5"
            >
              <Plus className="size-4" />
              <span>{tr.category.createButton}</span>
            </Button>
          </div>
        </div>
      </div>

      {categories.length === 0 ? (
        <Card className="border border-dashed border-border ring-0 shadow-none">
          <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <FolderOpen className="size-5" />
            </span>
            <h2 className="text-base font-semibold text-foreground">
              {tr.category.emptyTitle}
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              {tr.category.emptyDescription}
            </p>
            <Button
              type="button"
              onClick={openCreateCategoryDialog}
              className="mt-5 gap-1.5"
            >
              <Plus className="size-4" />
              <span>{tr.category.createButton}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {isReordering ? (
            <div className="flex justify-end text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                <span>{tr.common.saving}</span>
              </span>
            </div>
          ) : null}

          <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={collisionDetection}
            autoScroll={MENU_CONTENT_AUTO_SCROLL}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragCancel={handleDragCancel}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={categories.map((category) => toCategoryDragId(category.id))}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {categories.map((category) => (
                  <SortableCategorySection
                    key={category.id}
                    category={category}
                    products={productsByCategory[category.id] ?? []}
                    currency={currency}
                    isCollapsed={Boolean(collapsedCategoryIds[category.id])}
                    isReordering={isReordering}
                    isTogglingCategory={togglingCategoryId === category.id}
                    togglingProductActiveId={togglingProductActiveId}
                    togglingProductSoldOutId={togglingProductSoldOutId}
                    isProductDragActive={activeDrag?.type === "product"}
                    isDropHighlighted={
                      activeDrag?.type === "product" &&
                      overCategoryId === category.id
                    }
                    onToggleCollapse={toggleCategoryCollapse}
                    onToggleCategoryActive={handleToggleCategoryActive}
                    onEditCategory={openEditCategoryDialog}
                    onDeleteCategory={setDeleteCategoryTarget}
                    onAddProduct={openCreateProductDialog}
                    onToggleProductActive={handleToggleProductActive}
                    onToggleProductSoldOut={handleToggleProductSoldOut}
                    onEditProduct={openEditProductDialog}
                    onDeleteProduct={setDeleteProductTarget}
                  />
                ))}
              </div>
            </SortableContext>

            <DragOverlay>
              {activeOverlayCategory ? (
                <CategoryDragOverlayCard
                  category={activeOverlayCategory}
                  products={
                    productsByCategory[activeOverlayCategory.id] ?? []
                  }
                />
              ) : activeOverlayProduct ? (
                <ProductDragOverlayCard
                  product={activeOverlayProduct}
                  currency={currency}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      )}

      {/* Category Create / Edit Dialog */}
      <Dialog
        open={categoryFormOpen}
        onOpenChange={handleCategoryFormOpenChange}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingCategory
                ? tr.category.editDialogTitle
                : tr.category.createDialogTitle}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? tr.category.editDialogDescription
                : tr.category.createDialogDescription}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={categoryNameInputId}>
                {tr.category.nameLabel}
              </Label>
              <Input
                id={categoryNameInputId}
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder={tr.category.namePlaceholder}
                maxLength={80}
                required
                disabled={isSavingCategory}
                aria-invalid={Boolean(categoryFieldErrors.name?.length)}
              />
              {categoryFieldErrors.name?.[0] ? (
                <p className="text-xs text-destructive">
                  {categoryFieldErrors.name[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor={categoryDescInputId}>
                  {tr.category.descriptionLabel}
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {categoryDescription.length} / 300
                </span>
              </div>
              <Textarea
                id={categoryDescInputId}
                value={categoryDescription}
                onChange={(event) => setCategoryDescription(event.target.value)}
                placeholder={tr.category.descriptionPlaceholder}
                maxLength={300}
                rows={3}
                disabled={isSavingCategory}
                aria-invalid={Boolean(categoryFieldErrors.description?.length)}
              />
              {categoryFieldErrors.description?.[0] ? (
                <p className="text-xs text-destructive">
                  {categoryFieldErrors.description[0]}
                </p>
              ) : null}
            </div>

            <ImageUploadField
              restaurantId={restaurantId}
              folder="categories"
              value={categoryImage}
              onChange={setCategoryImage}
              label={tr.category.imageLabel}
              description={tr.category.imageDescription}
              aspectRatio="video"
              objectFit="cover"
              disabled={isSavingCategory}
            />

            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {tr.category.activeLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tr.category.activeHint}
                </p>
              </div>
              <Switch
                checked={categoryIsActive}
                onCheckedChange={setCategoryIsActive}
                disabled={isSavingCategory}
                aria-label={tr.category.activeLabel}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSavingCategory}
                onClick={() => handleCategoryFormOpenChange(false)}
              >
                {tr.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={isSavingCategory}
                className="gap-1.5"
              >
                {isSavingCategory ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                <span>
                  {isSavingCategory
                    ? tr.common.saving
                    : editingCategory
                      ? tr.common.save
                      : tr.common.create}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Product Create / Edit Modal Dialog */}
      <ProductFormDialog
        open={productDialogState.open}
        onOpenChange={(open) =>
          setProductDialogState((prev) => ({
            ...prev,
            open,
            product: open ? prev.product : null,
          }))
        }
        mode={productDialogState.mode}
        restaurantId={restaurantId}
        menuId={menu.id}
        currency={currency}
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
        initialCategoryId={productDialogState.categoryId}
        initialProduct={productDialogState.product}
        onSaved={handleProductSaved}
      />

      {/* Category Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteCategoryTarget)}
        onOpenChange={(open: boolean) => {
          if (!open && !isDeletingCategory) {
            setDeleteCategoryTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tr.category.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                &ldquo;{deleteCategoryTarget?.name}&rdquo;
              </span>{" "}
              {tr.category.deleteDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingCategory}>
              {tr.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeletingCategory}
              onClick={handleConfirmDeleteCategory}
              className="gap-1.5"
            >
              {isDeletingCategory ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              <span>
                {isDeletingCategory
                  ? tr.common.deleting
                  : tr.category.deleteConfirm}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Product Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteProductTarget)}
        onOpenChange={(open: boolean) => {
          if (!open && !isDeletingProduct) {
            setDeleteProductTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tr.product.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                &ldquo;{deleteProductTarget?.name}&rdquo;
              </span>{" "}
              {tr.product.deleteDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingProduct}>
              {tr.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeletingProduct}
              onClick={handleConfirmDeleteProduct}
              className="gap-1.5"
            >
              {isDeletingProduct ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              <span>
                {isDeletingProduct
                  ? tr.common.deleting
                  : tr.product.deleteConfirm}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
