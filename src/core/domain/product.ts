import type {
  AllergenKey,
  DietaryNoticeKey,
  ProductTagKey,
} from "./catalog";
import type { BaseEntity, ImageAsset, TranslationMap } from "./common";

export interface PriceVariation {
  id: string;
  label: string;
  price: number;
  isDefault: boolean;
}

export interface ProductOptionItem {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  selectionType: "single" | "multiple";
  isRequired: boolean;
  maxSelections: number | null;
  options: ProductOptionItem[];
}

export interface Product extends BaseEntity {
  restaurantId: string;
  menuId: string;
  categoryId: string;
  ownerId: string;
  name: string;
  description: string;
  price: number;
  image: ImageAsset | null;
  variations: PriceVariation[];
  optionGroups: ProductOptionGroup[];
  allergenKeys: AllergenKey[];
  dietaryKeys: DietaryNoticeKey[];
  tagKeys: ProductTagKey[];
  isActive: boolean;
  isSoldOut: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface CreateProductInput {
  restaurantId: string;
  menuId: string;
  categoryId: string;
  ownerId: string;
  name: string;
  description?: string;
  price: number;
  image?: ImageAsset | null;
  variations?: PriceVariation[];
  optionGroups?: ProductOptionGroup[];
  allergenKeys?: AllergenKey[];
  dietaryKeys?: DietaryNoticeKey[];
  tagKeys?: ProductTagKey[];
  isActive?: boolean;
  isSoldOut?: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface UpdateProductInput {
  categoryId?: string;
  name?: string;
  description?: string;
  price?: number;
  image?: ImageAsset | null;
  variations?: PriceVariation[];
  optionGroups?: ProductOptionGroup[];
  allergenKeys?: AllergenKey[];
  dietaryKeys?: DietaryNoticeKey[];
  tagKeys?: ProductTagKey[];
  isActive?: boolean;
  isSoldOut?: boolean;
  sortOrder?: string;
  translations?: TranslationMap;
}
