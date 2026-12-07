"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createProductSchema,
  moveProductSchema,
  reorderProductSchema,
  toggleProductActiveSchema,
  toggleProductSoldOutSchema,
  updateProductPriceSchema,
  updateProductSchema,
  type CreateProductFormInput,
  type MoveProductInput,
  type ReorderProductInput,
  type UpdateProductFormInput,
} from "@/application/validators/product.schema";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import type { Product } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function revalidateProductPaths(
  restaurantId: string,
  menuId: string,
  restaurantSlug: string,
): void {
  revalidatePath(`/dashboard/${restaurantId}/menus/${menuId}`);
  revalidatePath(`/qr/${restaurantSlug}`, "layout");
  updateTag(getPublicQrCacheTag(restaurantSlug));
}

function handleActionError<T>(
  error: unknown,
  fallbackMessage: string,
): ActionResult<T> {
  if (error instanceof ValidationError) {
    return {
      success: false,
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }
  if (error instanceof DomainError) {
    return {
      success: false,
      error: error.message,
    };
  }
  return {
    success: false,
    error: fallbackMessage,
  };
}

export async function createProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  input: CreateProductFormInput,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü veya kategori kimliği.",
    };
  }

  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen ürün formundaki alanları kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.createProduct(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        session.user.id,
        parsed.data,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün oluşturulurken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function updateProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
  input: UpdateProductFormInput,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
      productId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId, productId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü, kategori veya ürün kimliği.",
    };
  }

  const parsed = updateProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen ürün formundaki alanları kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.updateProduct(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        parsedIds.data.productId,
        session.user.id,
        parsed.data,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün güncellenirken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function toggleProductActiveAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
  isActive: boolean,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
      productId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId, productId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü, kategori veya ürün kimliği.",
    };
  }

  const parsed = toggleProductActiveSchema.safeParse({ isActive });
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz yayın durumu bilgisi.",
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.toggleProductActive(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        parsedIds.data.productId,
        session.user.id,
        parsed.data.isActive,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün yayın durumu güncellenirken bir hata oluştu.",
    );
  }
}

export async function toggleProductSoldOutAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
  isSoldOut: boolean,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
      productId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId, productId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü, kategori veya ürün kimliği.",
    };
  }

  const parsed = toggleProductSoldOutSchema.safeParse({ isSoldOut });
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz stok durumu bilgisi.",
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.toggleProductSoldOut(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        parsedIds.data.productId,
        session.user.id,
        parsed.data.isSoldOut,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün stok durumu güncellenirken bir hata oluştu.",
    );
  }
}

export async function updateProductPriceAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
  price: number,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
      productId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId, productId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü, kategori veya ürün kimliği.",
    };
  }

  const parsed = updateProductPriceSchema.safeParse({ price });
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen geçerli bir fiyat girin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.updateProductPrice(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        parsedIds.data.productId,
        session.user.id,
        parsed.data.price,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün fiyatı güncellenirken bir hata oluştu.",
    );
  }
}

export async function reorderProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  input: ReorderProductInput,
): Promise<ActionResult<{ id: string; sortOrder: string }>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü veya kategori kimliği.",
    };
  }

  const parsed = reorderProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz sıralama bilgisi.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const parsedItemId = entityIdSchema.safeParse(parsed.data.itemId);
  if (!parsedItemId.success) {
    return {
      success: false,
      error: "Geçersiz ürün kimliği.",
    };
  }

  try {
    const { sortOrder, restaurantSlug } =
      await container.productService.reorderProduct(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        parsedItemId.data,
        session.user.id,
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: {
        id: parsedItemId.data,
        sortOrder,
      },
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün sıralaması güncellenirken bir hata oluştu.",
    );
  }
}

export async function moveProductAction(
  restaurantId: string,
  menuId: string,
  input: MoveProductInput,
): Promise<ActionResult<Product>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran veya menü kimliği.",
    };
  }

  const parsed = moveProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz taşıma veya sıralama bilgisi.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { product, restaurantSlug } =
      await container.productService.moveProduct(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        session.user.id,
        parsed.data,
      );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: product,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün taşınırken veya sıralanırken bir hata oluştu.",
    );
  }
}

export async function deleteProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
): Promise<ActionResult<void>> {
  const session = await requireSession();

  const parsedIds = z
    .object({
      restaurantId: entityIdSchema,
      menuId: entityIdSchema,
      categoryId: entityIdSchema,
      productId: entityIdSchema,
    })
    .safeParse({ restaurantId, menuId, categoryId, productId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran, menü, kategori veya ürün kimliği.",
    };
  }

  try {
    const { restaurantSlug } = await container.productService.deleteProduct(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      parsedIds.data.categoryId,
      parsedIds.data.productId,
      session.user.id,
    );

    revalidateProductPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
    );

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Ürün silinirken beklenmeyen bir hata oluştu.",
    );
  }
}
