"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createInitialRestaurantSchema,
  type CreateInitialRestaurantFormInput,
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
import type { ActionResult } from "./types";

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
): Promise<ActionResult<SlugAvailabilityResult>> {
  await requireSession();

  try {
    const result =
      await container.restaurantService.checkSlugAvailability(slug);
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
