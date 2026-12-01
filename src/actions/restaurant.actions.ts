"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  createInitialRestaurantSchema,
  updateRestaurantBrandingSchema,
  updateRestaurantContactsSchema,
  updateRestaurantGeneralAndBrandingSchema,
  updateRestaurantGeneralSchema,
  updateRestaurantLocationSchema,
  updateRestaurantWorkingHoursSchema,
  type CreateInitialRestaurantFormInput,
  type UpdateRestaurantSettingsPayload,
} from "@/application/validators/restaurant.schema";
import type { SlugAvailabilityResult } from "@/application/services/restaurant.service";
import type { Restaurant } from "@/core/domain";
import {
  ConflictError,
  DomainError,
  QuotaExceededError,
  ValidationError,
} from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";
import type { ActionResult } from "./types";

function validateSettingsPayload(
  payload: UpdateRestaurantSettingsPayload,
): ActionResult<UpdateRestaurantSettingsPayload> {
  if (!payload || typeof payload !== "object" || !("section" in payload)) {
    return {
      success: false,
      error: "Geçersiz ayar güncelleme isteği.",
    };
  }

  switch (payload.section) {
    case "general": {
      const parsed = updateRestaurantGeneralSchema.safeParse(payload.data);
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return { success: true, data: { section: "general", data: parsed.data } };
    }
    case "branding": {
      const parsed = updateRestaurantBrandingSchema.safeParse(payload.data);
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return {
        success: true,
        data: { section: "branding", data: parsed.data },
      };
    }
    case "generalAndBranding": {
      const parsed = updateRestaurantGeneralAndBrandingSchema.safeParse(
        payload.data,
      );
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return {
        success: true,
        data: { section: "generalAndBranding", data: parsed.data },
      };
    }
    case "location": {
      const parsed = updateRestaurantLocationSchema.safeParse(payload.data);
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return {
        success: true,
        data: { section: "location", data: parsed.data },
      };
    }
    case "workingHours": {
      const parsed = updateRestaurantWorkingHoursSchema.safeParse(payload.data);
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return {
        success: true,
        data: { section: "workingHours", data: parsed.data },
      };
    }
    case "contacts": {
      const parsed = updateRestaurantContactsSchema.safeParse(payload.data);
      if (!parsed.success) {
        return {
          success: false,
          error: "Lütfen form alanlarını kontrol edin.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        };
      }
      return {
        success: true,
        data: { section: "contacts", data: parsed.data },
      };
    }
    default:
      return {
        success: false,
        error: "Desteklenmeyen ayar bölümü.",
      };
  }
}

export async function createInitialRestaurantAction(
  input: CreateInitialRestaurantFormInput,
): Promise<ActionResult<Restaurant>> {
  const session = await requireSession();

  const parsed = createInitialRestaurantSchema.safeParse(input);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      success: false,
      error: "Lütfen form alanlarını kontrol edin.",
      fieldErrors: flattened.fieldErrors,
    };
  }

  try {
    const restaurant = await container.restaurantService.createRestaurant(
      session.user.id,
      parsed.data,
    );

    revalidatePath("/dashboard", "layout");
    revalidatePath("/onboarding");
    revalidatePath(`/qr/${restaurant.slug}`, "layout");
    updateTag(getPublicQrCacheTag(restaurant.slug));

    return {
      success: true,
      data: restaurant,
    };
  } catch (error) {
    if (error instanceof ConflictError) {
      return {
        success: false,
        error: error.message,
        fieldErrors: {
          slug: [error.message],
        },
      };
    }

    if (error instanceof QuotaExceededError) {
      return {
        success: false,
        error: error.message,
      };
    }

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
      error:
        "Restoran oluşturulurken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
    };
  }
}

export async function checkSlugAvailabilityAction(
  slug: string,
  excludeRestaurantId?: string,
): Promise<ActionResult<SlugAvailabilityResult>> {
  await requireSession();

  try {
    const result = await container.restaurantService.checkSlugAvailability(
      slug,
      excludeRestaurantId,
    );
    return {
      success: true,
      data: result,
    };
  } catch {
    return {
      success: false,
      error: "Adres müsaitliği kontrol edilemedi.",
    };
  }
}

export async function updateRestaurantSettingsAction(
  restaurantId: string,
  payload: UpdateRestaurantSettingsPayload,
): Promise<ActionResult<Restaurant>> {
  const session = await requireSession();

  const validated = validateSettingsPayload(payload);
  if (!validated.success) {
    return validated;
  }

  try {
    const { restaurant, previousSlug } =
      await container.restaurantService.updateRestaurant(
        restaurantId,
        session.user.id,
        validated.data,
      );

    revalidatePath("/dashboard", "layout");
    revalidatePath(`/dashboard/${restaurantId}`, "layout");
    revalidatePath(`/qr/${restaurant.slug}`, "layout");
    updateTag(getPublicQrCacheTag(restaurant.slug));
    if (previousSlug) {
      revalidatePath(`/qr/${previousSlug}`, "layout");
      updateTag(getPublicQrCacheTag(previousSlug));
    }

    return {
      success: true,
      data: restaurant,
    };
  } catch (error) {
    if (error instanceof ConflictError) {
      return {
        success: false,
        error: error.message,
        fieldErrors: {
          slug: [error.message],
        },
      };
    }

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
      error:
        "Restoran ayarları güncellenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
    };
  }
}
