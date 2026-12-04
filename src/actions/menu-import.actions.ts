"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  commitMenuImportSchema,
  type CommitMenuImportFormInput,
} from "@/application/validators/menu-import.schema";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

export interface CommitMenuImportResult {
  menuId: string;
  categoriesCount: number;
  productsCount: number;
}

export async function commitMenuImportAction(
  restaurantId: string,
  input: CommitMenuImportFormInput,
): Promise<ActionResult<CommitMenuImportResult>> {
  const session = await requireSession();

  const parsedRestaurantId = entityIdSchema.safeParse(restaurantId);
  if (!parsedRestaurantId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsedInput = commitMenuImportSchema.safeParse(input);
  if (!parsedInput.success) {
    return {
      success: false,
      error: "Lütfen içe aktarma taslağındaki alanları kontrol edin.",
      fieldErrors: z.flattenError(parsedInput.error).fieldErrors,
    };
  }

  try {
    const result = await container.menuImportService.commitDraft(
      parsedRestaurantId.data,
      session.user.id,
      parsedInput.data,
    );

    revalidatePath(`/dashboard/${parsedRestaurantId.data}`);
    revalidatePath(`/dashboard/${parsedRestaurantId.data}/menus`);
    revalidatePath(`/dashboard/${parsedRestaurantId.data}/menus/import`);
    revalidatePath(
      `/dashboard/${parsedRestaurantId.data}/menus/${result.menuId}`,
    );
    revalidatePath(`/qr/${result.restaurantSlug}`, "layout");
    updateTag(getPublicQrCacheTag(result.restaurantSlug));

    return {
      success: true,
      data: {
        menuId: result.menuId,
        categoriesCount: result.categoriesCount,
        productsCount: result.productsCount,
      },
    };
  } catch (error) {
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

    console.error("[commitMenuImportAction] Beklenmeyen hata:", error);
    return {
      success: false,
      error: "Menü taslağı kaydedilirken beklenmeyen bir hata oluştu.",
    };
  }
}
