import { z } from "zod";
import {
  DEFAULT_RESTAURANT_BRANDING,
  DEFAULT_RESTAURANT_CONTACTS,
  DEFAULT_RESTAURANT_LOCATION,
  DEFAULT_WEEKLY_WORKING_HOURS,
  type Restaurant,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type { IRestaurantRepository } from "@/core/repositories";
import {
  createInitialRestaurantSchema,
  restaurantSlugSchema,
  type CreateInitialRestaurantFormInput,
} from "../validators/restaurant.schema";
import type { SubscriptionService } from "./subscription.service";

export interface SlugAvailabilityResult {
  available: boolean;
  normalizedSlug: string;
  reason?: string;
}

export class RestaurantService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async getUserRestaurants(userId: string): Promise<Restaurant[]> {
    return this.restaurantRepository.findAllByOwner(userId);
  }

  async getOwnedRestaurant(
    restaurantId: string,
    userId: string,
  ): Promise<Restaurant> {
    const restaurant = await this.restaurantRepository.findById(restaurantId);
    if (!restaurant) {
      throw new NotFoundError("Restoran bulunamadı.");
    }
    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError("Bu restorana erişim yetkiniz bulunmuyor.");
    }
    return restaurant;
  }

  async checkSlugAvailability(
    slug: string,
    excludeRestaurantId?: string,
  ): Promise<SlugAvailabilityResult> {
    const parsed = restaurantSlugSchema.safeParse(slug);
    if (!parsed.success) {
      const normalized = slug.trim().toLowerCase();
      return {
        available: false,
        normalizedSlug: normalized,
        reason: parsed.error.issues[0]?.message ?? "Geçersiz web adresi.",
      };
    }

    const available = await this.restaurantRepository.isSlugAvailable(
      parsed.data,
      excludeRestaurantId,
    );

    return {
      available,
      normalizedSlug: parsed.data,
      reason: available
        ? undefined
        : "Bu menü web adresi (slug) zaten kullanılıyor.",
    };
  }

  async createRestaurant(
    userId: string,
    input: CreateInitialRestaurantFormInput,
  ): Promise<Restaurant> {
    const parsed = createInitialRestaurantSchema.safeParse(input);
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      throw new ValidationError(
        "Lütfen form alanlarını kontrol edin.",
        flattened.fieldErrors,
      );
    }

    await this.subscriptionService.assertCanCreateRestaurant(userId);

    const { name, slug, currency, slogan } = parsed.data;

    return this.restaurantRepository.create({
      ownerId: userId,
      name,
      slug,
      currency,
      description: slogan ?? "",
      branding: { ...DEFAULT_RESTAURANT_BRANDING },
      location: { ...DEFAULT_RESTAURANT_LOCATION },
      workingHours: { ...DEFAULT_WEEKLY_WORKING_HOURS },
      contacts: {
        phones: [...DEFAULT_RESTAURANT_CONTACTS.phones],
        socialLinks: { ...DEFAULT_RESTAURANT_CONTACTS.socialLinks },
      },
      isActive: true,
    });
  }
}
