import type { AllergenKey, DietaryNoticeKey } from "./catalog";
import type { PlanCode } from "./subscription";

export type ExtractionConfidence = "high" | "medium" | "low";

export interface ExtractedVariationDraft {
  id: string;
  label: string;
  price: number;
}

export interface ExtractedProductDraft {
  id: string;
  name: string;
  description?: string;
  price: number;
  variations: ExtractedVariationDraft[];
  allergenKeys: AllergenKey[];
  dietaryKeys: DietaryNoticeKey[];
  confidence: ExtractionConfidence;
  reviewNote?: string;
}

export interface ExtractedCategoryDraft {
  id: string;
  name: string;
  description?: string;
  products: ExtractedProductDraft[];
}

export interface ExtractedMenuDraft {
  suggestedMenuName: string;
  warnings: string[];
  categories: ExtractedCategoryDraft[];
}

export interface MenuImportCommitInput {
  targetMode: "new_menu" | "existing_menu";
  existingMenuId?: string;
  newMenuName?: string;
  newMenuDescription?: string;
  importAsActive: boolean;
  categories: ExtractedCategoryDraft[];
}

export interface ImportQuotaStatus {
  plan: PlanCode;
  monthKey: string;
  used: number;
  limit: number;
  remaining: number;
  canImport: boolean;
}

export const AI_IMPORT_MONTHLY_LIMITS: Record<PlanCode, number> = {
  free: 3,
  pro: 30,
  enterprise: 200,
};
