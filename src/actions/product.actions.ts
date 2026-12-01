"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createProductSchema,
  reorderProductSchema,
  toggleProductActiveSchema,
  toggleProductSoldOutSchema,
  updateProductSchema,
  type CreateProductFormInput,
  type ReorderProductInput,
  type UpdateProductFormInput,
} from "@/application/validators/product.schema";
import type { Product } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function revalidateProductPaths(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  restaurantSlug: string,
  productId?: string,
): void {
  revalidatePath(
    `/dashboard/${restaurantId}/menus/${menuId}/categories/${categoryId}`,
  );
  revalidatePath(`/dashboard/${restaurantId}/menus/${menuId}`);
  if (productId) {
    revalidatePath(
      `/dashboard/${restaurantId}/menus/${menuId}/categories/${categoryId}/${productId}/edit`,
    );
  }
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
        restaurantId,
        menuId,
        categoryId,
        session.user.id,
        parsed.data,
      );

    revalidateProductPaths(restaurantId, menuId, categoryId, restaurantSlug);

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
        restaurantId,
        menuId,
        categoryId,
        productId,
        session.user.id,
        parsed.data,
      );

    revalidateProductPaths(
      restaurantId,
      menuId,
      categoryId,
      restaurantSlug,
      productId,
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
        restaurantId,
        menuId,
        categoryId,
        productId,
        session.user.id,
        parsed.data.isActive,
      );

    revalidateProductPaths(
      restaurantId,
      menuId,
      categoryId,
      restaurantSlug,
      productId,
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
        restaurantId,
        menuId,
        categoryId,
        productId,
        session.user.id,
        parsed.data.isSoldOut,
      );

    revalidateProductPaths(
      restaurantId,
      menuId,
      categoryId,
      restaurantSlug,
      productId,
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

export async function reorderProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  input: ReorderProductInput,
): Promise<ActionResult<{ id: string; sortOrder: string }>> {
  const session = await requireSession();

  const parsed = reorderProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz sıralama bilgisi.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { sortOrder, restaurantSlug } =
      await container.productService.reorderProduct(
        restaurantId,
        menuId,
        categoryId,
        parsed.data.itemId,
        session.user.id,
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );

    revalidateProductPaths(restaurantId, menuId, categoryId, restaurantSlug);

    return {
      success: true,
      data: {
        id: parsed.data.itemId,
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

export async function deleteProductAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  productId: string,
): Promise<ActionResult<void>> {
  const session = await requireSession();

  try {
    const { restaurantSlug } = await container.productService.deleteProduct(
      restaurantId,
      menuId,
      categoryId,
      productId,
      session.user.id,
    );

    revalidateProductPaths(restaurantId, menuId, categoryId, restaurantSlug);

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
