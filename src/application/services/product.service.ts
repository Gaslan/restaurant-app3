import { generateKeyBetween } from "fractional-indexing";
import { z } from "zod";
import {
  roundToTwoDecimals,
  type Category,
  type Menu,
  type PriceVariation,
  type Product,
  type Restaurant,
} from "@/core/domain";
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
  createProductSchema,
  moveProductSchema,
  reorderProductSchema,
  toggleProductActiveSchema,
  toggleProductSoldOutSchema,
  updateProductPriceSchema,
  updateProductSchema,
  type CreateProductFormInput,
  type MoveProductInput,
  type UpdateProductFormInput,
} from "../validators/product.schema";
import {
  assertImageAssetBelongsToRestaurant,
  isOwnedCloudinaryPublicId,
} from "../validators/restaurant.schema";

function roundPrice(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizeVariations(variations: PriceVariation[]): PriceVariation[] {
  let seenDefault = false;
  return variations.map((variation) => {
    const isDefault = Boolean(variation.isDefault) && !seenDefault;
    if (isDefault) {
      seenDefault = true;
    }
    return {
      id: variation.id,
      label: variation.label,
      price: roundPrice(variation.price),
      isDefault,
    };
  });
}

function resolveSynchronizedPrice(
  basePrice: number,
  variations: PriceVariation[],
): number {
  if (variations.length === 0) {
    return roundPrice(basePrice);
  }

  const defaultVariation = variations.find((item) => item.isDefault);
  if (defaultVariation) {
    return roundPrice(defaultVariation.price);
  }

  let minPrice = variations[0].price;
  for (let index = 1; index < variations.length; index += 1) {
    if (variations[index].price < minPrice) {
      minPrice = variations[index].price;
    }
  }
  return roundPrice(minPrice);
}

export class ProductService {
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

  private async assertOwnedProductContext(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
  ): Promise<{
    restaurant: Restaurant;
    menu: Menu;
    category: Category;
    product: Product;
  }> {
    const [restaurant, menu, category, product] = await Promise.all([
      this.restaurantRepository.findById(restaurantId),
      this.menuRepository.findById(menuId),
      this.categoryRepository.findById(categoryId),
      this.productRepository.findById(productId),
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

    if (
      !product ||
      product.restaurantId !== restaurantId ||
      product.menuId !== menuId ||
      product.categoryId !== categoryId
    ) {
      throw new NotFoundError("Ürün bulunamadı.");
    }
    if (product.ownerId !== userId) {
      throw new ForbiddenError("Bu ürüne erişim yetkiniz bulunmuyor.");
    }

    return { restaurant, menu, category, product };
  }

  async listProductsByMenu(
    restaurantId: string,
    menuId: string,
    userId: string,
  ): Promise<Product[]> {
    await this.assertOwnedMenuContext(restaurantId, menuId, userId);
    const products = await this.productRepository.findByMenu(menuId);
    return products.filter(
      (product) =>
        product.ownerId === userId &&
        product.restaurantId === restaurantId &&
        product.menuId === menuId,
    );
  }

  async listProducts(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
  ): Promise<Product[]> {
    await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );
    return this.productRepository.findByCategory(categoryId);
  }

  async getOwnedProduct(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
  ): Promise<Product> {
    const { product } = await this.assertOwnedProductContext(
      restaurantId,
      menuId,
      categoryId,
      productId,
      userId,
    );
    return product;
  }

  async createProduct(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    userId: string,
    input: CreateProductFormInput,
  ): Promise<{ product: Product; restaurantSlug: string }> {
    const parsed = createProductSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen ürün formundaki alanları kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedCategoryContext(
      restaurantId,
      menuId,
      categoryId,
      userId,
    );

    assertImageAssetBelongsToRestaurant(
      parsed.data.image,
      restaurantId,
      "products",
    );

    const existing = await this.productRepository.findByCategory(categoryId);
    const lastOrder = existing.at(-1)?.sortOrder ?? null;
    const sortOrder = generateKeyBetween(lastOrder, null);

    const variations = normalizeVariations(parsed.data.variations);
    const synchronizedPrice = resolveSynchronizedPrice(
      parsed.data.price,
      variations,
    );

    const product = await this.productRepository.create({
      restaurantId,
      menuId,
      categoryId,
      ownerId: userId,
      name: parsed.data.name,
      description: parsed.data.description,
      price: synchronizedPrice,
      image: parsed.data.image,
      variations,
      allergenKeys: parsed.data.allergenKeys,
      dietaryKeys: parsed.data.dietaryKeys,
      tagKeys: parsed.data.tagKeys,
      isActive: parsed.data.isActive,
      isSoldOut: parsed.data.isSoldOut,
      sortOrder,
    });

    return {
      product,
      restaurantSlug: restaurant.slug,
    };
  }

  async updateProduct(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
    input: UpdateProductFormInput,
  ): Promise<{ product: Product; restaurantSlug: string }> {
    const parsed = updateProductSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen ürün formundaki alanları kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant, product: existing } =
      await this.assertOwnedProductContext(
        restaurantId,
        menuId,
        categoryId,
        productId,
        userId,
      );

    assertImageAssetBelongsToRestaurant(
      parsed.data.image,
      restaurantId,
      "products",
    );

    const variations = normalizeVariations(parsed.data.variations);
    const synchronizedPrice = resolveSynchronizedPrice(
      parsed.data.price,
      variations,
    );

    let categoryChangeUpdates: { categoryId?: string; sortOrder?: string } = {};
    const requestedCategoryId = parsed.data.targetCategoryId;
    if (requestedCategoryId && requestedCategoryId !== categoryId) {
      await this.assertOwnedCategoryContext(
        restaurantId,
        menuId,
        requestedCategoryId,
        userId,
      );
      const existingInTarget =
        await this.productRepository.findByCategory(requestedCategoryId);
      const lastOrder = existingInTarget.at(-1)?.sortOrder ?? null;
      const nextSortOrder = generateKeyBetween(lastOrder, null);
      categoryChangeUpdates = {
        categoryId: requestedCategoryId,
        sortOrder: nextSortOrder,
      };
    }

    const updated = await this.productRepository.update(productId, userId, {
      ...categoryChangeUpdates,
      name: parsed.data.name,
      description: parsed.data.description,
      price: synchronizedPrice,
      image: parsed.data.image,
      variations,
      allergenKeys: parsed.data.allergenKeys,
      dietaryKeys: parsed.data.dietaryKeys,
      tagKeys: parsed.data.tagKeys,
      isActive: parsed.data.isActive,
      isSoldOut: parsed.data.isSoldOut,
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
          "[ProductService] Eski ürün görseli silinemedi:",
          cleanupError,
        );
      }
    }

    return {
      product: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async toggleProductActive(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
    isActive: boolean,
  ): Promise<{ product: Product; restaurantSlug: string }> {
    const parsed = toggleProductActiveSchema.safeParse({ isActive });
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen geçerli bir yayın durumu seçin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedProductContext(
      restaurantId,
      menuId,
      categoryId,
      productId,
      userId,
    );

    const updated = await this.productRepository.update(productId, userId, {
      isActive: parsed.data.isActive,
    });

    return {
      product: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async toggleProductSoldOut(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
    isSoldOut: boolean,
  ): Promise<{ product: Product; restaurantSlug: string }> {
    const parsed = toggleProductSoldOutSchema.safeParse({ isSoldOut });
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen geçerli bir stok durumu seçin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedProductContext(
      restaurantId,
      menuId,
      categoryId,
      productId,
      userId,
    );

    const updated = await this.productRepository.update(productId, userId, {
      isSoldOut: parsed.data.isSoldOut,
    });

    return {
      product: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async updateProductPrice(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
    price: number,
  ): Promise<{ product: Product; restaurantSlug: string }> {
    const parsed = updateProductPriceSchema.safeParse({ price });
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen geçerli bir fiyat girin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant, product: existing } =
      await this.assertOwnedProductContext(
        restaurantId,
        menuId,
        categoryId,
        productId,
        userId,
      );

    if (existing.variations.length > 0) {
      throw new ValidationError(
        "Fiyat varyasyonu bulunan ürünlerin fiyatları ürün düzenleme ekranından güncellenmelidir.",
      );
    }

    const updated = await this.productRepository.update(productId, userId, {
      price: roundToTwoDecimals(parsed.data.price),
    });

    return {
      product: updated,
      restaurantSlug: restaurant.slug,
    };
  }

  async reorderProduct(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
    prevSortOrder: string | null,
    nextSortOrder: string | null,
  ): Promise<{ sortOrder: string; restaurantSlug: string }> {
    const parsed = reorderProductSchema.safeParse({
      itemId: productId,
      prevSortOrder,
      nextSortOrder,
    });
    if (!parsed.success) {
      throw new ValidationError(
        "Geçersiz sıralama bilgisi.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const { restaurant } = await this.assertOwnedProductContext(
      restaurantId,
      menuId,
      categoryId,
      productId,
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

    await this.productRepository.updateSortOrder(
      productId,
      userId,
      newSortOrder,
    );

    return {
      sortOrder: newSortOrder,
      restaurantSlug: restaurant.slug,
    };
  }

  async moveProduct(
    restaurantId: string,
    menuId: string,
    userId: string,
    input: MoveProductInput,
  ): Promise<{
    product: Product;
    previousCategoryId: string;
    restaurantSlug: string;
  }> {
    const parsed = moveProductSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Geçersiz taşıma veya sıralama bilgisi.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const [restaurant, menu, targetCategory, product] = await Promise.all([
      this.restaurantRepository.findById(restaurantId),
      this.menuRepository.findById(menuId),
      this.categoryRepository.findById(parsed.data.targetCategoryId),
      this.productRepository.findById(parsed.data.productId),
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
      !targetCategory ||
      targetCategory.restaurantId !== restaurantId ||
      targetCategory.menuId !== menuId
    ) {
      throw new NotFoundError("Hedef kategori bulunamadı.");
    }
    if (targetCategory.ownerId !== userId) {
      throw new ForbiddenError("Hedef kategoriye erişim yetkiniz bulunmuyor.");
    }

    if (
      !product ||
      product.restaurantId !== restaurantId ||
      product.menuId !== menuId
    ) {
      throw new NotFoundError("Ürün bulunamadı.");
    }
    if (product.ownerId !== userId) {
      throw new ForbiddenError("Bu ürüne erişim yetkiniz bulunmuyor.");
    }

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

    const previousCategoryId = product.categoryId;
    const updated = await this.productRepository.update(product.id, userId, {
      categoryId: targetCategory.id,
      sortOrder: newSortOrder,
    });

    return {
      product: updated,
      previousCategoryId,
      restaurantSlug: restaurant.slug,
    };
  }

  async deleteProduct(
    restaurantId: string,
    menuId: string,
    categoryId: string,
    productId: string,
    userId: string,
  ): Promise<{ restaurantSlug: string }> {
    const { restaurant, product } = await this.assertOwnedProductContext(
      restaurantId,
      menuId,
      categoryId,
      productId,
      userId,
    );

    if (
      product.image?.publicId &&
      isOwnedCloudinaryPublicId(product.image.publicId, restaurantId)
    ) {
      try {
        await this.storageService.deleteImage(product.image.publicId);
      } catch (cleanupError) {
        console.error(
          "[ProductService] Ürün görseli silinemedi:",
          cleanupError,
        );
      }
    }

    await this.productRepository.delete(product.id, userId);

    return {
      restaurantSlug: restaurant.slug,
    };
  }
}
