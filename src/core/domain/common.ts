export const SUPPORTED_LOCALES = ["tr", "en", "de", "ar", "ru", "fr"] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export interface LocalizedTextFields {
  name?: string;
  description?: string;
}

export type TranslationMap = Partial<Record<LocaleCode, LocalizedTextFields>>;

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
