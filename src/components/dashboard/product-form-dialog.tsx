"use client";

import { useId, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import {
  createProductAction,
  updateProductAction,
} from "@/actions/product.actions";
import { ImageUploadField } from "@/components/dashboard/image-upload-field";
import { ProductCatalogSelector } from "@/components/dashboard/product-catalog-selector";
import { ProductOptionGroupsEditor } from "@/components/dashboard/product-option-groups-editor";
import { ProductVariationsEditor } from "@/components/dashboard/product-variations-editor";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type {
  AllergenKey,
  Category,
  CurrencyCode,
  DietaryNoticeKey,
  ImageAsset,
  PriceVariation,
  Product,
  ProductOptionGroup,
  ProductTagKey,
} from "@/core/domain";
import { getCurrencySymbol } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";

export interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  restaurantId: string;
  menuId: string;
  currency: CurrencyCode;
  categories: Array<Pick<Category, "id" | "name">>;
  initialCategoryId: string;
  initialProduct?: Product | null;
  onSaved: (product: Product, previousCategoryId?: string) => void;
}

function resolveSynchronizedPrice(
  variations: PriceVariation[],
  fallbackPrice: number,
): number {
  if (variations.length === 0) {
    return fallbackPrice;
  }
  const defaultItem = variations.find((item) => item.isDefault);
  if (defaultItem) {
    return defaultItem.price;
  }
  let minPrice = variations[0].price;
  for (let index = 1; index < variations.length; index += 1) {
    if (variations[index].price < minPrice) {
      minPrice = variations[index].price;
    }
  }
  return minPrice;
}

interface ProductFormDialogBodyProps {
  mode: "create" | "edit";
  restaurantId: string;
  menuId: string;
  currency: CurrencyCode;
  categories: Array<Pick<Category, "id" | "name">>;
  initialCategoryId: string;
  initialProduct?: Product | null;
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
  onClose: () => void;
  onSaved: (product: Product, previousCategoryId?: string) => void;
}

