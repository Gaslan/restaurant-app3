import type { BaseEntity, TranslationMap } from "./common";

export interface Menu extends BaseEntity {
  restaurantId: string;
  ownerId: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface CreateMenuInput {
  restaurantId: string;
  ownerId: string;
  name: string;
  description?: string;
  isActive?: boolean;
  sortOrder: string;
  translations?: TranslationMap;
}

export interface UpdateMenuInput {
  name?: string;
  description?: string;
  isActive?: boolean;
  sortOrder?: string;
  translations?: TranslationMap;
}
