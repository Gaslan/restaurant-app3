import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import {
  DAYS_OF_WEEK,
  DEFAULT_RESTAURANT_BRANDING,
  DEFAULT_RESTAURANT_CONTACTS,
  DEFAULT_RESTAURANT_LOCATION,
  DEFAULT_WEEKLY_WORKING_HOURS,
  PLAN_LIMITS,
  isAllergenKey,
  isCoverImageDisplayMode,
  isCurrencyCode,
  isDietaryNoticeKey,
  isLocaleCode,
  isProductTagKey,
  type Category,
  type DailyWorkingHours,
  type ImageAsset,
  type LocaleCode,
  type LocalizedTextFields,
  type Menu,
  type PlanCode,
  type PriceVariation,
  type Product,
  type ProductLocalizedFields,
  type ProductOptionGroup,
  type ProductOptionItem,
  type QrDailyStat,
  type Restaurant,
  type RestaurantBranding,
  type RestaurantContacts,
  type RestaurantGuestFeatures,
  type RestaurantLocation,
  type RestaurantSocialLinks,
  type RestaurantWifi,
  type Subscription,
  type SubscriptionStatus,
  type TranslationMap,
  type WeeklyWorkingHours,
} from "@/core/domain";

const FORBIDDEN_MAP_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isTimestampLike(value: unknown): value is { toDate: () => Date } {
  return (
    isRecord(value) &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  );
}

export function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (isTimestampLike(value)) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (typeof value === "number" || typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(0);
}

export function toNullableDate(value: unknown): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  return toDate(value);
}

function cleanValue(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value instanceof Date || value instanceof Timestamp) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => cleanValue(item))
      .filter((item) => item !== undefined);
  }
  if (isRecord(value)) {
    return stripUndefined(value);
  }
  return value;
}

/**
 * Firestore `undefined` alan değerlerini kabul etmediği için
 * yazma öncesinde tüm `undefined` özellikleri temizler.
 */
export function stripUndefined<T extends Record<string, unknown>>(
  obj: T,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    const cleaned = cleanValue(value);
    if (cleaned !== undefined) {
      result[key] = cleaned;
    }
  }
  return result;
}

function mapImageAsset(value: unknown): ImageAsset | null {
  if (!isRecord(value)) {
    return null;
  }
  const url = asString(value.url);
  const publicId = asString(value.publicId);
  if (!url || !publicId) {
    return null;
  }
  return { url, publicId };
}

