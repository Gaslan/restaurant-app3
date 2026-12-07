import { z } from "zod";
import {
  DAYS_OF_WEEK,
  DEFAULT_RESTAURANT_BRANDING,
  DEFAULT_RESTAURANT_CONTACTS,
  DEFAULT_RESTAURANT_LOCATION,
  DEFAULT_WEEKLY_WORKING_HOURS,
  type Restaurant,
  type UpdateRestaurantInput,
  type WeeklyWorkingHours,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type {
  IAnalyticsRepository,
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type { IStorageService } from "@/core/services/storage.service";
import {
  assertImageAssetBelongsToRestaurant,
  createInitialRestaurantSchema,
  isOwnedCloudinaryPublicId,
  restaurantSlugSchema,
  updateRestaurantBrandingSchema,
  updateRestaurantContactsSchema,
  updateRestaurantGeneralAndBrandingSchema,
  updateRestaurantGeneralSchema,
  updateRestaurantGuestFeaturesSchema,
  updateRestaurantLocationSchema,
  updateRestaurantWorkingHoursSchema,
  type CreateInitialRestaurantFormInput,
  type UpdateRestaurantSettingsPayload,
  type UpdateRestaurantWorkingHoursInput,
} from "../validators/restaurant.schema";
import type { SubscriptionService } from "./subscription.service";

export interface SlugAvailabilityResult {
  available: boolean;
  normalizedSlug: string;
  reason?: string;
}

export interface UpdateRestaurantResult {
  restaurant: Restaurant;
  previousSlug: string | null;
}

export interface DeleteRestaurantResult {
  deletedSlug: string;
  remainingRestaurants: Restaurant[];
}

function mapWorkingHoursInputToDomain(
  input: UpdateRestaurantWorkingHoursInput,
): WeeklyWorkingHours {
  const result = {} as WeeklyWorkingHours;
  for (const day of DAYS_OF_WEEK) {
    const entry = input[day];
    result[day] = {
      isOpen: !entry.isClosed,
      openTime: entry.openTime,
      closeTime: entry.closeTime,
    };
  }
  return result;
}

export function buildRestaurantUpdateInput(
  payload: UpdateRestaurantSettingsPayload,
): UpdateRestaurantInput {
  switch (payload.section) {
    case "general": {
      const parsed = updateRestaurantGeneralSchema.safeParse(payload.data);
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.slogan,
        currency: parsed.data.currency,
        isActive: parsed.data.isActive,
      };
    }

    case "branding": {
      const parsed = updateRestaurantBrandingSchema.safeParse(payload.data);
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        logo: parsed.data.logo,
        coverImage: parsed.data.coverImage,
        branding: {
          primaryColor: parsed.data.primaryColor,
          accentColor: parsed.data.accentColor,
          backgroundColor: parsed.data.backgroundColor,
          coverImageDisplayMode: parsed.data.coverImageDisplayMode,
        },
      };
    }

    case "generalAndBranding": {
      const parsed = updateRestaurantGeneralAndBrandingSchema.safeParse(
        payload.data,
      );
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.slogan,
        currency: parsed.data.currency,
        isActive: parsed.data.isActive,
        logo: parsed.data.logo,
        coverImage: parsed.data.coverImage,
        branding: {
          primaryColor: parsed.data.primaryColor,
          accentColor: parsed.data.accentColor,
          backgroundColor: parsed.data.backgroundColor,
          coverImageDisplayMode: parsed.data.coverImageDisplayMode,
        },
      };
    }

    case "location": {
      const parsed = updateRestaurantLocationSchema.safeParse(payload.data);
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        location: {
          address: parsed.data.address,
          city: parsed.data.city,
          district: parsed.data.district,
          latitude: parsed.data.latitude,
          longitude: parsed.data.longitude,
        },
      };
    }

    case "workingHours": {
      const parsed = updateRestaurantWorkingHoursSchema.safeParse(payload.data);
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        workingHours: mapWorkingHoursInputToDomain(parsed.data),
      };
    }

    case "contacts": {
      const parsed = updateRestaurantContactsSchema.safeParse(payload.data);
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        contacts: {
          phones: parsed.data.phones,
          ...(parsed.data.email ? { email: parsed.data.email } : {}),
          socialLinks: parsed.data.socialLinks,
        },
        ...(parsed.data.guestFeatures !== undefined
          ? { guestFeatures: parsed.data.guestFeatures }
          : {}),
      };
    }

    case "guestFeatures": {
      const parsed = updateRestaurantGuestFeaturesSchema.safeParse(
        payload.data,
      );
      if (!parsed.success) {
        throw new ValidationError(
          "Lütfen form alanlarını kontrol edin.",
          z.flattenError(parsed.error).fieldErrors,
        );
      }
      return {
        guestFeatures: parsed.data,
      };
    }
  }
}

