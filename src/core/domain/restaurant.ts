import type { CurrencyCode } from "./catalog";
import type {
  BaseEntity,
  DayOfWeek,
  ImageAsset,
  LocaleCode,
  TranslationMap,
} from "./common";

export const COVER_IMAGE_DISPLAY_MODES = ["top", "fullscreen"] as const;
export type CoverImageDisplayMode = (typeof COVER_IMAGE_DISPLAY_MODES)[number];

export function isCoverImageDisplayMode(
  value: unknown,
): value is CoverImageDisplayMode {
  return value === "top" || value === "fullscreen";
}

export interface RestaurantBranding {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  coverImageDisplayMode: CoverImageDisplayMode;
}

export interface RestaurantLocation {
  address: string;
  city: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
}

export interface DailyWorkingHours {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export type WeeklyWorkingHours = Record<DayOfWeek, DailyWorkingHours>;

export interface RestaurantSocialLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  tiktok?: string;
  youtube?: string;
  website?: string;
  whatsapp?: string;
}

export interface RestaurantContacts {
  phones: string[];
  email?: string;
  socialLinks: RestaurantSocialLinks;
}

export interface RestaurantWifi {
  ssid?: string;
  password?: string;
  isVisible: boolean;
}

export interface RestaurantGuestFeatures {
  wifi?: RestaurantWifi;
  googleReviewUrl?: string;
}

export const DEFAULT_RESTAURANT_BRANDING: RestaurantBranding = {
  primaryColor: "#18181b",
  accentColor: "#d97706",
  backgroundColor: "#ffffff",
  coverImageDisplayMode: "top",
};

export const DEFAULT_RESTAURANT_LOCATION: RestaurantLocation = {
  address: "",
  city: "",
  district: "",
  latitude: null,
  longitude: null,
};

const DEFAULT_DAILY_HOURS: DailyWorkingHours = {
  isOpen: true,
  openTime: "09:00",
  closeTime: "23:00",
};

export const DEFAULT_WEEKLY_WORKING_HOURS: WeeklyWorkingHours = {
  monday: { ...DEFAULT_DAILY_HOURS },
  tuesday: { ...DEFAULT_DAILY_HOURS },
  wednesday: { ...DEFAULT_DAILY_HOURS },
  thursday: { ...DEFAULT_DAILY_HOURS },
  friday: { ...DEFAULT_DAILY_HOURS },
  saturday: { ...DEFAULT_DAILY_HOURS },
  sunday: { ...DEFAULT_DAILY_HOURS },
};

export const DEFAULT_RESTAURANT_CONTACTS: RestaurantContacts = {
  phones: [],
  socialLinks: {},
};

export interface Restaurant extends BaseEntity {
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  currency: CurrencyCode;
  logo: ImageAsset | null;
  coverImage: ImageAsset | null;
  branding: RestaurantBranding;
  location: RestaurantLocation;
  workingHours: WeeklyWorkingHours;
  contacts: RestaurantContacts;
  guestFeatures?: RestaurantGuestFeatures;
  isActive: boolean;
  enabledLocales?: LocaleCode[];
  translations?: TranslationMap;
}

export interface CreateRestaurantInput {
  ownerId: string;
  name: string;
  slug: string;
  description?: string;
  currency: CurrencyCode;
  logo?: ImageAsset | null;
  coverImage?: ImageAsset | null;
  branding?: Partial<RestaurantBranding>;
  location?: Partial<RestaurantLocation>;
  workingHours?: Partial<WeeklyWorkingHours>;
  contacts?: Partial<RestaurantContacts>;
  guestFeatures?: RestaurantGuestFeatures;
  isActive?: boolean;
  enabledLocales?: LocaleCode[];
  translations?: TranslationMap;
}

export interface UpdateRestaurantInput {
  name?: string;
  slug?: string;
  description?: string;
  currency?: CurrencyCode;
  logo?: ImageAsset | null;
  coverImage?: ImageAsset | null;
  branding?: RestaurantBranding;
  location?: RestaurantLocation;
  workingHours?: WeeklyWorkingHours;
  contacts?: RestaurantContacts;
  guestFeatures?: RestaurantGuestFeatures;
  isActive?: boolean;
  enabledLocales?: LocaleCode[];
  translations?: TranslationMap;
}
