import { z } from "zod";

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