export function normalizeEnabledLocales(value: unknown): LocaleCode[] {
  const result: LocaleCode[] = ["tr"];
  const seen = new Set<LocaleCode>(["tr"]);

  if (Array.isArray(value)) {
    for (const item of value) {
      if (isLocaleCode(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
  }

  return result;
}

function mapStringRecord(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const mapped: Record<string, string> = {};
  let hasEntries = false;

  for (const [key, rawVal] of Object.entries(value)) {
    if (FORBIDDEN_MAP_KEYS.has(key) || typeof rawVal !== "string") {
      continue;
    }
    const trimmed = rawVal.trim();
    if (trimmed.length > 0) {
      mapped[key] = trimmed;
      hasEntries = true;
    }
  }

  return hasEntries ? mapped : undefined;
}

function mapTranslations(value: unknown): TranslationMap | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const translations: TranslationMap = {};
  let hasEntries = false;

  for (const [locale, rawFields] of Object.entries(value)) {
    if (!isLocaleCode(locale) || !isRecord(rawFields)) {
      continue;
    }
    const fields: LocalizedTextFields = {};
    if (typeof rawFields.name === "string" && rawFields.name.trim().length > 0) {
      fields.name = rawFields.name.trim();
    }
    if (
      typeof rawFields.description === "string" &&
      rawFields.description.trim().length > 0
    ) {
      fields.description = rawFields.description.trim();
    } else if (
      typeof rawFields.slogan === "string" &&
      rawFields.slogan.trim().length > 0
    ) {
      fields.description = rawFields.slogan.trim();
    }
    if (fields.name !== undefined || fields.description !== undefined) {
      translations[locale] = fields;
      hasEntries = true;
    }
  }

  return hasEntries ? translations : undefined;
}

function mapProductTranslations(
  value: unknown,
): TranslationMap<ProductLocalizedFields> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const translations: TranslationMap<ProductLocalizedFields> = {};
  let hasEntries = false;

  for (const [locale, rawFields] of Object.entries(value)) {
    if (!isLocaleCode(locale) || !isRecord(rawFields)) {
      continue;
    }

    const fields: ProductLocalizedFields = {};
    if (typeof rawFields.name === "string" && rawFields.name.trim().length > 0) {
      fields.name = rawFields.name.trim();
    }
    if (
      typeof rawFields.description === "string" &&
      rawFields.description.trim().length > 0
    ) {
      fields.description = rawFields.description.trim();
    }

    const variationLabels = mapStringRecord(rawFields.variationLabels);
    const optionGroupNames = mapStringRecord(rawFields.optionGroupNames);
    const optionItemNames = mapStringRecord(rawFields.optionItemNames);

    if (variationLabels) {
      fields.variationLabels = variationLabels;
    }
    if (optionGroupNames) {
      fields.optionGroupNames = optionGroupNames;
    }
    if (optionItemNames) {
      fields.optionItemNames = optionItemNames;
    }

    if (
      fields.name !== undefined ||
      fields.description !== undefined ||
      fields.variationLabels !== undefined ||
      fields.optionGroupNames !== undefined ||
      fields.optionItemNames !== undefined
    ) {
      translations[locale] = fields;
      hasEntries = true;
    }
  }

  return hasEntries ? translations : undefined;
}

function mapBranding(value: unknown): RestaurantBranding {
  if (!isRecord(value)) {
    return { ...DEFAULT_RESTAURANT_BRANDING };
  }
  return {
    primaryColor: asString(
      value.primaryColor,
      DEFAULT_RESTAURANT_BRANDING.primaryColor,
    ),
    accentColor: asString(
      value.accentColor,
      DEFAULT_RESTAURANT_BRANDING.accentColor,
    ),
    backgroundColor: asString(
      value.backgroundColor,
      DEFAULT_RESTAURANT_BRANDING.backgroundColor,
    ),
    coverImageDisplayMode: isCoverImageDisplayMode(value.coverImageDisplayMode)
      ? value.coverImageDisplayMode
      : DEFAULT_RESTAURANT_BRANDING.coverImageDisplayMode,
  };
}

function mapLocation(value: unknown): RestaurantLocation {
  if (!isRecord(value)) {
    return { ...DEFAULT_RESTAURANT_LOCATION };
  }
  return {
    address: asString(value.address),
    city: asString(value.city),
    district: asString(value.district),
    latitude: asNullableNumber(value.latitude),
    longitude: asNullableNumber(value.longitude),
  };
}

function mapDailyWorkingHours(
  value: unknown,
  fallback: DailyWorkingHours,
): DailyWorkingHours {
  if (!isRecord(value)) {
    return { ...fallback };
  }
  return {
    isOpen: asBoolean(value.isOpen, fallback.isOpen),
    openTime: asString(value.openTime, fallback.openTime),
    closeTime: asString(value.closeTime, fallback.closeTime),
  };
}

function mapWorkingHours(value: unknown): WeeklyWorkingHours {
  const source = isRecord(value) ? value : {};
  const result = {} as WeeklyWorkingHours;

  for (const day of DAYS_OF_WEEK) {
    result[day] = mapDailyWorkingHours(
      source[day],
      DEFAULT_WEEKLY_WORKING_HOURS[day],
    );
  }

  return result;
}

function mapSocialLinks(value: unknown): RestaurantSocialLinks {
  if (!isRecord(value)) {
    return {};
  }
  const links: RestaurantSocialLinks = {};
  const instagram = asOptionalString(value.instagram);
  const facebook = asOptionalString(value.facebook);
  const twitter = asOptionalString(value.twitter);
  const tiktok = asOptionalString(value.tiktok);
  const youtube = asOptionalString(value.youtube);
  const website = asOptionalString(value.website);
  const whatsapp = asOptionalString(value.whatsapp);

  if (instagram) links.instagram = instagram;
  if (facebook) links.facebook = facebook;
  if (twitter) links.twitter = twitter;
  if (tiktok) links.tiktok = tiktok;
  if (youtube) links.youtube = youtube;
  if (website) links.website = website;
  if (whatsapp) links.whatsapp = whatsapp;

  return links;
}

function mapContacts(value: unknown): RestaurantContacts {
  if (!isRecord(value)) {
    return {
      phones: [...DEFAULT_RESTAURANT_CONTACTS.phones],
      socialLinks: {},
    };
  }

  const phones = Array.isArray(value.phones)
    ? value.phones.filter((item): item is string => typeof item === "string")
    : [];
  const email = asOptionalString(value.email);
  const contacts: RestaurantContacts = {
    phones,
    socialLinks: mapSocialLinks(value.socialLinks),
  };

  if (email) {
    contacts.email = email;
  }

  return contacts;
}

function mapGuestFeatures(
  value: unknown,
): RestaurantGuestFeatures | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  let wifi: RestaurantWifi | undefined;
  if (isRecord(value.wifi)) {
    const mappedWifi: RestaurantWifi = {
      isVisible: asBoolean(value.wifi.isVisible, false),
    };
    const ssid = asOptionalString(value.wifi.ssid);
    const password = asOptionalString(value.wifi.password);
    if (ssid) {
      mappedWifi.ssid = ssid;
    }
    if (password) {
      mappedWifi.password = password;
    }
    wifi = mappedWifi;
  }

  const googleReviewUrl = asOptionalString(value.googleReviewUrl);

  if (!wifi && !googleReviewUrl) {
    return undefined;
  }

  return {
    ...(wifi ? { wifi } : {}),
    ...(googleReviewUrl ? { googleReviewUrl } : {}),
  };
}

