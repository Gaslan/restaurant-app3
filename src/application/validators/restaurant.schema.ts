import { z } from "zod";
import type { ImageAsset } from "@/core/domain";
import { ForbiddenError } from "@/core/errors/domain-errors";

export const CLOUDINARY_IMAGE_FOLDERS = [
  "logos",
  "covers",
  "categories",
  "products",
] as const;

export type CloudinaryImageFolder = (typeof CLOUDINARY_IMAGE_FOLDERS)[number];

export const entityIdSchema = z
  .string()
  .trim()
  .min(1, "Geçersiz kayıt kimliği.")
  .max(128, "Geçersiz kayıt kimliği.")
  .regex(/^[A-Za-z0-9_-]+$/, "Geçersiz kayıt kimliği.");

const CLOUDINARY_PUBLIC_ID_REGEX =
  /^restaurants\/[A-Za-z0-9_-]+\/(logos|covers|categories|products)\/[A-Za-z0-9/_-]+$/;

export function isOwnedCloudinaryPublicId(
  publicId: string,
  restaurantId: string,
  folder?: CloudinaryImageFolder,
): boolean {
  if (!publicId || publicId.includes("..") || publicId.includes("//")) {
    return false;
  }
  const prefix = folder
    ? `restaurants/${restaurantId}/${folder}/`
    : `restaurants/${restaurantId}/`;
  return publicId.startsWith(prefix);
}

export function assertImageAssetBelongsToRestaurant(
  asset: ImageAsset | null | undefined,
  restaurantId: string,
  folder: CloudinaryImageFolder,
): void {
  if (asset && !isOwnedCloudinaryPublicId(asset.publicId, restaurantId, folder)) {
    throw new ForbiddenError("Bu görsel seçili restorana ait değil.");
  }
}

export const RESERVED_RESTAURANT_SLUGS: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "auth",
  "login",
  "logout",
  "register",
  "signup",
  "signin",
  "onboarding",
  "dashboard",
  "qr",
  "settings",
  "billing",
  "subscription",
  "subscriptions",
  "account",
  "profile",
  "static",
  "assets",
  "public",
  "health",
  "status",
  "docs",
  "help",
  "support",
  "terms",
  "privacy",
  "about",
  "contact",
  "pricing",
  "menu",
  "menus",
  "app",
  "www",
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const restaurantSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Menü web adresi (slug) en az 3 karakter olmalıdır.")
  .max(60, "Menü web adresi (slug) en fazla 60 karakter olabilir.")
  .regex(
    SLUG_REGEX,
    "Slug yalnızca küçük İngilizce harfler, rakamlar ve kelimeler arasında tek tire (-) içerebilir.",
  )
  .refine(
    (value) => !RESERVED_RESTAURANT_SLUGS.has(value),
    "Bu web adresi sistem tarafından ayrılmıştır, lütfen farklı bir adres seçin.",
  );

export const currencyCodeSchema = z.enum(["TRY", "USD", "EUR", "GBP"], {
  error: "Lütfen desteklenen bir para birimi seçin.",
});

export const imageAssetSchema = z.object({
  url: z
    .url("Geçerli bir görsel bağlantısı olmalıdır.")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === "https:" &&
          parsed.hostname === "res.cloudinary.com"
        );
      } catch {
        return false;
      }
    }, "Görsel bağlantısı yalnızca güvenli Cloudinary adresi olabilir."),
  publicId: z
    .string()
    .trim()
    .min(1, "Görsel kimliği boş olamaz.")
    .max(300, "Görsel kimliği geçersiz.")
    .regex(CLOUDINARY_PUBLIC_ID_REGEX, "Görsel kimliği geçersiz formatta.")
    .refine(
      (value) => !value.includes("..") && !value.includes("//"),
      "Görsel kimliği geçersiz.",
    ),
});

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Renk kodu #RRGGBB formatında olmalıdır.")
  .transform((value) => value.toLowerCase());