function ProductFormDialogBody({
  mode,
  restaurantId,
  menuId,
  currency,
  categories,
  initialCategoryId,
  initialProduct,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: ProductFormDialogBodyProps) {
  const categorySelectId = useId();
  const nameInputId = useId();
  const descInputId = useId();
  const priceInputId = useId();

  const resolvedDefaultCategoryId =
    initialProduct?.categoryId ??
    (categories.some((c) => c.id === initialCategoryId)
      ? initialCategoryId
      : (categories[0]?.id ?? ""));

  const [selectedCategoryId, setSelectedCategoryId] = useState(
    resolvedDefaultCategoryId,
  );
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [image, setImage] = useState<ImageAsset | null>(
    initialProduct?.image ?? null,
  );
  const [priceInput, setPriceInput] = useState(
    initialProduct ? String(initialProduct.price) : "0",
  );
  const [variations, setVariations] = useState<PriceVariation[]>(
    initialProduct?.variations ?? [],
  );
  const [optionGroups, setOptionGroups] = useState<ProductOptionGroup[]>(
    initialProduct?.optionGroups ?? [],
  );
  const [allergenKeys, setAllergenKeys] = useState<AllergenKey[]>(
    initialProduct?.allergenKeys ?? [],
  );
  const [dietaryKeys, setDietaryKeys] = useState<DietaryNoticeKey[]>(
    initialProduct?.dietaryKeys ?? [],
  );
  const [tagKeys, setTagKeys] = useState<ProductTagKey[]>(
    initialProduct?.tagKeys ?? [],
  );
  const [isActive, setIsActive] = useState(initialProduct?.isActive ?? true);
  const [isSoldOut, setIsSoldOut] = useState(
    initialProduct?.isSoldOut ?? false,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const currencySymbol = getCurrencySymbol(currency);
  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId,
  );
  const hasVariations = variations.length > 0;
  const parsedBasePrice = Number(priceInput.replace(",", "."));
  const numericBasePrice =
    Number.isFinite(parsedBasePrice) && parsedBasePrice >= 0
      ? parsedBasePrice
      : 0;
  const effectivePrice = hasVariations
    ? resolveSynchronizedPrice(variations, numericBasePrice)
    : numericBasePrice;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    if (!selectedCategoryId) {
      toast.error("Lütfen geçerli bir kategori seçin.");
      return;
    }

    const rawPrice = Number(priceInput.replace(",", "."));
    if (!hasVariations && (!Number.isFinite(rawPrice) || rawPrice < 0)) {
      setFieldErrors({
        price: ["Lütfen 0 veya daha büyük geçerli bir fiyat girin."],
      });
      toast.error("Lütfen geçerli bir temel fiyat girin.");
      return;
    }

    onSavingChange(true);
    setFieldErrors({});

    const payload = {
      name,
      description,
      image,
      price: effectivePrice,
      variations,
      optionGroups,
      allergenKeys,
      dietaryKeys,
      tagKeys,
      isActive,
      isSoldOut,
    };

    try {
      const result =
        mode === "edit" && initialProduct
          ? await updateProductAction(
              restaurantId,
              menuId,
              initialProduct.categoryId,
              initialProduct.id,
              {
                ...payload,
                targetCategoryId: selectedCategoryId,
              },
            )
          : await createProductAction(
              restaurantId,
              menuId,
              selectedCategoryId,
              payload,
            );

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      toast.success(
        mode === "edit" ? tr.product.updatedSuccess : tr.product.createdSuccess,
      );
      onSaved(
        result.data,
        mode === "edit" ? initialProduct?.categoryId : undefined,
      );
      onClose();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      onSavingChange(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_250px]">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={categorySelectId}>
                {tr.product.categoryLabel}
              </Label>
              <Select
                value={selectedCategoryId}
                onValueChange={(value) => {
                  if (typeof value === "string" && value.length > 0) {
                    setSelectedCategoryId(value);
                  }
                }}
                disabled={isSaving || categories.length === 0}
              >
                <SelectTrigger id={categorySelectId} className="w-full">
                  <SelectValue>
                    {selectedCategory?.name ?? tr.product.categoryPlaceholder}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={nameInputId}>{tr.product.nameLabel}</Label>
              <Input
                id={nameInputId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={tr.product.namePlaceholder}
                maxLength={100}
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
                  {tr.product.descriptionLabel}
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {description.length} / 600
                </span>
              </div>
              <Textarea
                id={descInputId}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={tr.product.descriptionPlaceholder}
                maxLength={600}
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

            <div className="space-y-1.5">
              <Label htmlFor={priceInputId}>
                {tr.product.priceLabel} ({currency})
              </Label>
              <div className="relative max-w-xs">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                  {currencySymbol}
                </span>
                <Input
                  id={priceInputId}
                  type="number"
                  min="0"
                  step="0.01"
                  value={hasVariations ? String(effectivePrice) : priceInput}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setPriceInput(event.target.value)}
                  disabled={isSaving || hasVariations}
                  aria-invalid={Boolean(fieldErrors.price?.length)}
                  className="pl-8 tabular-nums"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {hasVariations
                  ? tr.product.priceSyncedHint
                  : tr.product.priceHint}
              </p>
              {fieldErrors.price?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.price[0]}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <ImageUploadField
              restaurantId={restaurantId}
              folder="products"
              value={image}
              onChange={setImage}
              label={tr.product.imageLabel}
              description={tr.product.imageDescription}
              aspectRatio="video"
              objectFit="cover"
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t pt-5 md:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/30 px-3.5 py-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">
                {tr.product.activeLabel}
              </p>
              <p className="text-xs text-muted-foreground">
                {tr.product.activeHint}
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={isSaving}
              aria-label={tr.product.activeLabel}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/30 px-3.5 py-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">
                {tr.product.soldOutLabel}
              </p>
              <p className="text-xs text-muted-foreground">
                {tr.product.soldOutHint}
              </p>
            </div>
            <Switch
              checked={isSoldOut}
              onCheckedChange={setIsSoldOut}
              disabled={isSaving}
              aria-label={tr.product.soldOutLabel}
            />
          </div>
        </div>

        <div className="border-t pt-5">
          <ProductVariationsEditor
            variations={variations}
            currency={currency}
            onChange={setVariations}
            disabled={isSaving}
            error={fieldErrors.variations?.[0]}
          />
        </div>

        <div className="border-t pt-5">
          <ProductOptionGroupsEditor
            optionGroups={optionGroups}
            currency={currency}
            onChange={setOptionGroups}
            disabled={isSaving}
            error={fieldErrors.optionGroups?.[0]}
          />
        </div>

        <div className="border-t pt-5">
          <ProductCatalogSelector
            allergenKeys={allergenKeys}
            dietaryKeys={dietaryKeys}
            tagKeys={tagKeys}
            onAllergenKeysChange={setAllergenKeys}
            onDietaryKeysChange={setDietaryKeys}
            onTagKeysChange={setTagKeys}
            disabled={isSaving}
            errors={{
              allergenKeys: fieldErrors.allergenKeys?.[0],
              dietaryKeys: fieldErrors.dietaryKeys?.[0],
              tagKeys: fieldErrors.tagKeys?.[0],
            }}
          />
        </div>
      </div>

      <DialogFooter className="shrink-0 border-t bg-background px-6 py-4">
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={onClose}
        >
          {tr.common.cancel}
        </Button>
        <Button type="submit" disabled={isSaving} className="gap-1.5 sm:min-w-36">
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          <span>
            {isSaving
              ? tr.common.saving
              : mode === "edit"
                ? tr.common.save
                : tr.common.create}
          </span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ProductFormDialog({
  open,
  onOpenChange,
  mode,
  restaurantId,
  menuId,
  currency,
  categories,
  initialCategoryId,
  initialProduct,
  onSaved,
}: ProductFormDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (isSaving) return;
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle>
            {mode === "edit"
              ? tr.product.dialogEditTitle
              : tr.product.dialogCreateTitle}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? tr.product.dialogEditDescription
              : tr.product.dialogCreateDescription}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <ProductFormDialogBody
            key={`${mode}-${initialProduct?.id ?? "new"}-${initialCategoryId}`}
            mode={mode}
            restaurantId={restaurantId}
            menuId={menuId}
            currency={currency}
            categories={categories}
            initialCategoryId={initialCategoryId}
            initialProduct={initialProduct}
            isSaving={isSaving}
            onSavingChange={setIsSaving}
            onClose={() => handleOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