function mapVariations(value: unknown): PriceVariation[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const variations: PriceVariation[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }
    const id = asString(item.id);
    const label = asString(item.label);
    if (!id || !label) {
      continue;
    }
    variations.push({
      id,
      label,
      price: asNumber(item.price, 0),
      isDefault: asBoolean(item.isDefault, false),
    });
  }
  return variations;
}

function mapOptionItems(value: unknown): ProductOptionItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: ProductOptionItem[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) {
      continue;
    }
    const id = asString(raw.id);
    const label = asString(raw.label);
    if (!id || !label) {
      continue;
    }
    const option: ProductOptionItem = {
      id,
      label,
      priceDelta: asNumber(raw.priceDelta, 0),
    };
    if (typeof raw.isDefault === "boolean") {
      option.isDefault = raw.isDefault;
    }
    items.push(option);
  }
  return items;
}

function mapOptionGroups(value: unknown): ProductOptionGroup[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const groups: ProductOptionGroup[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) {
      continue;
    }
    const id = asString(raw.id);
    const name = asString(raw.name);
    if (!id || !name) {
      continue;
    }
    const selectionType =
      raw.selectionType === "multiple" ? "multiple" : "single";
    const group: ProductOptionGroup = {
      id,
      name,
      selectionType,
      required: asBoolean(raw.required, false),
      options: mapOptionItems(raw.options),
    };
    if (typeof raw.minSelect === "number" && Number.isFinite(raw.minSelect)) {
      group.minSelect = raw.minSelect;
    }
    if (typeof raw.maxSelect === "number" && Number.isFinite(raw.maxSelect)) {
      group.maxSelect = raw.maxSelect;
    }
    groups.push(group);
  }
  return groups;
}

export function mapRestaurant(id: string, data: DocumentData): Restaurant {
  const currency = isCurrencyCode(data.currency) ? data.currency : "TRY";
  const translations = mapTranslations(data.translations);
  const guestFeatures = mapGuestFeatures(data.guestFeatures);

  const restaurant: Restaurant = {
    id,
    ownerId: asString(data.ownerId),
    name: asString(data.name),
    slug: asString(data.slug),
    description: asString(data.description),
    currency,
    logo: mapImageAsset(data.logo),
    coverImage: mapImageAsset(data.coverImage),
    branding: mapBranding(data.branding),
    location: mapLocation(data.location),
    workingHours: mapWorkingHours(data.workingHours),
    contacts: mapContacts(data.contacts),
    isActive: asBoolean(data.isActive, true),
    enabledLocales: normalizeEnabledLocales(data.enabledLocales),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };

  if (guestFeatures) {
    restaurant.guestFeatures = guestFeatures;
  }

  if (translations) {
    restaurant.translations = translations;
  }

  return restaurant;
}

export function mapMenu(id: string, data: DocumentData): Menu {
  const translations = mapTranslations(data.translations);

  const menu: Menu = {
    id,
    restaurantId: asString(data.restaurantId),
    ownerId: asString(data.ownerId),
    name: asString(data.name),
    description: asString(data.description),
    isActive: asBoolean(data.isActive, true),
    sortOrder: asString(data.sortOrder, "a0"),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };

  if (translations) {
    menu.translations = translations;
  }

  return menu;
}

