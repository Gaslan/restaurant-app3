import {
  buildProductPricePatch,
  type BulkPriceManualOverride,
  type BulkPricePreviewItem,
  type BulkPricePreviewResult,
  type BulkPriceRuleInput,
  type Category,
  type CurrencyCode,
  type Menu,
  type Product,
  type ProductPricePatch,
  type Restaurant,
} from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";

export interface PricingScopeCategoryOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface PricingScopeMenuOption {
  id: string;
  name: string;
  isActive: boolean;
  categories: PricingScopeCategoryOption[];
}

export interface PricingScopeOptions {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  currency: CurrencyCode;
  menus: PricingScopeMenuOption[];
}

interface ResolvedScopeComputation {
  restaurant: Restaurant;
  preview: BulkPricePreviewResult;
  changedPatches: ProductPricePatch[];
}

export class BulkPricingService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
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

  async getPricingScopeOptions(
    restaurantId: string,
    userId: string,
  ): Promise<PricingScopeOptions> {
    const [restaurant, allMenus] = await Promise.all([
      this.assertOwnedRestaurant(restaurantId, userId),
      this.menuRepository.findByRestaurant(restaurantId),
    ]);

    const ownedMenus = allMenus.filter(
      (menu) => menu.ownerId === userId && menu.restaurantId === restaurantId,
    );

    const categoryLists = await Promise.all(
      ownedMenus.map((menu) => this.categoryRepository.findByMenu(menu.id)),
    );

    const menus: PricingScopeMenuOption[] = ownedMenus.map((menu, index) => {
      const ownedCategories = (categoryLists[index] ?? []).filter(
        (category) =>
          category.ownerId === userId &&
          category.restaurantId === restaurantId &&
          category.menuId === menu.id,
      );

      return {
        id: menu.id,
        name: menu.name,
        isActive: menu.isActive,
        categories: ownedCategories.map((category) => ({
          id: category.id,
          name: category.name,
          isActive: category.isActive,
        })),
      };
    });

    return {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      currency: restaurant.currency,
      menus,
    };
  }

  private async resolveScopeComputation(
    restaurantId: string,
    userId: string,
    rule: BulkPriceRuleInput,
    overrides?: BulkPriceManualOverride[],
  ): Promise<ResolvedScopeComputation> {
    const restaurant = await this.assertOwnedRestaurant(restaurantId, userId);

    const menuMap = new Map<string, Menu>();
    const menuOrderMap = new Map<string, number>();
    const categoryMap = new Map<string, Category>();
    const categoryOrderMap = new Map<string, number>();
    let targetProducts: Product[] = [];

    if (rule.scope.type === "restaurant") {
      const [allMenus, allProducts] = await Promise.all([
        this.menuRepository.findByRestaurant(restaurantId),
        this.productRepository.findAllByRestaurant(restaurantId),
      ]);

      const ownedMenus = allMenus.filter(
        (menu) => menu.ownerId === userId && menu.restaurantId === restaurantId,
      );

      const categoryLists = await Promise.all(
        ownedMenus.map((menu) => this.categoryRepository.findByMenu(menu.id)),
      );

      ownedMenus.forEach((menu, menuIndex) => {
        menuMap.set(menu.id, menu);
        menuOrderMap.set(menu.id, menuIndex);

        const ownedCategories = (categoryLists[menuIndex] ?? []).filter(
          (category) =>
            category.ownerId === userId &&
            category.restaurantId === restaurantId &&
            category.menuId === menu.id,
        );

        ownedCategories.forEach((category, categoryIndex) => {
          categoryMap.set(category.id, category);
          categoryOrderMap.set(category.id, categoryIndex);
        });
      });

      targetProducts = allProducts.filter(
        (product) =>
          product.ownerId === userId && product.restaurantId === restaurantId,
      );
    } else if (rule.scope.type === "menu") {
      const { menuId } = rule.scope;
      const [menu, allCategories, allProducts] = await Promise.all([
        this.menuRepository.findById(menuId),
        this.categoryRepository.findByMenu(menuId),
        this.productRepository.findAllByMenu(menuId),
      ]);

      if (!menu || menu.restaurantId !== restaurantId) {
        throw new NotFoundError("Menü bulunamadı.");
      }
      if (menu.ownerId !== userId) {
        throw new ForbiddenError("Bu menüye erişim yetkiniz bulunmuyor.");
      }

      menuMap.set(menu.id, menu);
      menuOrderMap.set(menu.id, 0);

      const ownedCategories = allCategories.filter(
        (category) =>
          category.ownerId === userId &&
          category.restaurantId === restaurantId &&
          category.menuId === menu.id,
      );

      ownedCategories.forEach((category, categoryIndex) => {
        categoryMap.set(category.id, category);
        categoryOrderMap.set(category.id, categoryIndex);
      });

      targetProducts = allProducts.filter(
        (product) =>
          product.ownerId === userId &&
          product.restaurantId === restaurantId &&
          product.menuId === menu.id,
      );
    } else {
      const { menuId, categoryId } = rule.scope;
      const [menu, category, allProducts] = await Promise.all([
        this.menuRepository.findById(menuId),
        this.categoryRepository.findById(categoryId),
        this.productRepository.findByCategory(categoryId),
      ]);

      if (!menu || menu.restaurantId !== restaurantId) {
        throw new NotFoundError("Menü bulunamadı.");
      }
      if (menu.ownerId !== userId) {
        throw new ForbiddenError("Bu menüye erişim yetkiniz bulunmuyor.");
      }

      if (
        !category ||
        category.restaurantId !== restaurantId ||
        category.menuId !== menu.id
      ) {
        throw new NotFoundError("Kategori bulunamadı.");
      }
      if (category.ownerId !== userId) {
        throw new ForbiddenError("Bu kategoriye erişim yetkiniz bulunmuyor.");
      }

      menuMap.set(menu.id, menu);
      menuOrderMap.set(menu.id, 0);
      categoryMap.set(category.id, category);
      categoryOrderMap.set(category.id, 0);

      targetProducts = allProducts.filter(
        (product) =>
          product.ownerId === userId &&
          product.restaurantId === restaurantId &&
          product.menuId === menu.id &&
          product.categoryId === category.id,
      );
    }

    const filteredProducts = targetProducts
      .filter((product) => (rule.includeInactive ? true : product.isActive))
      .sort((a, b) => {
        const menuOrderA =
          menuOrderMap.get(a.menuId) ?? Number.MAX_SAFE_INTEGER;
        const menuOrderB =
          menuOrderMap.get(b.menuId) ?? Number.MAX_SAFE_INTEGER;
        if (menuOrderA !== menuOrderB) {
          return menuOrderA - menuOrderB;
        }

        const catOrderA =
          categoryOrderMap.get(a.categoryId) ?? Number.MAX_SAFE_INTEGER;
        const catOrderB =
          categoryOrderMap.get(b.categoryId) ?? Number.MAX_SAFE_INTEGER;
        if (catOrderA !== catOrderB) {
          return catOrderA - catOrderB;
        }

        return a.sortOrder < b.sortOrder
          ? -1
          : a.sortOrder > b.sortOrder
            ? 1
            : 0;
      });

    const overrideMap = new Map<string, BulkPriceManualOverride>();
    if (overrides && overrides.length > 0) {
      for (const item of overrides) {
        overrideMap.set(item.productId, item);
      }
    }

    const items: BulkPricePreviewItem[] = [];
    const changedPatches: ProductPricePatch[] = [];

    for (const product of filteredProducts) {
      const matchedOverride = overrideMap.get(product.id);
      const result = buildProductPricePatch(
        product,
        {
          mode: rule.mode,
          amount: rule.amount,
          rounding: rule.rounding,
          includeOptionGroups: rule.includeOptionGroups,
        },
        matchedOverride,
      );

      if (result.hasChanges) {
        changedPatches.push(result.patch);
      }

      items.push({
        productId: product.id,
        productName: product.name,
        categoryName: categoryMap.get(product.categoryId)?.name ?? "-",
        menuName: menuMap.get(product.menuId)?.name ?? "-",
        isActive: product.isActive,
        oldPrice: result.oldPrice,
        newPrice: result.newPrice,
        priceDiff: result.priceDiff,
        variations: result.variations,
        variationChanges: result.variationChanges,
        optionChangesCount: result.optionChangesCount,
      });
    }

    return {
      restaurant,
      preview: {
        currency: restaurant.currency,
        totalMatchedProducts: items.length,
        changedProductsCount: changedPatches.length,
        items,
      },
      changedPatches,
    };
  }

  async previewBulkPriceUpdate(
    restaurantId: string,
    userId: string,
    rule: BulkPriceRuleInput,
  ): Promise<BulkPricePreviewResult> {
    const { preview } = await this.resolveScopeComputation(
      restaurantId,
      userId,
      rule,
    );
    return preview;
  }

  async applyBulkPriceUpdate(
    restaurantId: string,
    userId: string,
    rule: BulkPriceRuleInput,
    overrides?: BulkPriceManualOverride[],
  ): Promise<{ updatedCount: number; restaurantSlug: string }> {
    const { restaurant, changedPatches } = await this.resolveScopeComputation(
      restaurantId,
      userId,
      rule,
      overrides,
    );

    if (changedPatches.length === 0) {
      return {
        updatedCount: 0,
        restaurantSlug: restaurant.slug,
      };
    }

    const updatedCount = await this.productRepository.bulkUpdatePrices(
      userId,
      changedPatches,
    );

    return {
      updatedCount,
      restaurantSlug: restaurant.slug,
    };
  }
}
