"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createCategorySchema,
  reorderCategorySchema,
  toggleCategoryActiveSchema,
  updateCategorySchema,
  type CreateCategoryFormInput,
  type ReorderCategoryInput,
  type UpdateCategoryFormInput,
} from "@/application/validators/category.schema";
import type { Category } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function revalidateCategoryPaths(
  restaurantId: string,
  menuId: string,
  restaurantSlug: string,
): void {
  revalidatePath(`/dashboard/${restaurantId}/menus/${menuId}`);
  revalidatePath(`/dashboard/${restaurantId}/menus`);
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

export async function createCategoryAction(
  restaurantId: string,
  menuId: string,
  input: CreateCategoryFormInput,
): Promise<ActionResult<Category>> {
  const session = await requireSession();

  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen form alanlarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { category, restaurantSlug } =
      await container.categoryService.createCategory(
        restaurantId,
        menuId,
        session.user.id,
        parsed.data,
      );

    revalidateCategoryPaths(restaurantId, menuId, restaurantSlug);

    return {
      success: true,
      data: category,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Kategori oluşturulurken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function updateCategoryAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  input: UpdateCategoryFormInput,
): Promise<ActionResult<Category>> {
  const session = await requireSession();

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen form alanlarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { category, restaurantSlug } =
      await container.categoryService.updateCategory(
        restaurantId,
        menuId,
        categoryId,
        session.user.id,
        parsed.data,
      );

    revalidateCategoryPaths(restaurantId, menuId, restaurantSlug);

    return {
      success: true,
      data: category,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Kategori güncellenirken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function toggleCategoryActiveAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
  isActive: boolean,
): Promise<ActionResult<Category>> {
  const session = await requireSession();

  const parsed = toggleCategoryActiveSchema.safeParse({ isActive });
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz durum bilgisi.",
    };
  }

  try {
    const { category, restaurantSlug } =
      await container.categoryService.toggleCategoryActive(
        restaurantId,
        menuId,
        categoryId,
        session.user.id,
        parsed.data.isActive,
      );

    revalidateCategoryPaths(restaurantId, menuId, restaurantSlug);

    return {
      success: true,
      data: category,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Kategori durumu değiştirilirken bir hata oluştu.",
    );
  }
}

export async function reorderCategoryAction(
  restaurantId: string,
  menuId: string,
  input: ReorderCategoryInput,
): Promise<ActionResult<{ id: string; sortOrder: string }>> {
  const session = await requireSession();

  const parsed = reorderCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz sıralama bilgisi.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { sortOrder, restaurantSlug } =
      await container.categoryService.reorderCategory(
        restaurantId,
        menuId,
        parsed.data.itemId,
        session.user.id,
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );

    revalidateCategoryPaths(restaurantId, menuId, restaurantSlug);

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
      "Kategori sıralaması güncellenirken bir hata oluştu.",
    );
  }
}

export async function deleteCategoryAction(
  restaurantId: string,
  menuId: string,
  categoryId: string,
): Promise<ActionResult<void>> {
  const session = await requireSession();

  try {
    const { restaurantSlug } = await container.categoryService.deleteCategory(
      restaurantId,
      menuId,
      categoryId,
      session.user.id,
    );

    revalidateCategoryPaths(restaurantId, menuId, restaurantSlug);

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Kategori silinirken beklenmeyen bir hata oluştu.",
    );
  }
}