export class RestaurantService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly subscriptionService: SubscriptionService,
    private readonly storageService: IStorageService,
    private readonly analyticsRepository: IAnalyticsRepository,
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
    userId: string,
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

    let safeExcludeId: string | undefined;
    if (excludeRestaurantId) {
      const excluded =
        await this.restaurantRepository.findById(excludeRestaurantId);
      if (excluded && excluded.ownerId === userId) {
        safeExcludeId = excludeRestaurantId;
      }
    }

    const available = await this.restaurantRepository.isSlugAvailable(
      parsed.data,
      safeExcludeId,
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

  async updateRestaurant(
    restaurantId: string,
    userId: string,
    payload: UpdateRestaurantSettingsPayload,
  ): Promise<UpdateRestaurantResult> {
    const existing = await this.getOwnedRestaurant(restaurantId, userId);
    const repoInput = buildRestaurantUpdateInput(payload);

    assertImageAssetBelongsToRestaurant(repoInput.logo, restaurantId, "logos");
    if (repoInput.coverImage !== undefined) {
      assertImageAssetBelongsToRestaurant(
        repoInput.coverImage,
        restaurantId,
        "covers",
      );
    }

    const updated = await this.restaurantRepository.update(
      restaurantId,
      userId,
      repoInput,
    );

    if (
      repoInput.logo !== undefined &&
      existing.logo?.publicId &&
      existing.logo.publicId !== updated.logo?.publicId &&
      isOwnedCloudinaryPublicId(existing.logo.publicId, restaurantId)
    ) {
      try {
        await this.storageService.deleteImage(existing.logo.publicId);
      } catch (cleanupError) {
        console.error(
          "[RestaurantService] Eski logo silinemedi:",
          cleanupError,
        );
      }
    }

    if (
      repoInput.coverImage !== undefined &&
      existing.coverImage?.publicId &&
      existing.coverImage.publicId !== updated.coverImage?.publicId &&
      isOwnedCloudinaryPublicId(existing.coverImage.publicId, restaurantId)
    ) {
      try {
        await this.storageService.deleteImage(existing.coverImage.publicId);
      } catch (cleanupError) {
        console.error(
          "[RestaurantService] Eski arka plan görseli silinemedi:",
          cleanupError,
        );
      }
    }

    return {
      restaurant: updated,
      previousSlug: existing.slug !== updated.slug ? existing.slug : null,
    };
  }

  /**
   * Restoranı ve altındaki tüm menü, kategori, ürün, Cloudinary görselleri ve slug kilidini kademeli olarak siler.
   */
  async deleteRestaurant(
    restaurantId: string,
    userId: string,
  ): Promise<DeleteRestaurantResult> {
    const restaurant = await this.getOwnedRestaurant(restaurantId, userId);

    const menus = await this.menuRepository.findByRestaurant(restaurant.id);
    const categories = (
      await Promise.all(
        menus.map((menu) => this.categoryRepository.findByMenu(menu.id)),
      )
    ).flat();
    const products = (
      await Promise.all(
        categories.map((category) =>
          this.productRepository.findByCategory(category.id),
        ),
      )
    ).flat();

    const publicIds = Array.from(
      new Set(
        [
          restaurant.logo?.publicId,
          restaurant.coverImage?.publicId,
          ...categories.map((category) => category.image?.publicId),
          ...products.map((product) => product.image?.publicId),
        ].filter(
          (id): id is string =>
            Boolean(id) && isOwnedCloudinaryPublicId(id as string, restaurant.id),
        ),
      ),
    );

    if (publicIds.length > 0) {
      const cleanupResults = await Promise.allSettled(
        publicIds.map((publicId) => this.storageService.deleteImage(publicId)),
      );
      for (const result of cleanupResults) {
        if (result.status === "rejected") {
          console.error(
            "[RestaurantService] Cloudinary görseli silinemedi:",
            result.reason,
          );
        }
      }
    }

    if (products.length > 0) {
      await Promise.all(
        products.map((product) =>
          this.productRepository.delete(product.id, userId),
        ),
      );
    }

    if (categories.length > 0) {
      await Promise.all(
        categories.map((category) =>
          this.categoryRepository.delete(category.id, userId),
        ),
      );
    }

    if (menus.length > 0) {
      await Promise.all(
        menus.map((menu) => this.menuRepository.delete(menu.id, userId)),
      );
    }

    await this.analyticsRepository.deleteByRestaurant(restaurant.id);

    await this.restaurantRepository.delete(restaurant.id, userId);

    const remainingRestaurants =
      await this.restaurantRepository.findAllByOwner(userId);

    return {
      deletedSlug: restaurant.slug,
      remainingRestaurants,
    };
  }
}
