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
  ArrowRight,
  ChevronRight,
  FolderOpen,
  GripVertical,
  ImageIcon,
  Loader2,
  Package,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  deleteCategoryAction,
  reorderCategoryAction,
  toggleCategoryActiveAction,
  updateCategoryAction,
} from "@/actions/category.actions";
import { ImageUploadField } from "@/components/dashboard/image-upload-field";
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
import type { Category, ImageAsset } from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface CategoryManagerProps {
  restaurantId: string;
  menu: {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
  };
  initialCategories: Category[];
}

interface SortableCategoryRowProps {
  category: Category;
  restaurantId: string;
  menuId: string;
  isToggling: boolean;
  isReordering: boolean;
  onToggleActive: (category: Category, nextActive: boolean) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

function SortableCategoryRow({
  category,
  restaurantId,
  menuId,
  isToggling,
  isReordering,
  onToggleActive,
  onEdit,
  onDelete,
}: SortableCategoryRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id, disabled: isReordering });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex flex-col gap-3 rounded-xl border bg-card p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:p-4",
        isDragging
          ? "relative z-20 border-primary/60 ring-2 ring-primary/20"
          : "hover:border-border/80",
        !category.isActive ? "bg-muted/30" : null,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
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

        <div
          className={cn(
            "relative size-14 shrink-0 overflow-hidden rounded-lg border bg-muted/50",
            !category.isActive ? "opacity-70" : null,
          )}
        >
          {category.image ? (
            <Image
              src={category.image.url}
              alt={category.name}
              fill
              sizes="56px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/70">
              <ImageIcon className="size-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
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
          </div>
          {category.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {category.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-2 pr-1">
          <Switch
            checked={category.isActive}
            disabled={isToggling || isReordering}
            aria-label={`${category.name} yayın durumu`}
            onCheckedChange={(checked: boolean) =>
              onToggleActive(category, checked)
            }
          />
          <span className="text-xs font-medium text-muted-foreground sm:hidden">
            {category.isActive
              ? tr.category.statusActive
              : tr.category.statusInactive}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/dashboard/${restaurantId}/menus/${menuId}/categories/${category.id}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <Package className="size-3.5" />
            <span>{tr.category.manageProducts}</span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${category.name} ${tr.common.edit}`}
            onClick={() => onEdit(category)}
          >
            <Pencil className="size-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${category.name} ${tr.common.delete}`}
            onClick={() => onDelete(category)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CategoryManager({
  restaurantId,
  menu,
  initialCategories,
}: CategoryManagerProps) {
  const dndContextId = useId();
  const nameInputId = useId();
  const descInputId = useId();

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [prevInitialCategories, setPrevInitialCategories] =
    useState<Category[]>(initialCategories);
  if (initialCategories !== prevInitialCategories) {
    setPrevInitialCategories(initialCategories);
    setCategories(initialCategories);
  }
  const [isReordering, setIsReordering] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<ImageAsset | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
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

  const activeCount = categories.filter((item) => item.isActive).length;

  function openCreateDialog() {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setImage(null);
    setIsActive(true);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEditDialog(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setDescription(category.description);
    setImage(category.image);
    setIsActive(category.isActive);
    setFieldErrors({});
    setFormOpen(true);
  }

  function handleFormOpenChange(open: boolean) {
    if (isSaving) return;
    setFormOpen(open);
    if (!open) {
      setFieldErrors({});
      setEditingCategory(null);
    }
  }

  async function handleSaveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFieldErrors({});

    try {
      if (editingCategory) {
        const result = await updateCategoryAction(
          restaurantId,
          menu.id,
          editingCategory.id,
          {
            name,
            description,
            image,
            isActive,
          },
        );

        if (!result.success) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setCategories((prev) =>
          prev.map((item) =>
            item.id === result.data.id ? result.data : item,
          ),
        );
        setFormOpen(false);
        setEditingCategory(null);
        toast.success(tr.category.updatedSuccess);
      } else {
        const result = await createCategoryAction(restaurantId, menu.id, {
          name,
          description,
          image,
          isActive,
        });

        if (!result.success) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setCategories((prev) => [...prev, result.data]);
        setFormOpen(false);
        toast.success(tr.category.createdSuccess);
      }
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleActive(category: Category, nextActive: boolean) {
    const previousCategories = categories;
    setTogglingId(category.id);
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
      setTogglingId(null);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || isReordering) {
      return;
    }

    const oldIndex = categories.findIndex((item) => item.id === active.id);
    const newIndex = categories.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const previousCategories = categories;
    const reordered = arrayMove(categories, oldIndex, newIndex);
    const movedItem = reordered[newIndex];
    const prevSortOrder = reordered[newIndex - 1]?.sortOrder ?? null;
    const nextSortOrder = reordered[newIndex + 1]?.sortOrder ?? null;

    let optimisticSortOrder: string;
    try {
      optimisticSortOrder = generateKeyBetween(prevSortOrder, nextSortOrder);
    } catch {
      toast.error(tr.category.reorderError);
      return;
    }

    const optimisticCategories = reordered.map((item, idx) =>
      idx === newIndex ? { ...item, sortOrder: optimisticSortOrder } : item,
    );

    setCategories(optimisticCategories);
    setIsReordering(true);

    try {
      const result = await reorderCategoryAction(restaurantId, menu.id, {
        itemId: movedItem.id,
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
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    const targetId = deleteTarget.id;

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
      setDeleteTarget(null);
      toast.success(tr.category.deletedSuccess);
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
                <Badge variant="outline" className="tabular-nums">
                  {activeCount} / {categories.length} {tr.category.title}
                </Badge>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {menu.description || tr.category.subtitle}
            </p>
          </div>

          <Button
            type="button"
            onClick={openCreateDialog}
            className="shrink-0 gap-1.5"
          >
            <Plus className="size-4" />
            <span>{tr.category.createButton}</span>
          </Button>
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
              onClick={openCreateDialog}
              className="mt-5 gap-1.5"
            >
              <Plus className="size-4" />
              <span>{tr.category.createButton}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {categories.length > 1 ? (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <GripVertical className="size-3.5" />
                <span>{tr.category.reorderHint}</span>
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
              items={categories.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2.5">
                {categories.map((category) => (
                  <SortableCategoryRow
                    key={category.id}
                    category={category}
                    restaurantId={restaurantId}
                    menuId={menu.id}
                    isToggling={togglingId === category.id}
                    isReordering={isReordering}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditDialog}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={handleFormOpenChange}>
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
              <Label htmlFor={nameInputId}>{tr.category.nameLabel}</Label>
              <Input
                id={nameInputId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={tr.category.namePlaceholder}
                maxLength={80}
                required
                disabled={isSaving}
                aria-invalid={Boolean(fieldErrors.name?.length)}
              />
              {fieldErrors.name?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.name[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor={descInputId}>
                  {tr.category.descriptionLabel}
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {description.length} / 300
                </span>
              </div>
              <Textarea
                id={descInputId}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={tr.category.descriptionPlaceholder}
                maxLength={300}
                rows={3}
                disabled={isSaving}
                aria-invalid={Boolean(fieldErrors.description?.length)}
              />
              {fieldErrors.description?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.description[0]}
                </p>
              ) : null}
            </div>

            <ImageUploadField
              restaurantId={restaurantId}
              folder="categories"
              value={image}
              onChange={setImage}
              label={tr.category.imageLabel}
              description={tr.category.imageDescription}
              aspectRatio="video"
              objectFit="cover"
              disabled={isSaving}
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
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={isSaving}
                aria-label={tr.category.activeLabel}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => handleFormOpenChange(false)}
              >
                {tr.common.cancel}
              </Button>
              <Button type="submit" disabled={isSaving} className="gap-1.5">
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                <span>
                  {isSaving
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
            <AlertDialogTitle>{tr.category.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                &ldquo;{deleteTarget?.name}&rdquo;
              </span>{" "}
              {tr.category.deleteDescription}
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
                {isDeleting ? tr.common.deleting : tr.category.deleteConfirm}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
