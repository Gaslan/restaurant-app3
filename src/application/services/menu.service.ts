import { generateKeyBetween } from "fractional-indexing";
import { z } from "zod";
import type { Menu, Restaurant } from "@/core/domain";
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
  createMenuSchema,
  reorderSchema,
  toggleMenuActiveSchema,
  updateMenuSchema,
  type CreateMenuFormInput,
  type UpdateMenuFormInput,
} from "../validators/menu.schema";
import { isOwnedCloudinaryPublicId } from "../validators/restaurant.schema";

export class MenuService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly storageService: IStorageService,
  ) {}

  private async assertOwnedRestaurant(
    restaurantId: string,
    userId: string,
  ): Promise<Restaurant> {
    const restaurant = await this.restaurantRepository.findById(restaurantId);
    if (!restaurant) {
      throw new NotFoundError("Restoran bulunamadı.");
    }
    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError("Bu restorana erişim yetkiniz bulunmuyor.");
    }
    return restaurant;
  }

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

  async listMenus(restaurantId: string, userId: string): Promise<Menu[]> {
    await this.assertOwnedRestaurant(restaurantId, userId);
    return this.menuRepository.findByRestaurant(restaurantId);
  }

  async getOwnedMenu(
    restaurantId: string,
    menuId: string,
    userId: string,
  ): Promise<Menu> {
    const { menu } = await this.assertOwnedMenuContext(
      restaurantId,
      menuId,
      userId,
    );
    return menu;
  }

  async createMenu(
    restaurantId: string,
    userId: string,
    input: CreateMenuFormInput,
  ): Promise<{ menu: Menu; restaurantSlug: string }> {
    const parsed = createMenuSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen form alanlarını kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const restaurant = await this.assertOwnedRestaurant(restaurantId, userId);
    const existing = await this.menuRepository.findByRestaurant(restaurantId);
    const lastOrder = existing.at(-1)?.sortOrder ?? null;
    const sortOrder = generateKeyBetween(lastOrder, null);

    const menu = await this.menuRepository.create({
      restaurantId,
      ownerId: userId,
      name: parsed.data.name,
      description: parsed.data.description,
      isActive: parsed.data.isActive,
      sortOrder,
    });

    return {
      menu,
      restaurantSlug: restaurant.slug,
    };
  }

  async updateMenu(
    restaurantId: string,
    menuId: string,
    userId: string,
    input: UpdateMenuFormInput,
  ): Promise<{ menu: Menu; restaurantSlug: string }> {
    const parsed = updateMenuSchema.safeParse(input);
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

    const updated = await this.menuRepository.update(menuId, userId, {
      name: parsed.data.name,
      description: parsed.data.description,
      isActive: parsed.data.isActive,
    });

    return {
      menu: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async toggleMenuActive(
    restaurantId: string,
    menuId: string,
    userId: string,
    isActive: boolean,
  ): Promise<{ menu: Menu; restaurantSlug: string }> {
    const parsed = toggleMenuActiveSchema.safeParse({ isActive });
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen geçerli bir durum değeri seçin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedMenuContext(
      restaurantId,
      menuId,
      userId,
    );

    const updated = await this.menuRepository.update(menuId, userId, {
      isActive: parsed.data.isActive,
    });

    return {
      menu: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async reorderMenu(
    restaurantId: string,
    menuId: string,
    userId: string,
    prevSortOrder: string | null,
    nextSortOrder: string | null,
  ): Promise<{ sortOrder: string; restaurantSlug: string }> {
    const parsed = reorderSchema.safeParse({
      itemId: menuId,
      prevSortOrder,
      nextSortOrder,
    });
    if (!parsed.success) {
      throw new ValidationError(
        "Geçersiz sıralama bilgisi.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedMenuContext(
      restaurantId,
      menuId,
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

    await this.menuRepository.updateSortOrder(menuId, userId, newSortOrder);

    return {
      sortOrder: newSortOrder,
      restaurantSlug: restaurant.slug,
    };
  }

  async deleteMenu(
    restaurantId: string,
    menuId: string,
    userId: string,
  ): Promise<{ restaurantSlug: string }> {
    const { restaurant, menu } = await this.assertOwnedMenuContext(
      restaurantId,
      menuId,
      userId,
    );

    const categories = await this.categoryRepository.findByMenu(menu.id);
    const productGroups = await Promise.all(
      categories.map((cat) => this.productRepository.findByCategory(cat.id)),
    );
    const products = productGroups.flat();

    const publicIds = Array.from(
      new Set(
        [
          ...categories.map((cat) => cat.image?.publicId),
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
            "[MenuService] Cloudinary görseli silinemedi:",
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

    if (categories.length > 0) {
      await Promise.all(
        categories.map((category) =>
          this.categoryRepository.delete(category.id, userId),
        ),
      );
    }

    await this.menuRepository.delete(menu.id, userId);

    return {
      restaurantSlug: restaurant.slug,
    };
  }
}
