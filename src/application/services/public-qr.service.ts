import type {
  AllergenKey,
  Category,
  CurrencyCode,
  DietaryNoticeKey,
  Menu,
  PriceVariation,
  Product,
  ProductTagKey,
  Restaurant,
  RestaurantBranding,
  RestaurantContacts,
  RestaurantLocation,
  WeeklyWorkingHours,
} from "@/core/domain";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";

export interface PublicRestaurantDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  currency: CurrencyCode;
  logoUrl: string | null;
  coverImageUrl: string | null;
  branding: RestaurantBranding;
  location: RestaurantLocation;
  workingHours: WeeklyWorkingHours;
  contacts: RestaurantContacts;
  wifi?: {
    ssid: string;
    password?: string;
  };
  googleReviewUrl?: string;
}

export interface PublicMenuSummaryDto {
  id: string;
  name: string;
  description: string;
  sortOrder: string;
}

export interface PublicRestaurantWelcomeData {
  restaurant: PublicRestaurantDto;
  menus: PublicMenuSummaryDto[];
}

export interface PublicProductDto {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  variations: PriceVariation[];
  allergenKeys: AllergenKey[];
  dietaryKeys: DietaryNoticeKey[];
  tagKeys: ProductTagKey[];
  isSoldOut: boolean;
  sortOrder: string;
}

export interface PublicCategoryWithProductsDto {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  sortOrder: string;
  products: PublicProductDto[];
}

export interface PublicMenuPageData {
  restaurant: PublicRestaurantDto;
  menus: PublicMenuSummaryDto[];
  activeMenu: PublicMenuSummaryDto;
  categories: PublicCategoryWithProductsDto[];
}

function toPublicRestaurantDto(restaurant: Restaurant): PublicRestaurantDto {
  const rawWifi = restaurant.guestFeatures?.wifi;
  const trimmedSsid = rawWifi?.ssid?.trim();
  const wifi =
    rawWifi?.isVisible === true && trimmedSsid
      ? {
          ssid: trimmedSsid,
          ...(rawWifi.password ? { password: rawWifi.password } : {}),
        }
      : undefined;

  const rawReviewUrl = restaurant.guestFeatures?.googleReviewUrl?.trim();
  let googleReviewUrl: string | undefined;
  if (rawReviewUrl) {
    try {
      const parsed = new URL(rawReviewUrl);
      if (parsed.protocol === "https:") {
        googleReviewUrl = rawReviewUrl;
      }
    } catch {
      googleReviewUrl = undefined;
    }
  }

  return {
    id: restaurant.id,
    name: restaurant.name,
    slug: restaurant.slug,
    description: restaurant.description,
    currency: restaurant.currency,
    logoUrl: restaurant.logo?.url ?? null,
    coverImageUrl: restaurant.coverImage?.url ?? null,
    branding: {
      primaryColor: restaurant.branding.primaryColor,
      accentColor: restaurant.branding.accentColor,
      backgroundColor: restaurant.branding.backgroundColor,
    },
    location: {
      address: restaurant.location.address,
      city: restaurant.location.city,
      district: restaurant.location.district,
      latitude: restaurant.location.latitude,
      longitude: restaurant.location.longitude,
    },
    workingHours: {
      monday: { ...restaurant.workingHours.monday },
      tuesday: { ...restaurant.workingHours.tuesday },
      wednesday: { ...restaurant.workingHours.wednesday },
      thursday: { ...restaurant.workingHours.thursday },
      friday: { ...restaurant.workingHours.friday },
      saturday: { ...restaurant.workingHours.saturday },
      sunday: { ...restaurant.workingHours.sunday },
    },
    contacts: {
      phones: [...restaurant.contacts.phones],
      email: restaurant.contacts.email,
      socialLinks: { ...restaurant.contacts.socialLinks },
    },
    ...(wifi ? { wifi } : {}),
    ...(googleReviewUrl ? { googleReviewUrl } : {}),
  };
}

