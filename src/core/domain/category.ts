import type { BaseEntity, ImageAsset, TranslationMap } from "./common";

export interface Category extends BaseEntity {
  restaurantId: string;
  menuId: string;
  ownerId: string;
  name: string;
  description: string;
  image: ImageAsset | null;
  isActive: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface CreateCategoryInput {
  restaurantId: string;
  menuId: string;
  ownerId: string;
  name: string;
  description?: string;
  image?: ImageAsset | null;
  isActive?: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string;
  image?: ImageAsset | null;
  isActive?: boolean;
  sortOrder?: string;
  translations?: TranslationMap;
}
