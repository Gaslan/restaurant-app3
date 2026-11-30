import type { CreateMenuInput, Menu, UpdateMenuInput } from "../domain/menu";

export interface IMenuRepository {
  findById(id: string): Promise<Menu | null>;
  findByRestaurant(
    restaurantId: string,
    options?: { activeOnly?: boolean },
  ): Promise<Menu[]>;
  create(input: CreateMenuInput): Promise<Menu>;
  update(id: string, ownerId: string, input: UpdateMenuInput): Promise<Menu>;
  updateSortOrder(
    id: string,
    ownerId: string,
    sortOrder: string,
  ): Promise<void>;
  delete(id: string, ownerId: string): Promise<void>;
}
