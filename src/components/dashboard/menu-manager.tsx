"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  AutoScrollActivator,
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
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
  FolderKanban,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import {
  createMenuAction,
  deleteMenuAction,
  reorderMenuAction,
  toggleMenuActiveAction,
  updateMenuAction,
} from "@/actions/menu.actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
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
import type { Menu } from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const restrictToVerticalListBounds: Modifier = ({
  activatorEvent,
  containerNodeRect,
  draggingNodeRect,
  transform,
}) => {
  if (!draggingNodeRect) {
    return { ...transform, x: 0 };
  }

  const listElement =
    activatorEvent?.target instanceof Element
      ? activatorEvent.target.closest("[data-dnd-list-container]")
      : null;
  const bounds = listElement?.getBoundingClientRect() ?? containerNodeRect;

  if (!bounds) {
    return { ...transform, x: 0 };
  }

  const minY = Math.ceil(bounds.top - draggingNodeRect.top);
  const maxY = Math.floor(bounds.bottom - draggingNodeRect.bottom);
  const clampedY =
    minY <= maxY ? Math.min(Math.max(transform.y, minY), maxY) : 0;

  return {
    ...transform,
    x: 0,
    y: clampedY,
  };
};

const MENU_DND_MODIFIERS: Modifier[] = [restrictToVerticalListBounds];
const MENU_DND_AUTO_SCROLL = {
  activator: AutoScrollActivator.DraggableRect,
};

interface MenuManagerProps {
  restaurantId: string;
  restaurantName: string;
  initialMenus: Menu[];
}

interface SortableMenuRowProps {
  menu: Menu;
  restaurantId: string;
  isToggling: boolean;
  isReordering: boolean;
  onToggleActive: (menu: Menu, nextActive: boolean) => void;
  onEdit: (menu: Menu) => void;
  onDelete: (menu: Menu) => void;
}

