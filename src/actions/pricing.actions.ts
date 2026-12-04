"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  bulkPriceUpdateSchema,
  toBulkPriceOverrides,
  toBulkPriceRuleInput,
  type BulkPriceUpdateFormInput,
} from "@/application/validators/pricing.schema";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import type { BulkPricePreviewResult } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function handlePricingActionError<T>(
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

export async function previewBulkPriceUpdateAction(
  restaurantId: string,
  input: BulkPriceUpdateFormInput,
): Promise<ActionResult<BulkPricePreviewResult>> {
  const session = await requireSession();

  const parsedId = entityIdSchema.safeParse(restaurantId);
  if (!parsedId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = bulkPriceUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen fiyat güncelleme kurallarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const preview = await container.bulkPricingService.previewBulkPriceUpdate(
      parsedId.data,
      session.user.id,
      toBulkPriceRuleInput(parsed.data),
    );

    return {
      success: true,
      data: preview,
    };
  } catch (error) {
    return handlePricingActionError(
      error,
      "Fiyat önizlemesi hesaplanırken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function applyBulkPriceUpdateAction(
  restaurantId: string,
  input: BulkPriceUpdateFormInput,
): Promise<ActionResult<{ updatedCount: number }>> {
  const session = await requireSession();

  const parsedId = entityIdSchema.safeParse(restaurantId);
  if (!parsedId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = bulkPriceUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen fiyat güncelleme kurallarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { updatedCount, restaurantSlug } =
      await container.bulkPricingService.applyBulkPriceUpdate(
        parsedId.data,
        session.user.id,
        toBulkPriceRuleInput(parsed.data),
        toBulkPriceOverrides(parsed.data),
      );

    revalidatePath(`/dashboard/${parsedId.data}`, "layout");
    revalidatePath(`/qr/${restaurantSlug}`, "layout");
    updateTag(getPublicQrCacheTag(restaurantSlug));

    return {
      success: true,
      data: { updatedCount },
    };
  } catch (error) {
    return handlePricingActionError(
      error,
      "Toplu fiyat güncellemesi uygulanırken beklenmeyen bir hata oluştu.",
    );
  }
}