export const createInitialRestaurantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Restoran adı en az 2 karakter olmalıdır.")
    .max(80, "Restoran adı en fazla 80 karakter olabilir."),
  slug: restaurantSlugSchema,
  currency: currencyCodeSchema,
  slogan: z
    .string()
    .trim()
    .max(160, "Slogan en fazla 160 karakter olabilir.")
    .optional(),
});

export type CreateInitialRestaurantInput = z.output<
  typeof createInitialRestaurantSchema
>;

export type CreateInitialRestaurantFormInput = z.input<
  typeof createInitialRestaurantSchema
>;

export const updateRestaurantGeneralSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Restoran adı en az 2 karakter olmalıdır.")
    .max(80, "Restoran adı en fazla 80 karakter olabilir."),
  slug: restaurantSlugSchema,
  slogan: z
    .string()
    .trim()
    .max(160, "Slogan en fazla 160 karakter olabilir.")
    .default(""),
  currency: currencyCodeSchema,
  isActive: z.boolean(),
});

export const coverImageDisplayModeSchema = z.enum(["top", "fullscreen"], {
  error: "Geçerli bir arka plan gösterim biçimi seçin.",
});

export const updateRestaurantBrandingSchema = z.object({
  logo: imageAssetSchema.nullable(),
  coverImage: imageAssetSchema.nullable(),
  coverImageDisplayMode: coverImageDisplayModeSchema.default("top"),
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  backgroundColor: hexColorSchema,
});

export const updateRestaurantGeneralAndBrandingSchema = z.object({
  ...updateRestaurantGeneralSchema.shape,
  ...updateRestaurantBrandingSchema.shape,
});

export const updateRestaurantLocationSchema = z
  .object({
    address: z
      .string()
      .trim()
      .max(300, "Açık adres en fazla 300 karakter olabilir.")
      .default(""),
    city: z
      .string()
      .trim()
      .max(80, "İl adı en fazla 80 karakter olabilir.")
      .default(""),
    district: z
      .string()
      .trim()
      .max(80, "İlçe adı en fazla 80 karakter olabilir.")
      .default(""),
    latitude: z
      .number()
      .min(-90, "Enlem -90 ile 90 arasında olmalıdır.")
      .max(90, "Enlem -90 ile 90 arasında olmalıdır.")
      .nullable(),
    longitude: z
      .number()
      .min(-180, "Boylam -180 ile 180 arasında olmalıdır.")
      .max(180, "Boylam -180 ile 180 arasında olmalıdır.")
      .nullable(),
  })
  .refine((val) => (val.latitude === null) === (val.longitude === null), {
    message:
      "Enlem ve boylam birlikte seçilmeli veya birlikte temizlenmelidir.",
    path: ["latitude"],
  });

export const dailyWorkingHoursInputSchema = z.object({
  isClosed: z.boolean(),
  openTime: z
    .string()
    .trim()
    .regex(TIME_HH_MM_REGEX, "Açılış saati HH:mm formatında olmalıdır."),
  closeTime: z
    .string()
    .trim()
    .regex(TIME_HH_MM_REGEX, "Kapanış saati HH:mm formatında olmalıdır."),
});

export const updateRestaurantWorkingHoursSchema = z.object({
  monday: dailyWorkingHoursInputSchema,
  tuesday: dailyWorkingHoursInputSchema,
  wednesday: dailyWorkingHoursInputSchema,
  thursday: dailyWorkingHoursInputSchema,
  friday: dailyWorkingHoursInputSchema,
  saturday: dailyWorkingHoursInputSchema,
  sunday: dailyWorkingHoursInputSchema,
});

