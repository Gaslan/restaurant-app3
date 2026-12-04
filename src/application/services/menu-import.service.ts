import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import { z } from "zod";
import {
  AI_IMPORT_MONTHLY_LIMITS,
  resolveSynchronizedVariationPrice,
  roundToTwoDecimals,
  type CreateCategoryInput,
  type CreateProductInput,
  type ExtractedMenuDraft,
  type ImportQuotaStatus,
  type Menu,
  type MenuImportCommitInput,
  type PlanCode,
  type PriceVariation,
  type Restaurant,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  QuotaExceededError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type {
  IAiUsageRepository,
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type {
  IMenuExtractorService,
  MenuSourceFile,
} from "@/core/services/menu-extractor.service";
import { commitMenuImportSchema } from "../validators/menu-import.schema";
import type { SubscriptionService } from "./subscription.service";

const MAX_SOURCE_FILES = 5;

function getCurrentMonthKey(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function resolveEffectivePlan(
  plan: PlanCode,
  status: string,
): PlanCode {
  if (status === "active" || status === "trialing") {
    return plan;
  }
  return "free";
}

function buildVariationsForCommit(
  rawVariations: ReadonlyArray<{ id: string; label: string; price: number }>,
): PriceVariation[] {
  if (rawVariations.length === 0) {
    return [];
  }

  let minIndex = 0;
  let minPrice = roundToTwoDecimals(rawVariations[0].price);
  for (let index = 1; index < rawVariations.length; index += 1) {
    const candidate = roundToTwoDecimals(rawVariations[index].price);
    if (candidate < minPrice) {
      minPrice = candidate;
      minIndex = index;
    }
  }

  return rawVariations.map((variation, index) => ({
    id: variation.id,
    label: variation.label.trim(),
    price: roundToTwoDecimals(variation.price),
    isDefault: index === minIndex,
  }));
}

export class MenuImportService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly aiUsageRepository: IAiUsageRepository,
    private readonly subscriptionService: SubscriptionService,
    private readonly menuExtractorService: IMenuExtractorService,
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

  async getImportQuotaStatus(userId: string): Promise<ImportQuotaStatus> {
    const monthKey = getCurrentMonthKey();
    const [subscription, used] = await Promise.all([
      this.subscriptionService.getOrCreateSubscription(userId),
      this.aiUsageRepository.getMonthlyImportCount(userId, monthKey),
    ]);

    const effectivePlan = resolveEffectivePlan(
      subscription.plan,
      subscription.status,
    );
    const limit = AI_IMPORT_MONTHLY_LIMITS[effectivePlan];
    const remaining = Math.max(0, limit - used);

    return {
      plan: effectivePlan,
      monthKey,
      used,
      limit,
      remaining,
      canImport: used < limit,
    };
  }

  async extractFromFiles(
    restaurantId: string,
    userId: string,
    files: MenuSourceFile[],
  ): Promise<{ draft: ExtractedMenuDraft; quota: ImportQuotaStatus }> {
    if (files.length === 0 || files.length > MAX_SOURCE_FILES) {
      throw new ValidationError(
        `En az 1, en fazla ${MAX_SOURCE_FILES} adet menü dosyası yükleyebilirsiniz.`,
      );
    }

    const [restaurant, quota] = await Promise.all([
      this.assertOwnedRestaurant(restaurantId, userId),
      this.getImportQuotaStatus(userId),
    ]);

    if (!quota.canImport) {
      throw new QuotaExceededError(
        `Bu ayki AI menü içe aktarma limitinize ulaştınız (${quota.used}/${quota.limit}).`,
      );
    }

    const draft = await this.menuExtractorService.extractMenuDraft(files, {
      currency: restaurant.currency,
      restaurantName: restaurant.name,
    });

    const nextUsed = await this.aiUsageRepository.incrementMonthlyImportCount(
      userId,
      quota.monthKey,
    );

    const updatedQuota: ImportQuotaStatus = {
      ...quota,
      used: nextUsed,
      remaining: Math.max(0, quota.limit - nextUsed),
      canImport: nextUsed < quota.limit,
    };

    return {
      draft,
      quota: updatedQuota,
    };
  }

  async commitDraft(
    restaurantId: string,
    userId: string,
    input: MenuImportCommitInput,
  ): Promise<{
    menuId: string;
    restaurantSlug: string;
    categoriesCount: number;
    productsCount: number;
  }> {
    const parsed = commitMenuImportSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Lütfen içe aktarma taslağındaki alanları kontrol edin.",
        z.flattenError(parsed.error).fieldErrors,
      );
    }

    const restaurant = await this.assertOwnedRestaurant(restaurantId, userId);
    const {
      targetMode,
      existingMenuId,
      newMenuName,
      newMenuDescription,
      importAsActive,
      categories,
    } = parsed.data;

    let targetMenu: Menu;
    let lastCategorySortOrder: string | null = null;

    if (targetMode === "new_menu") {
      const existingMenus =
        await this.menuRepository.findByRestaurant(restaurantId);
      const lastMenuSortOrder = existingMenus.at(-1)?.sortOrder ?? null;
      const menuSortOrder = generateKeyBetween(lastMenuSortOrder, null);

      targetMenu = await this.menuRepository.create({
        restaurantId,
        ownerId: userId,
        name: newMenuName!.trim(),
        description: newMenuDescription,
        isActive: importAsActive,
        sortOrder: menuSortOrder,
      });
    } else {
      const existingMenu = await this.menuRepository.findById(existingMenuId!);
      if (!existingMenu || existingMenu.restaurantId !== restaurantId) {
        throw new NotFoundError("Hedef menü bulunamadı.");
      }
      if (existingMenu.ownerId !== userId) {
        throw new ForbiddenError("Bu menüye erişim yetkiniz bulunmuyor.");
      }

      targetMenu = existingMenu;
      const existingCategories = await this.categoryRepository.findByMenu(
        targetMenu.id,
      );
      lastCategorySortOrder = existingCategories.at(-1)?.sortOrder ?? null;
    }

    const categorySortKeys = generateNKeysBetween(
      lastCategorySortOrder,
      null,
      categories.length,
    );

    const categoryInputs: CreateCategoryInput[] = categories.map(
      (category, index) => ({
        restaurantId,
        menuId: targetMenu.id,
        ownerId: userId,
        name: category.name,
        description: category.description,
        image: null,
        isActive: importAsActive,
        sortOrder: categorySortKeys[index],
      }),
    );

    const createdCategories =
      await this.categoryRepository.bulkCreate(categoryInputs);

    const productInputs: CreateProductInput[] = [];
    for (let catIndex = 0; catIndex < categories.length; catIndex += 1) {
      const categoryDraft = categories[catIndex];
      const createdCategory = createdCategories[catIndex];
      const productSortKeys = generateNKeysBetween(
        null,
        null,
        categoryDraft.products.length,
      );

      for (
        let prodIndex = 0;
        prodIndex < categoryDraft.products.length;
        prodIndex += 1
      ) {
        const productDraft = categoryDraft.products[prodIndex];
        const variations = buildVariationsForCommit(productDraft.variations);
        const synchronizedPrice =
          variations.length > 0
            ? resolveSynchronizedVariationPrice(variations)
            : roundToTwoDecimals(productDraft.price);

        productInputs.push({
          restaurantId,
          menuId: targetMenu.id,
          categoryId: createdCategory.id,
          ownerId: userId,
          name: productDraft.name,
          description: productDraft.description,
          price: synchronizedPrice,
          image: null,
          variations,
          allergenKeys: productDraft.allergenKeys,
          dietaryKeys: productDraft.dietaryKeys,
          tagKeys: [],
          isActive: importAsActive,
          isSoldOut: false,
          sortOrder: productSortKeys[prodIndex],
        });
      }
    }

    const createdProducts =
      await this.productRepository.bulkCreate(productInputs);

    return {
      menuId: targetMenu.id,
      restaurantSlug: restaurant.slug,
      categoriesCount: createdCategories.length,
      productsCount: createdProducts.length,
    };
  }
}