function toPublicMenuSummaryDto(menu: Menu): PublicMenuSummaryDto {
  return {
    id: menu.id,
    name: menu.name,
    description: menu.description,
    sortOrder: menu.sortOrder,
  };
}

function toPublicProductDto(product: Product): PublicProductDto {
  return {
    id: product.id,
    categoryId: product.categoryId,
    name: product.name,
    description: product.description,
    price: product.price,
    imageUrl: product.image?.url ?? null,
    variations: product.variations.map((variation) => ({
      id: variation.id,
      label: variation.label,
      price: variation.price,
      isDefault: variation.isDefault,
    })),
    allergenKeys: [...product.allergenKeys],
    dietaryKeys: [...product.dietaryKeys],
    tagKeys: [...product.tagKeys],
    isSoldOut: product.isSoldOut,
    sortOrder: product.sortOrder,
  };
}

function toPublicCategoryWithProductsDto(
  category: Category,
  products: PublicProductDto[],
): PublicCategoryWithProductsDto {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    imageUrl: category.image?.url ?? null,
    sortOrder: category.sortOrder,
    products,
  };
}

export class PublicQrService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
  ) {}

  async getPublicRestaurantWelcome(
    slug: string,
  ): Promise<PublicRestaurantWelcomeData | null> {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) {
      return null;
    }

    const restaurant = await this.restaurantRepository.findBySlug(normalizedSlug);
    if (!restaurant || !restaurant.isActive) {
      return null;
    }

    const menus = await this.menuRepository.findByRestaurant(restaurant.id, {
      activeOnly: true,
    });

    const activeMenus = menus
      .filter((menu) => menu.isActive && menu.restaurantId === restaurant.id)
      .map(toPublicMenuSummaryDto);

    return {
      restaurant: toPublicRestaurantDto(restaurant),
      menus: activeMenus,
    };
  }

  async getPublicMenuDetail(
    slug: string,
    menuId: string,
  ): Promise<PublicMenuPageData | null> {
    const normalizedSlug = slug.trim().toLowerCase();
    const normalizedMenuId = menuId.trim();
    if (!normalizedSlug || !normalizedMenuId) {
      return null;
    }

    const restaurant = await this.restaurantRepository.findBySlug(normalizedSlug);
    if (!restaurant || !restaurant.isActive) {
      return null;
    }

    const menus = await this.menuRepository.findByRestaurant(restaurant.id, {
      activeOnly: true,
    });
    const activeMenus = menus.filter(
      (menu) => menu.isActive && menu.restaurantId === restaurant.id,
    );

    const targetMenu = activeMenus.find((menu) => menu.id === normalizedMenuId);
    if (!targetMenu) {
      return null;
    }

    const [rawCategories, rawProducts] = await Promise.all([
      this.categoryRepository.findByMenu(targetMenu.id, { activeOnly: true }),
      this.productRepository.findActiveByMenu(targetMenu.id),
    ]);

    const productsByCategory = new Map<string, PublicProductDto[]>();
    for (const product of rawProducts) {
      if (
        !product.isActive ||
        product.menuId !== targetMenu.id ||
        product.restaurantId !== restaurant.id
      ) {
        continue;
      }

      const existing = productsByCategory.get(product.categoryId);
      const mappedProduct = toPublicProductDto(product);
      if (existing) {
        existing.push(mappedProduct);
      } else {
        productsByCategory.set(product.categoryId, [mappedProduct]);
      }
    }

    const categories: PublicCategoryWithProductsDto[] = [];
    for (const category of rawCategories) {
      if (
        !category.isActive ||
        category.menuId !== targetMenu.id ||
        category.restaurantId !== restaurant.id
      ) {
        continue;
      }

      const products = productsByCategory.get(category.id) ?? [];
      if (products.length === 0) {
        continue;
      }

      categories.push(toPublicCategoryWithProductsDto(category, products));
    }

    return {
      restaurant: toPublicRestaurantDto(restaurant),
      menus: activeMenus.map(toPublicMenuSummaryDto),
      activeMenu: toPublicMenuSummaryDto(targetMenu),
      categories,
    };
  }
}
