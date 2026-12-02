import type {
  CreateProductInput,
  Product,
  UpdateProductInput,
} from "../domain/product";

export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  findByCategory(categoryId: string): Promise<Product[]>;
  findByMenu(menuId: string): Promise<Product[]>;
  findActiveByMenu(menuId: string): Promise<Product[]>;
  create(input: CreateProductInput): Promise<Product>;
  update(
    id: string,
    ownerId: string,
    input: UpdateProductInput,
  ): Promise<Product>;
  updateSortOrder(
    id: string,
    ownerId: string,
    sortOrder: string,
  ): Promise<void>;
  delete(id: string, ownerId: string): Promise<void>;
}
