import type {
  LocaleCode,
  LocalizedTextFields,
  TargetLocaleCode,
} from "./common";
import type { ProductLocalizedFields } from "./product";
import type { PlanCode } from "./subscription";

export type TranslationMode = "missing_only" | "overwrite_all";

export const AI_TRANSLATION_MONTHLY_LIMITS: Record<PlanCode, number> = {
  free: 2,
  pro: 25,
  enterprise: 150,
};

export interface TranslationQuotaStatus {
  plan: PlanCode;
  monthKey: string;
  used: number;
  limit: number;
  remaining: number;
  canTranslate: boolean;
}

export interface TranslatableMenuItem {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
}

export interface TranslatableCategoryItem {
  id: string;
  menuId: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
}

export interface TranslatableProductVariation {
  id: string;
  label: string;
}

export interface TranslatableProductOptionItem {
  id: string;
  label: string;
}

export interface TranslatableProductOptionGroup {
  id: string;
  name: string;
  options: TranslatableProductOptionItem[];
}

export interface TranslatableProductItem {
  id: string;
  menuId: string;
  categoryId: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
  variations: TranslatableProductVariation[];
  optionGroups: TranslatableProductOptionGroup[];
}

export interface TranslatableRestaurantSnapshot {
  restaurantId: string;
  restaurantName: string;
  slug: string;
  slogan: string;
  enabledLocales: LocaleCode[];
  menus: TranslatableMenuItem[];
  categories: TranslatableCategoryItem[];
  products: TranslatableProductItem[];
}

export interface LocaleTranslationBundle {
  slogan?: string;
  menus: Record<string, LocalizedTextFields>;
  categories: Record<string, LocalizedTextFields>;
  products: Record<string, ProductLocalizedFields>;
}

export interface LocaleCoverageSummary {
  locale: TargetLocaleCode;
  isPublished: boolean;
  totalItems: number;
  translatedItems: number;
  coveragePercent: number;
}

export interface TranslationWorkspaceData {
  activeLocale: TargetLocaleCode;
  snapshot: TranslatableRestaurantSnapshot;
  coverages: LocaleCoverageSummary[];
  translations: LocaleTranslationBundle;
  quota: TranslationQuotaStatus;
}

export interface AutoTranslateResult {
  targetLocale: TargetLocaleCode;
  translatedCount: number;
  skippedAll: boolean;
  restaurantSlug: string;
  quota: TranslationQuotaStatus;
  translations: LocaleTranslationBundle;
  coverages: LocaleCoverageSummary[];
}
