import type {
  CreateRestaurantInput,
  Restaurant,
  UpdateRestaurantInput,
} from "../domain/restaurant";

export interface IRestaurantRepository {
  findById(id: string): Promise<Restaurant | null>;
  findBySlug(slug: string): Promise<Restaurant | null>;
  findAllByOwner(ownerId: string): Promise<Restaurant[]>;
  countByOwner(ownerId: string): Promise<number>;
  isSlugAvailable(
    slug: string,
    excludeRestaurantId?: string,
  ): Promise<boolean>;
  create(input: CreateRestaurantInput): Promise<Restaurant>;
  update(
    id: string,
    ownerId: string,
    input: UpdateRestaurantInput,
  ): Promise<Restaurant>;
  delete(id: string, ownerId: string): Promise<void>;
}
