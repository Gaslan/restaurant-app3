"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { entityIdSchema } from "@/application/validators/restaurant.schema";
import {
  saveManualTranslationsSchema,
  toggleLocalePublishSchema,
  type SaveManualTranslationsInput,
  type ToggleLocalePublishInput,
} from "@/application/validators/translation.schema";
import type { LocaleCode } from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function handleTranslationActionError<T>(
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

export async function saveManualTranslationsAction(
  restaurantId: string,
  input: SaveManualTranslationsInput,
): Promise<ActionResult<{ updatedCount: number }>> {
  const session = await requireSession();

  const parsedId = entityIdSchema.safeParse(restaurantId);
  if (!parsedId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = saveManualTranslationsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen çeviri alanlarını kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { updatedCount, restaurantSlug } =
      await container.translationService.saveManualTranslations(
        parsedId.data,
        session.user.id,
        parsed.data,
      );

    revalidatePath(`/dashboard/${parsedId.data}/translations`);
    revalidatePath(`/qr/${restaurantSlug}`, "layout");
    updateTag(getPublicQrCacheTag(restaurantSlug));

    return {
      success: true,
      data: { updatedCount },
    };
  } catch (error) {
    return handleTranslationActionError(
      error,
      "Çeviriler kaydedilirken beklenmeyen bir hata oluştu.",
    );
  }
}

export async function toggleLocalePublishAction(
  restaurantId: string,
  input: ToggleLocalePublishInput,
): Promise<ActionResult<{ enabledLocales: LocaleCode[] }>> {
  const session = await requireSession();

  const parsedId = entityIdSchema.safeParse(restaurantId);
  if (!parsedId.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği.",
    };
  }

  const parsed = toggleLocalePublishSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Lütfen yayınlama parametrelerini kontrol edin.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { enabledLocales, restaurantSlug } =
      await container.translationService.toggleLocalePublish(
        parsedId.data,
        session.user.id,
        parsed.data.targetLocale,
        parsed.data.isPublished,
      );

    revalidatePath(`/dashboard/${parsedId.data}/translations`);
    revalidatePath(`/qr/${restaurantSlug}`, "layout");
    updateTag(getPublicQrCacheTag(restaurantSlug));

    return {
      success: true,
      data: { enabledLocales },
    };
  } catch (error) {
    return handleTranslationActionError(
      error,
      "Dil yayın durumu güncellenirken beklenmeyen bir hata oluştu.",
    );
  }
}