function SortableMenuRow({
  menu,
  restaurantId,
  isToggling,
  isReordering,
  onToggleActive,
  onEdit,
  onDelete,
}: SortableMenuRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: menu.id, disabled: isReordering });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
        isDragging
          ? "relative z-20 border-primary/60 ring-2 ring-primary/20"
          : "hover:border-border/80",
        !menu.isActive ? "bg-muted/30" : null,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={isReordering}
          aria-label={`${menu.name} — ${tr.menu.dragHandleLabel}`}
          className={cn(
            "mt-0.5 flex size-8 shrink-0 touch-none items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:mt-0",
            isDragging ? "cursor-grabbing text-primary" : "cursor-grab",
            isReordering ? "pointer-events-none opacity-50" : null,
          )}
        >
          <GripVertical className="size-4" />
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={cn(
                "truncate text-base font-semibold tracking-tight",
                menu.isActive ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {menu.name}
            </h2>
            <Badge variant={menu.isActive ? "default" : "secondary"}>
              {menu.isActive ? tr.menu.statusActive : tr.menu.statusInactive}
            </Badge>
          </div>
          {menu.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {menu.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-2 pr-1">
          <Switch
            checked={menu.isActive}
            disabled={isToggling || isReordering}
            aria-label={`${menu.name} yayın durumu`}
            onCheckedChange={(checked: boolean) =>
              onToggleActive(menu, checked)
            }
          />
          <span className="text-xs font-medium text-muted-foreground sm:hidden">
            {menu.isActive ? tr.menu.statusActive : tr.menu.statusInactive}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/dashboard/${restaurantId}/menus/${menu.id}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <FolderKanban className="size-3.5" />
            <span>{tr.menu.manageCategories}</span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${menu.name} ${tr.common.edit}`}
            onClick={() => onEdit(menu)}
          >
            <Pencil className="size-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${menu.name} ${tr.common.delete}`}
            onClick={() => onDelete(menu)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function MenuManager({
  restaurantId,
  restaurantName,
  initialMenus,
}: MenuManagerProps) {
  const dndContextId = useId();
  const nameInputId = useId();
  const descInputId = useId();

  const [menus, setMenus] = useState<Menu[]>(initialMenus);
  const [prevInitialMenus, setPrevInitialMenus] = useState<Menu[]>(initialMenus);
  if (initialMenus !== prevInitialMenus) {
    setPrevInitialMenus(initialMenus);
    setMenus(initialMenus);
  }
  const [isReordering, setIsReordering] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Menu | null>(null);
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

  const activeCount = menus.filter((item) => item.isActive).length;

  function openCreateDialog() {
    setEditingMenu(null);
    setName("");
    setDescription("");
    setIsActive(true);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEditDialog(menu: Menu) {
    setEditingMenu(menu);
    setName(menu.name);
    setDescription(menu.description);
    setIsActive(menu.isActive);
    setFieldErrors({});
    setFormOpen(true);
  }

  function handleFormOpenChange(open: boolean) {
    if (isSaving) return;
    setFormOpen(open);
    if (!open) {
      setFieldErrors({});
      setEditingMenu(null);
    }
  }

  async function handleSaveMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFieldErrors({});

    try {
      if (editingMenu) {
        const result = await updateMenuAction(restaurantId, editingMenu.id, {
          name,
          description,
          isActive,
        });

        if (!result.success) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setMenus((prev) =>
          prev.map((item) =>
            item.id === result.data.id ? result.data : item,
          ),
        );
        setFormOpen(false);
        setEditingMenu(null);
        toast.success(tr.menu.updatedSuccess);
      } else {
        const result = await createMenuAction(restaurantId, {
          name,
          description,
          isActive,
        });

        if (!result.success) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          toast.error(result.error);
          return;
        }

        setMenus((prev) => [...prev, result.data]);
        setFormOpen(false);
        toast.success(tr.menu.createdSuccess);
      }
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleActive(menu: Menu, nextActive: boolean) {
    const previousMenus = menus;
    setTogglingId(menu.id);
    setMenus((prev) =>
      prev.map((item) =>
        item.id === menu.id ? { ...item, isActive: nextActive } : item,
      ),
    );

    try {
      const result = await toggleMenuActiveAction(
        restaurantId,
        menu.id,
        nextActive,
      );

      if (!result.success) {
        setMenus(previousMenus);
        toast.error(result.error);
        return;
      }

      setMenus((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item)),
      );
      toast.success(
        nextActive ? tr.menu.activatedSuccess : tr.menu.deactivatedSuccess,
      );
    } catch {
      setMenus(previousMenus);
      toast.error(tr.menu.toggleError);
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || isReordering) {
      return;
    }

    const oldIndex = menus.findIndex((item) => item.id === active.id);
    const newIndex = menus.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const previousMenus = menus;
    const reordered = arrayMove(menus, oldIndex, newIndex);
    const movedItem = reordered[newIndex];
    const prevSortOrder = reordered[newIndex - 1]?.sortOrder ?? null;
    const nextSortOrder = reordered[newIndex + 1]?.sortOrder ?? null;

    let optimisticSortOrder: string;
    try {
      optimisticSortOrder = generateKeyBetween(prevSortOrder, nextSortOrder);
    } catch {
      toast.error(tr.menu.reorderError);
      return;
    }

    const optimisticMenus = reordered.map((item, idx) =>
      idx === newIndex ? { ...item, sortOrder: optimisticSortOrder } : item,
    );

    setMenus(optimisticMenus);
    setIsReordering(true);

    try {
      const result = await reorderMenuAction(restaurantId, {
        itemId: movedItem.id,
        prevSortOrder,
        nextSortOrder,
      });

      if (!result.success) {
        setMenus(previousMenus);
        toast.error(result.error);
        return;
      }

      setMenus((prev) =>
        prev.map((item) =>
          item.id === result.data.id
            ? { ...item, sortOrder: result.data.sortOrder }
            : item,
        ),
      );
      toast.success(tr.menu.reorderedSuccess);
    } catch {
      setMenus(previousMenus);
      toast.error(tr.menu.reorderError);
    } finally {
      setIsReordering(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    const targetId = deleteTarget.id;

    try {
      const result = await deleteMenuAction(restaurantId, targetId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setMenus((prev) => prev.filter((item) => item.id !== targetId));
      setDeleteTarget(null);
      toast.success(tr.menu.deletedSuccess);
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.menu.title}
        description={`${restaurantName} — ${tr.menu.subtitle}`}
        badge={
          menus.length > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {activeCount} / {menus.length} {tr.menu.statusActive}
            </Badge>
          ) : undefined
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/${restaurantId}/menus/import`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "shrink-0 gap-1.5 shadow-none",
              )}
            >
              <Sparkles className="size-4" />
              <span>{tr.menuImport.navButton}</span>
            </Link>
            <Button
              type="button"
              onClick={openCreateDialog}
              className="shrink-0 gap-1.5 shadow-none"
            >
              <Plus className="size-4" />
              <span>{tr.menu.createButton}</span>
            </Button>
          </div>
        }
      />

      {menus.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="size-5" />}
          title={tr.menu.emptyTitle}
          description={tr.menu.emptyDescription}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href={`/dashboard/${restaurantId}/menus/import`}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "gap-1.5 shadow-none",
                )}
              >
                <Sparkles className="size-4" />
                <span>{tr.menuImport.navButton}</span>
              </Link>
              <Button
                type="button"
                onClick={openCreateDialog}
                className="gap-1.5 shadow-none"
              >
                <Plus className="size-4" />
                <span>{tr.menu.createButton}</span>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {menus.length > 1 ? (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <GripVertical className="size-3.5" />
                <span>{tr.menu.reorderHint}</span>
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
            modifiers={MENU_DND_MODIFIERS}
            autoScroll={MENU_DND_AUTO_SCROLL}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={menus.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div data-dnd-list-container className="space-y-2.5">
                {menus.map((menu) => (
                  <SortableMenuRow
                    key={menu.id}
                    menu={menu}
                    restaurantId={restaurantId}
                    isToggling={togglingId === menu.id}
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingMenu
                ? tr.menu.editDialogTitle
                : tr.menu.createDialogTitle}
            </DialogTitle>
            <DialogDescription>
              {editingMenu
                ? tr.menu.editDialogDescription
                : tr.menu.createDialogDescription}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveMenu} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={nameInputId}>{tr.menu.nameLabel}</Label>
              <Input
                id={nameInputId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={tr.menu.namePlaceholder}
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
                <Label htmlFor={descInputId}>{tr.menu.descriptionLabel}</Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {description.length} / 300
                </span>
              </div>
              <Textarea
                id={descInputId}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={tr.menu.descriptionPlaceholder}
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

            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {tr.menu.activeLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tr.menu.activeHint}
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={isSaving}
                aria-label={tr.menu.activeLabel}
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
                    : editingMenu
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
            <AlertDialogTitle>{tr.menu.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                &ldquo;{deleteTarget?.name}&rdquo;
              </span>{" "}
              {tr.menu.deleteDescription}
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
                {isDeleting ? tr.common.deleting : tr.menu.deleteConfirm}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
