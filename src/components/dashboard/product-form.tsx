"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import {
  createProductAction,
  updateProductAction,
} from "@/actions/product.actions";
import { ImageUploadField } from "@/components/dashboard/image-upload-field";
import { ProductCatalogSelector } from "@/components/dashboard/product-catalog-selector";
import { ProductOptionGroupsEditor } from "@/components/dashboard/product-option-groups-editor";
import { ProductVariationsEditor } from "@/components/dashboard/product-variations-editor";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type {
  AllergenKey,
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
import { cn } from "@/lib/utils";

interface ProductFormProps {
  mode: "create" | "edit";
  restaurantId: string;
  currency: CurrencyCode;
  menu: {
    id: string;
    name: string;
  };
  category: {
    id: string;
    name: string;
  };
  initialProduct?: Product;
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

export function ProductForm({
  mode,
  restaurantId,
  currency,
  menu,
  category,
  initialProduct,
}: ProductFormProps) {
  const router = useRouter();
  const nameInputId = useId();
  const descInputId = useId();
  const priceInputId = useId();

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
  const [isSaving, setIsSaving] = useState(false);

  const currencySymbol = getCurrencySymbol(currency);
  const listHref = `/dashboard/${restaurantId}/menus/${menu.id}/categories/${category.id}`;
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

    const rawPrice = Number(priceInput.replace(",", "."));
    if (!hasVariations && (!Number.isFinite(rawPrice) || rawPrice < 0)) {
      setFieldErrors({
        price: ["Lütfen 0 veya daha büyük geçerli bir fiyat girin."],
      });
      toast.error("Lütfen geçerli bir temel fiyat girin.");
      return;
    }

    setIsSaving(true);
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
              menu.id,
              category.id,
              initialProduct.id,
              payload,
            )
          : await createProductAction(
              restaurantId,
              menu.id,
              category.id,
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
      router.push(listHref);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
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
            className="max-w-[160px] truncate font-medium transition-colors hover:text-foreground"
          >
            {menu.name}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <Link
            href={listHref}
            className="max-w-[160px] truncate font-medium transition-colors hover:text-foreground"
          >
            {category.name}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <span className="truncate font-semibold text-foreground">
            {mode === "edit" ? tr.product.editPageTitle : tr.product.newPageTitle}
          </span>
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {mode === "edit"
                ? tr.product.editPageTitle
                : tr.product.newPageTitle}
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {mode === "edit"
                ? tr.product.editPageDescription
                : tr.product.newPageDescription}
            </p>
          </div>

          <Link
            href={listHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "shrink-0 gap-1.5 self-start",
            )}
          >
            <ArrowLeft className="size-4" />
            <span>{tr.product.backToList}</span>
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border border-border ring-0 shadow-none">
          <CardHeader>
            <CardTitle>{tr.product.basicSectionTitle}</CardTitle>
            <CardDescription>
              {tr.product.basicSectionDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
              <div className="space-y-4">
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
                    rows={4}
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
          </CardContent>
        </Card>

        <Card className="border border-border ring-0 shadow-none">
          <CardContent className="pt-6">
            <ProductVariationsEditor
              variations={variations}
              currency={currency}
              onChange={setVariations}
              disabled={isSaving}
              error={fieldErrors.variations?.[0]}
            />
          </CardContent>
        </Card>

        <Card className="border border-border ring-0 shadow-none">
          <CardContent className="pt-6">
            <ProductOptionGroupsEditor
              optionGroups={optionGroups}
              currency={currency}
              onChange={setOptionGroups}
              disabled={isSaving}
              error={fieldErrors.optionGroups?.[0]}
            />
          </CardContent>
        </Card>

        <Card className="border border-border ring-0 shadow-none">
          <CardHeader>
            <CardTitle>{tr.product.catalogSectionTitle}</CardTitle>
            <CardDescription>
              {tr.product.catalogSectionDescription}
            </CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
          <Link
            href={listHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "justify-center",
            )}
          >
            {tr.common.cancel}
          </Link>

          <Button
            type="submit"
            disabled={isSaving}
            className="gap-1.5 sm:min-w-44"
          >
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
        </div>
      </form>
    </div>
  );
}
