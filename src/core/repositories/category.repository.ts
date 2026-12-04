import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../domain/category";

export interface ICategoryRepository {
  findById(id: string): Promise<Category | null>;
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
  delete(id: string, ownerId: string): Promise<void>;
}
