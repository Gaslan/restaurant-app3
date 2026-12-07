import {
  SUPPORTED_LOCALES,
  isLocaleCode,
  type AllergenKey,
  type Category,
  type CurrencyCode,
  type DietaryNoticeKey,
  type LocaleCode,
  type Menu,
  type PriceVariation,
  type Product,
  type ProductOptionGroup,
  type ProductTagKey,
  type Restaurant,
  type RestaurantBranding,
  type RestaurantContacts,
  type RestaurantLocation,
  type TextDirection,
  type WeeklyWorkingHours,
} from "@/core/domain";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import {
  resolveLocalizedString,
  resolveLocalizedText,
} from "@/lib/i18n/qr-locales";

export interface PublicRestaurantDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  currency: CurrencyCode;
  activeLocale: LocaleCode;
  enabledLocales: LocaleCode[];
  dir: TextDirection;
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
  originalName?: string;
  description: string;
  price: number;
  imageUrl: string | null;
  variations: PriceVariation[];
  optionGroups?: ProductOptionGroup[];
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

function normalizePublicEnabledLocales(
  rawLocales: readonly LocaleCode[] | undefined,
): LocaleCode[] {
  const result: LocaleCode[] = ["tr"];
  const seen = new Set<LocaleCode>(["tr"]);

  if (Array.isArray(rawLocales)) {
    for (const locale of rawLocales) {
      if (isLocaleCode(locale) && !seen.has(locale)) {
        seen.add(locale);
        result.push(locale);
      }
    }
  }

  return result;
}

function resolvePublicActiveLocale(
  requestedLocale: string | undefined,
  enabledLocales: readonly LocaleCode[],
): LocaleCode {
  if (
    typeof requestedLocale === "string" &&
    isLocaleCode(requestedLocale) &&
    enabledLocales.includes(requestedLocale)
  ) {
    return requestedLocale;
  }
  return "tr";
}

function toPublicRestaurantDto(
  restaurant: Restaurant,
  activeLocale: LocaleCode,
  enabledLocales: LocaleCode[],
): PublicRestaurantDto {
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

  const localizedDescription = resolveLocalizedText(
    restaurant.description,
    restaurant.translations,
    activeLocale,
    "description",
  );

  return {
    id: restaurant.id,
    name: restaurant.name,
    slug: restaurant.slug,
    description: localizedDescription,
    currency: restaurant.currency,
    activeLocale,
    enabledLocales,
    dir: SUPPORTED_LOCALES[activeLocale].dir,
    logoUrl: restaurant.logo?.url ?? null,
    coverImageUrl: restaurant.coverImage?.url ?? null,
    branding: {
      primaryColor: restaurant.branding.primaryColor,
      accentColor: restaurant.branding.accentColor,
      backgroundColor: restaurant.branding.backgroundColor,
      coverImageDisplayMode: restaurant.branding.coverImageDisplayMode,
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

function toPublicMenuSummaryDto(
  menu: Menu,
  activeLocale: LocaleCode,
): PublicMenuSummaryDto {
  return {
    id: menu.id,
    name: resolveLocalizedText(menu.name, menu.translations, activeLocale, "name"),
    description: resolveLocalizedText(
      menu.description,
      menu.translations,
      activeLocale,
      "description",
    ),
    sortOrder: menu.sortOrder,
  };
}

function toPublicProductDto(
  product: Product,
  activeLocale: LocaleCode,
): PublicProductDto {
  const localeFields =
    activeLocale === "tr" ? undefined : product.translations?.[activeLocale];

  const localizedOptionGroups =
    product.optionGroups && product.optionGroups.length > 0
      ? product.optionGroups.map((group) => ({
          id: group.id,
          name: resolveLocalizedString(
            group.name,
            localeFields?.optionGroupNames?.[group.id],
          ),
          selectionType: group.selectionType,
          required: group.required,
          ...(group.minSelect !== undefined
            ? { minSelect: group.minSelect }
            : {}),
          ...(group.maxSelect !== undefined
            ? { maxSelect: group.maxSelect }
            : {}),
          options: group.options.map((option) => ({
            id: option.id,
            label: resolveLocalizedString(
              option.label,
              localeFields?.optionItemNames?.[option.id],
            ),
            priceDelta: option.priceDelta,
            ...(option.isDefault !== undefined
              ? { isDefault: option.isDefault }
              : {}),
          })),
        }))
      : undefined;

  return {
    id: product.id,
    categoryId: product.categoryId,
    name: resolveLocalizedText(
      product.name,
      product.translations,
      activeLocale,
      "name",
    ),
    originalName: product.name,
    description: resolveLocalizedText(
      product.description,
      product.translations,
      activeLocale,
      "description",
    ),
    price: product.price,
    imageUrl: product.image?.url ?? null,
    variations: product.variations.map((variation) => ({
      id: variation.id,
      label: resolveLocalizedString(
        variation.label,
        localeFields?.variationLabels?.[variation.id],
      ),
      price: variation.price,
      isDefault: variation.isDefault,
    })),
    ...(localizedOptionGroups ? { optionGroups: localizedOptionGroups } : {}),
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
  activeLocale: LocaleCode,
): PublicCategoryWithProductsDto {
  return {
    id: category.id,
    name: resolveLocalizedText(
      category.name,
      category.translations,
      activeLocale,
      "name",
    ),
    description: resolveLocalizedText(
      category.description,
      category.translations,
      activeLocale,
      "description",
    ),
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
    requestedLocale?: string,
  ): Promise<PublicRestaurantWelcomeData | null> {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) {
      return null;
    }

    const restaurant = await this.restaurantRepository.findBySlug(normalizedSlug);
    if (!restaurant || !restaurant.isActive) {
      return null;
    }

    const enabledLocales = normalizePublicEnabledLocales(
      restaurant.enabledLocales,
    );
    const activeLocale = resolvePublicActiveLocale(
      requestedLocale,
      enabledLocales,
    );

    const menus = await this.menuRepository.findByRestaurant(restaurant.id, {
      activeOnly: true,
    });

    const activeMenus = menus
      .filter((menu) => menu.isActive && menu.restaurantId === restaurant.id)
      .map((menu) => toPublicMenuSummaryDto(menu, activeLocale));

    return {
      restaurant: toPublicRestaurantDto(
        restaurant,
        activeLocale,
        enabledLocales,
      ),
      menus: activeMenus,
    };
  }

  async getPublicMenuDetail(
    slug: string,
    menuId: string,
    requestedLocale?: string,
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

    const enabledLocales = normalizePublicEnabledLocales(
      restaurant.enabledLocales,
    );
    const activeLocale = resolvePublicActiveLocale(
      requestedLocale,
      enabledLocales,
    );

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
      const mappedProduct = toPublicProductDto(product, activeLocale);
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

      categories.push(
        toPublicCategoryWithProductsDto(category, products, activeLocale),
      );
    }

    return {
      restaurant: toPublicRestaurantDto(
        restaurant,
        activeLocale,
        enabledLocales,
      ),
      menus: activeMenus.map((menu) =>
        toPublicMenuSummaryDto(menu, activeLocale),
      ),
      activeMenu: toPublicMenuSummaryDto(targetMenu, activeLocale),
      categories,
    };
  }
}
