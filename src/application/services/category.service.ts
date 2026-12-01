import { generateKeyBetween } from "fractional-indexing";
import { z } from "zod";
import type { Category, Menu, Restaurant } from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type { IStorageService } from "@/core/services/storage.service";
import {
  createCategorySchema,
  reorderCategorySchema,
  toggleCategoryActiveSchema,
  updateCategorySchema,
  type CreateCategoryFormInput,
  type UpdateCategoryFormInput,
} from "../validators/category.schema";
import {
  assertImageAssetBelongsToRestaurant,
  isOwnedCloudinaryPublicId,
} from "../validators/restaurant.schema";

export class CategoryService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly storageService: IStorageService,
  ) {}

  private async assertOwnedMenuContext(
    restaurantId: string,
    menuId: string,
    userId: string,
  ): Promise<{ restaurant: Restaurant; menu: Menu }> {
    const [restaurant, menu] = await Promise.all([
      this.restaurantRepository.findById(restaurantId),
      this.menuRepository.findById(menuId),
    ]);

    if (!restaurant) {
      throw new NotFoundError("Restoran bulunamadı.");
    }
    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError("Bu restorana erişim yetkiniz bulunmuyor.");
    }

    if (!menu || menu.restaurantId !== restaurantId) {
      throw new NotFoundError("Menü bulunamadı.");
    }
    if (menu.ownerId !== userId) {
      throw new ForbiddenError("Bu menüye erişim yetkiniz bulunmuyor.");
    }

    return { restaurant, menu };
  }

  private async assertOwnedCategoryContext(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
  ): Promise<{ restaurant: Restaurant; menu: Menu; category: Category }> {
    const [restaurant, menu, category] = await Promise.all([
      this.restaurantRepository.findById(restaurantId),
      this.menuRepository.findById(menuId),
      this.categoryRepository.findById(categoryId),
    ]);

    if (!restaurant) {
      throw new NotFoundError("Restoran bulunamadı.");
    }
    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError("Bu restorana erişim yetkiniz bulunmuyor.");
    }

    if (!menu || menu.restaurantId !== restaurantId) {
      throw new NotFoundError("Menü bulunamadı.");
    }
    if (menu.ownerId !== userId) {
      throw new ForbiddenError("Bu menüye erişim yetkiniz bulunmuyor.");
    }

    if (
      !category ||
      category.restaurantId !== restaurantId ||
      category.menuId !== menuId
    ) {
      throw new NotFoundError("Kategori bulunamadı.");
    }
    if (category.ownerId !== userId) {
      throw new ForbiddenError("Bu kategoriye erişim yetkiniz bulunmuyor.");
    }

    return { restaurant, menu, category };
  }

  async listCategories(
    restaurantId: string,
    menuId: string,
    userId: string,
  ): Promise<Category[]> {
    await this.assertOwnedMenuContext(restaurantId, menuId, userId);
    return this.categoryRepository.findByMenu(menuId);
  }

  async getOwnedCategory(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
  ): Promise<Category> {
    const { category } = await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );
    return category;
  }

  async createCategory(
    restaurantId: string,
    menuId: string,
    userId: string,
    input: CreateCategoryFormInput,
  ): Promise<{ category: Category; restaurantSlug: string }> {
    const parsed = createCategorySchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen form alanlarını kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedMenuContext(
      restaurantId,
      menuId,
      userId,
    );
    assertImageAssetBelongsToRestaurant(
      parsed.data.image,
      restaurantId,
      "categories",
    );
    const existing = await this.categoryRepository.findByMenu(menuId);
    const lastOrder = existing.at(-1)?.sortOrder ?? null;
    const sortOrder = generateKeyBetween(lastOrder, null);

    const category = await this.categoryRepository.create({
      restaurantId,
      menuId,
      ownerId: userId,
      name: parsed.data.name,
      description: parsed.data.description,
      image: parsed.data.image,
      isActive: parsed.data.isActive,
      sortOrder,
    });

    return {
      category,
      restaurantSlug: restaurant.slug,
    };
  }

  async updateCategory(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
    input: UpdateCategoryFormInput,
  ): Promise<{ category: Category; restaurantSlug: string }> {
    const parsed = updateCategorySchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen form alanlarını kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant, category: existing } =
      await this.assertOwnedCategoryContext(
        restaurantId,
        menuId,
        categoryId,
        userId,
      );

    assertImageAssetBelongsToRestaurant(
      parsed.data.image,
      restaurantId,
      "categories",
    );

    const updated = await this.categoryRepository.update(categoryId, userId, {
      name: parsed.data.name,
      description: parsed.data.description,
      image: parsed.data.image,
      isActive: parsed.data.isActive,
    });

    if (
      existing.image?.publicId &&
      existing.image.publicId !== updated.image?.publicId &&
      isOwnedCloudinaryPublicId(existing.image.publicId, restaurantId)
    ) {
      try {
        await this.storageService.deleteImage(existing.image.publicId);
      } catch (cleanupError) {
        console.error(
          "[CategoryService] Eski kategori görseli silinemedi:",
          cleanupError,
        );
      }
    }

    return {
      category: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async toggleCategoryActive(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
    isActive: boolean,
  ): Promise<{ category: Category; restaurantSlug: string }> {
    const parsed = toggleCategoryActiveSchema.safeParse({ isActive });
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen geçerli bir durum değeri seçin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );

    const updated = await this.categoryRepository.update(categoryId, userId, {
      isActive: parsed.data.isActive,
    });

    return {
      category: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async reorderCategory(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
    prevSortOrder: string | null,
    nextSortOrder: string | null,
  ): Promise<{ sortOrder: string; restaurantSlug: string }> {
    const parsed = reorderCategorySchema.safeParse({
      itemId: categoryId,
      prevSortOrder,
      nextSortOrder,
    });
    if (!parsed.success) {
      throw new ValidationError(
        "Geçersiz sıralama bilgisi.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );

    let newSortOrder: string;
    try {
      newSortOrder = generateKeyBetween(
        parsed.data.prevSortOrder,
        parsed.data.nextSortOrder,
      );
    } catch {
      throw new ValidationError(
        "Sıralama anahtarı hesaplanamadı. Lütfen sayfayı yenileyip tekrar deneyin.",
      );
    }

    await this.categoryRepository.updateSortOrder(
      categoryId,
      userId,
      newSortOrder,
    );

    return {
      sortOrder: newSortOrder,
      restaurantSlug: restaurant.slug,
    };
  }

  async deleteCategory(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
  ): Promise<{ restaurantSlug: string }> {
    const { restaurant, category } = await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );

    const products = await this.productRepository.findByCategory(category.id);

    const publicIds = Array.from(
      new Set(
        [
          category.image?.publicId,
          ...products.map((product) => product.image?.publicId),
        ].filter(
          (id): id is string =>
            Boolean(id) &&
            isOwnedCloudinaryPublicId(id as string, restaurant.id),
        ),
      ),
    );

    if (publicIds.length > 0) {
      const cleanupResults = await Promise.allSettled(
        publicIds.map((publicId) => this.storageService.deleteImage(publicId)),
      );
      for (const result of cleanupResults) {
        if (result.status === "rejected") {
          console.error(
            "[CategoryService] Cloudinary görseli silinemedi:",
            result.reason,
          );
        }
      }
    }

    if (products.length > 0) {
      await Promise.all(
        products.map((product) =>
          this.productRepository.delete(product.id, userId),
        ),
      );
    }

    await this.categoryRepository.delete(category.id, userId);

    return {
      restaurantSlug: restaurant.slug,
    };
  }
}
