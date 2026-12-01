"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createMenuSchema,
  reorderSchema,
  toggleMenuActiveSchema,
  updateMenuSchema,
  type CreateMenuFormInput,
  type ReorderInput,
  type UpdateMenuFormInput,
} from "@/application/validators/menu.schema";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import type { Menu } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function revalidateMenuPaths(
  restaurantId: string,
  restaurantSlug: string,
  menuId?: string,
): void {
  revalidatePath(`/dashboard/${restaurantId}`);
  revalidatePath(`/dashboard/${restaurantId}/menus`);
  if (menuId) {
    revalidatePath(`/dashboard/${restaurantId}/menus/${menuId}`);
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

export async function createMenuAction(
  restaurantId: string,
  input: CreateMenuFormInput,
): Promise<ActionResult<Menu>> {
  const session = await requireSession();

  const parsedRestaurantId = entityIdSchema.safeParse(restaurantId);
  if (!parsedRestaurantId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = createMenuSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen form alanlarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { menu, restaurantSlug } = await container.menuService.createMenu(
      parsedRestaurantId.data,
      session.user.id,
      parsed.data,
    );

    revalidateMenuPaths(parsedRestaurantId.data, restaurantSlug, menu.id);

    return {
      success: true,
      data: menu,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Menü oluşturulurken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function updateMenuAction(
  restaurantId: string,
  menuId: string,
  input: UpdateMenuFormInput,
): Promise<ActionResult<Menu>> {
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

  const parsed = updateMenuSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen form alanlarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { menu, restaurantSlug } = await container.menuService.updateMenu(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      session.user.id,
      parsed.data,
    );

    revalidateMenuPaths(
      parsedIds.data.restaurantId,
      restaurantSlug,
      parsedIds.data.menuId,
    );

    return {
      success: true,
      data: menu,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Menü güncellenirken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function toggleMenuActiveAction(
  restaurantId: string,
  menuId: string,
  isActive: boolean,
): Promise<ActionResult<Menu>> {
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

  const parsed = toggleMenuActiveSchema.safeParse({ isActive });
  if (!parsed.success) {
    return {
      success: false,
      error: "Geçersiz durum bilgisi.",
    };
  }

  try {
    const { menu, restaurantSlug } =
      await container.menuService.toggleMenuActive(
        parsedIds.data.restaurantId,
        parsedIds.data.menuId,
        session.user.id,
        parsed.data.isActive,
      );

    revalidateMenuPaths(
      parsedIds.data.restaurantId,
      restaurantSlug,
      parsedIds.data.menuId,
    );

    return {
      success: true,
      data: menu,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Menü durumu değiştirilirken bir hata oluştu.",
    );
  }
}

export async function reorderMenuAction(
  restaurantId: string,
  input: ReorderInput,
): Promise<ActionResult<{ id: string; sortOrder: string }>> {
  const session = await requireSession();

  const parsedRestaurantId = entityIdSchema.safeParse(restaurantId);
  if (!parsedRestaurantId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = reorderSchema.safeParse(input);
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
      error: "Geçersiz menü kimliği.",
    };
  }

  try {
    const { sortOrder, restaurantSlug } =
      await container.menuService.reorderMenu(
        parsedRestaurantId.data,
        parsedItemId.data,
        session.user.id,
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );

    revalidateMenuPaths(parsedRestaurantId.data, restaurantSlug);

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
      "Menü sıralaması güncellenirken bir hata oluştu.",
    );
  }
}

export async function deleteMenuAction(
  restaurantId: string,
  menuId: string,
): Promise<ActionResult<void>> {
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

  try {
    const { restaurantSlug } = await container.menuService.deleteMenu(
      parsedIds.data.restaurantId,
      parsedIds.data.menuId,
      session.user.id,
    );

    revalidateMenuPaths(
      parsedIds.data.restaurantId,
      restaurantSlug,
      parsedIds.data.menuId,
    );

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Menü silinirken beklenmeyen bir hata oluştu.",
    );
  }
}
