import type {
  AllergenKey,
  DietaryNoticeKey,
  ProductTagKey,
} from "./catalog";
import type {
  BaseEntity,
  ImageAsset,
  LocalizedTextFields,
  TranslationMap,
} from "./common";

export interface ProductLocalizedFields extends LocalizedTextFields {
  variationLabels?: Record<string, string>;
  optionGroupNames?: Record<string, string>;
  optionItemNames?: Record<string, string>;
}

export interface PriceVariation {
  id: string;
  label: string;
  price: number;
  isDefault: boolean;
}

export interface ProductOptionItem {
  id: string;
  label: string;
  priceDelta: number;
  isDefault?: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  minSelect?: number;
  maxSelect?: number;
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
  optionGroups?: ProductOptionGroup[];
  allergenKeys: AllergenKey[];
  dietaryKeys: DietaryNoticeKey[];
  tagKeys: ProductTagKey[];
  isActive: boolean;
  isSoldOut: boolean;
  sortOrder: string;
  translations?: TranslationMap<ProductLocalizedFields>;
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
  translations?: TranslationMap<ProductLocalizedFields>;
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
  translations?: TranslationMap<ProductLocalizedFields>;
}
