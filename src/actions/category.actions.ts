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
import { entityIdSchema } from "@/application/validators/restaurant.schema";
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
  categoryId?: string,
): void {
  revalidatePath(`/dashboard/${restaurantId}/menus/${menuId}`);
  revalidatePath(`/dashboard/${restaurantId}/menus`);
  if (categoryId) {
    revalidatePath(
      `/dashboard/${restaurantId}/menus/${menuId}/categories/${categoryId}`,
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

export async function createCategoryAction(
  restaurantId: string,
  menuId: string,
  input: CreateCategoryFormInput,
): Promise<ActionResult<Category>> {
  const session = await requireSession();

  const parsedIds = z
    .object({ restaurantId: entityIdSchema, menuId: entityIdSchema })
    .safeParse({ restaurantId, menuId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran veya menü kimliği.",
    };
  }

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
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        session.user.id,
        parsed.data,
      );

    revalidateCategoryPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
      category.id,
    );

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
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        session.user.id,
        parsed.data,
      );

    revalidateCategoryPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
      parsedIds.data.categoryId,
    );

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
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedIds.data.categoryId,
        session.user.id,
        parsed.data.isActive,
      );

    revalidateCategoryPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
      parsedIds.data.categoryId,
    );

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

  const parsedIds = z
    .object({ restaurantId: entityIdSchema, menuId: entityIdSchema })
    .safeParse({ restaurantId, menuId });
  if (!parsedIds.success) {
    return {
      success: false,
      error: "Geçersiz restoran veya menü kimliği.",
    };
  }

  const parsed = reorderCategorySchema.safeParse(input);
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
      error: "Geçersiz kategori kimliği.",
    };
  }

  try {
    const { sortOrder, restaurantSlug } =
      await container.categoryService.reorderCategory(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        parsedItemId.data,
        session.user.id,
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );

    revalidateCategoryPaths(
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

  try {
    const { restaurantSlug } = await container.categoryService.deleteCategory(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      parsedIds.data.categoryId,
      session.user.id,
    );

    revalidateCategoryPaths(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      restaurantSlug,
      parsedIds.data.categoryId,
    );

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