const optionalSafeSocialValueSchema = z
  .string()
  .trim()
  .max(200, "Sosyal medya bilgisi en fazla 200 karakter olabilir.")
  .refine((value) => {
    if (!value) return true;
    const lowered = value.toLowerCase();
    return (
      !lowered.startsWith("javascript:") &&
      !lowered.startsWith("data:") &&
      !lowered.startsWith("vbscript:")
    );
  }, "Geçersiz bağlantı biçimi.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalEmailSchema = z
  .string()
  .trim()
  .max(120, "E-posta adresi en fazla 120 karakter olabilir.")
  .refine((value) => {
    if (!value) return true;
    return z.email().safeParse(value).success;
  }, "Lütfen geçerli bir e-posta adresi girin.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalWebsiteSchema = z
  .string()
  .trim()
  .max(200, "Web sitesi adresi en fazla 200 karakter olabilir.")
  .refine((value) => {
    if (!value) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Web sitesi http:// veya https:// ile başlayan geçerli bir URL olmalıdır.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalGoogleReviewUrlSchema = z
  .string()
  .trim()
  .max(500, "Google Yorum bağlantısı en fazla 500 karakter olabilir.")
  .refine((value) => {
    if (!value) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Google Yorum bağlantısı https:// ile başlayan geçerli bir URL olmalıdır.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const restaurantWifiSchema = z
  .object({
    isVisible: z.boolean().default(false),
    ssid: z
      .string()
      .trim()
      .max(64, "Wi-Fi ağ adı en fazla 64 karakter olabilir.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
    password: z
      .string()
      .max(64, "Wi-Fi şifresi en fazla 64 karakter olabilir.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
  })
  .refine((val) => !val.isVisible || Boolean(val.ssid && val.ssid.length > 0), {
    message:
      "Wi-Fi bilgisini QR menüde göstermek için ağ adı (SSID) zorunludur.",
    path: ["ssid"],
  });

export const updateRestaurantGuestFeaturesSchema = z.object({
  wifi: restaurantWifiSchema.optional(),
  googleReviewUrl: optionalGoogleReviewUrlSchema,
});

export const updateRestaurantContactsSchema = z.object({
  phones: z
    .array(
      z
        .string()
        .trim()
        .min(5, "Telefon numarası en az 5 karakter olmalıdır.")
        .max(30, "Telefon numarası en fazla 30 karakter olabilir."),
    )
    .max(5, "En fazla 5 telefon numarası ekleyebilirsiniz."),
  email: optionalEmailSchema,
  socialLinks: z.object({
    instagram: optionalSafeSocialValueSchema,
    facebook: optionalSafeSocialValueSchema,
    twitter: optionalSafeSocialValueSchema,
    tiktok: optionalSafeSocialValueSchema,
    youtube: optionalSafeSocialValueSchema,
    whatsapp: optionalSafeSocialValueSchema,
    website: optionalWebsiteSchema,
  }),
  guestFeatures: updateRestaurantGuestFeaturesSchema.optional(),
});

export type UpdateRestaurantGeneralInput = z.output<
  typeof updateRestaurantGeneralSchema
>;
export type UpdateRestaurantBrandingInput = z.output<
  typeof updateRestaurantBrandingSchema
>;
export type UpdateRestaurantGeneralAndBrandingInput = z.output<
  typeof updateRestaurantGeneralAndBrandingSchema
>;
export type UpdateRestaurantLocationInput = z.output<
  typeof updateRestaurantLocationSchema
>;
export type DailyWorkingHoursInput = z.output<
  typeof dailyWorkingHoursInputSchema
>;
export type UpdateRestaurantWorkingHoursInput = z.output<
  typeof updateRestaurantWorkingHoursSchema
>;
export type UpdateRestaurantContactsInput = z.output<
  typeof updateRestaurantContactsSchema
>;
export type UpdateRestaurantGuestFeaturesInput = z.output<
  typeof updateRestaurantGuestFeaturesSchema
>;

export type UpdateRestaurantSettingsPayload =
  | {
      section: "general";
      data: z.input<typeof updateRestaurantGeneralSchema>;
    }
  | {
      section: "branding";
      data: z.input<typeof updateRestaurantBrandingSchema>;
    }
  | {
      section: "generalAndBranding";
      data: z.input<typeof updateRestaurantGeneralAndBrandingSchema>;
    }
  | {
      section: "location";
      data: z.input<typeof updateRestaurantLocationSchema>;
    }
  | {
      section: "workingHours";
      data: z.input<typeof updateRestaurantWorkingHoursSchema>;
    }
  | {
      section: "contacts";
      data: z.input<typeof updateRestaurantContactsSchema>;
    }
  | {
      section: "guestFeatures";
      data: z.input<typeof updateRestaurantGuestFeaturesSchema>;
    };
