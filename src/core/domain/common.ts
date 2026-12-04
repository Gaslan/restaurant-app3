export const SUPPORTED_LOCALES = {
  tr: { code: "tr", labelTr: "Türkçe", nativeLabel: "Türkçe", dir: "ltr" },
  en: { code: "en", labelTr: "İngilizce", nativeLabel: "English", dir: "ltr" },
  de: { code: "de", labelTr: "Almanca", nativeLabel: "Deutsch", dir: "ltr" },
  ar: { code: "ar", labelTr: "Arapça", nativeLabel: "العربية", dir: "rtl" },
  ru: { code: "ru", labelTr: "Rusça", nativeLabel: "Русский", dir: "ltr" },
} as const;

export type LocaleCode = keyof typeof SUPPORTED_LOCALES;
export type TargetLocaleCode = Exclude<LocaleCode, "tr">;
export type TextDirection = (typeof SUPPORTED_LOCALES)[LocaleCode]["dir"];

export const LOCALE_CODES = [
  "tr",
  "en",
  "de",
  "ar",
  "ru",
] as const satisfies readonly LocaleCode[];

export const TARGET_LOCALE_CODES = [
  "en",
  "de",
  "ar",
  "ru",
] as const satisfies readonly TargetLocaleCode[];

export function isLocaleCode(value: unknown): value is LocaleCode {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(SUPPORTED_LOCALES, value)
  );
}

export function isTargetLocaleCode(value: unknown): value is TargetLocaleCode {
  return isLocaleCode(value) && value !== "tr";
}

export interface LocalizedTextFields {
  name?: string;
  description?: string;
}

export type TranslationMap<T = LocalizedTextFields> = Partial<
  Record<LocaleCode, T>
>;

export interface ImageAsset {
  url: string;
  publicId: string;
}

export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export const DAYS_OF_WEEK = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];
