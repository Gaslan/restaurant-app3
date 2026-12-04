import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../domain/category";
import type { LocalizedTextFields, TargetLocaleCode } from "../domain/common";

export interface ICategoryRepository {
  findById(id: string): Promise<Category | null>;
  findAllByRestaurant(restaurantId: string): Promise<Category[]>;
  findByMenu(
    menuId: string,
    options?: { activeOnly?: boolean },
  ): Promise<Category[]>;
  create(input: CreateCategoryInput): Promise<Category>;
  bulkCreate(items: CreateCategoryInput[]): Promise<Category[]>;
  update(
    id: string,
    ownerId: string,
    input: UpdateCategoryInput,
  ): Promise<Category>;
  updateSortOrder(
    id: string,
    ownerId: string,
    sortOrder: string,
  ): Promise<void>;
  bulkUpdateLocaleTranslations(
    ownerId: string,
    locale: TargetLocaleCode,
    entries: Array<{ id: string; fields: LocalizedTextFields }>,
  ): Promise<number>;
  delete(id: string, ownerId: string): Promise<void>;
}
