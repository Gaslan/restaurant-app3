import type { TargetLocaleCode } from "../domain/common";
import type { ProductPricePatch } from "../domain/pricing";
import type {
  CreateProductInput,
  Product,
  ProductLocalizedFields,
  UpdateProductInput,
} from "../domain/product";

export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  findAllByRestaurant(restaurantId: string): Promise<Product[]>;
  findAllByMenu(menuId: string): Promise<Product[]>;
  findByCategory(categoryId: string): Promise<Product[]>;
  findByMenu(menuId: string): Promise<Product[]>;
  findActiveByMenu(menuId: string): Promise<Product[]>;
  create(input: CreateProductInput): Promise<Product>;
  bulkCreate(items: CreateProductInput[]): Promise<Product[]>;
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
  bulkUpdatePrices(
    ownerId: string,
    patches: ProductPricePatch[],
  ): Promise<number>;
  bulkUpdateLocaleTranslations(
    ownerId: string,
    locale: TargetLocaleCode,
    entries: Array<{ id: string; fields: ProductLocalizedFields }>,
  ): Promise<number>;
  delete(id: string, ownerId: string): Promise<void>;
}