export function mapCategory(id: string, data: DocumentData): Category {
  const translations = mapTranslations(data.translations);

  const category: Category = {
    id,
    restaurantId: asString(data.restaurantId),
    menuId: asString(data.menuId),
    ownerId: asString(data.ownerId),
    name: asString(data.name),
    description: asString(data.description),
    image: mapImageAsset(data.image),
    isActive: asBoolean(data.isActive, true),
    sortOrder: asString(data.sortOrder, "a0"),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };

  if (translations) {
    category.translations = translations;
  }

  return category;
}

export function mapProduct(id: string, data: DocumentData): Product {
  const translations = mapProductTranslations(data.translations);

  const allergenKeys = Array.isArray(data.allergenKeys)
    ? data.allergenKeys.filter(isAllergenKey)
    : [];
  const dietaryKeys = Array.isArray(data.dietaryKeys)
    ? data.dietaryKeys.filter(isDietaryNoticeKey)
    : [];
  const tagKeys = Array.isArray(data.tagKeys)
    ? data.tagKeys.filter(isProductTagKey)
    : [];

  const product: Product = {
    id,
    restaurantId: asString(data.restaurantId),
    menuId: asString(data.menuId),
    categoryId: asString(data.categoryId),
    ownerId: asString(data.ownerId),
    name: asString(data.name),
    description: asString(data.description),
    price: asNumber(data.price, 0),
    image: mapImageAsset(data.image),
    variations: mapVariations(data.variations),
    optionGroups: mapOptionGroups(data.optionGroups),
    allergenKeys,
    dietaryKeys,
    tagKeys,
    isActive: asBoolean(data.isActive, true),
    isSoldOut: asBoolean(data.isSoldOut, false),
    sortOrder: asString(data.sortOrder, "a0"),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };

  if (translations) {
    product.translations = translations;
  }

  return product;
}

function isPlanCode(value: unknown): value is PlanCode {
  return value === "free" || value === "pro" || value === "enterprise";
}

function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return (
    value === "active" ||
    value === "trialing" ||
    value === "past_due" ||
    value === "canceled"
  );
}

export function mapSubscription(id: string, data: DocumentData): Subscription {
  const plan: PlanCode = isPlanCode(data.plan) ? data.plan : "free";
  const status: SubscriptionStatus = isSubscriptionStatus(data.status)
    ? data.status
    : "active";

  return {
    id,
    userId: asString(data.userId, id),
    plan,
    status,
    maxRestaurants: asNumber(data.maxRestaurants, PLAN_LIMITS[plan]),
    currentPeriodEnd: toNullableDate(data.currentPeriodEnd),
    paymentProvider:
      data.paymentProvider !== undefined
        ? asNullableString(data.paymentProvider)
        : undefined,
    providerCustomerId:
      data.providerCustomerId !== undefined
        ? asNullableString(data.providerCustomerId)
        : undefined,
    providerSubscriptionId:
      data.providerSubscriptionId !== undefined
        ? asNullableString(data.providerSubscriptionId)
        : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

const HOUR_KEY_REGEX = /^(?:[01]\d|2[0-3])$/;
const SAFE_PRODUCT_KEY_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

function asNonNegativeInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.floor(value);
}

export function mapQrDailyStat(id: string, data: DocumentData): QrDailyStat {
  const hourlyViews: Record<string, number> = {};
  if (isRecord(data.hourlyViews)) {
    for (const [hour, rawCount] of Object.entries(data.hourlyViews)) {
      if (!HOUR_KEY_REGEX.test(hour)) {
        continue;
      }
      const count = asNonNegativeInt(rawCount);
      if (count > 0) {
        hourlyViews[hour] = count;
      }
    }
  }

  const productCounts: Record<string, number> = {};
  if (isRecord(data.productCounts)) {
    for (const [productId, rawCount] of Object.entries(data.productCounts)) {
      if (
        FORBIDDEN_MAP_KEYS.has(productId) ||
        !SAFE_PRODUCT_KEY_REGEX.test(productId)
      ) {
        continue;
      }
      const count = asNonNegativeInt(rawCount);
      if (count > 0) {
        productCounts[productId] = count;
      }
    }
  }

  const dateFromId = id.includes("_") ? id.slice(id.lastIndexOf("_") + 1) : "";

  return {
    restaurantId: asString(data.restaurantId),
    date: asString(data.date, dateFromId),
    welcomeViews: asNonNegativeInt(data.welcomeViews),
    menuViews: asNonNegativeInt(data.menuViews),
    productOpens: asNonNegativeInt(data.productOpens),
    hourlyViews,
    productCounts,
    updatedAt: toDate(data.updatedAt),
  };
}
