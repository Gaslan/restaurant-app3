import {
  AI_TRANSLATION_MONTHLY_LIMITS,
  TARGET_LOCALE_CODES,
  type AutoTranslateResult,
  type Category,
  type LocaleCode,
  type LocaleCoverageSummary,
  type LocaleTranslationBundle,
  type LocalizedTextFields,
  type Menu,
  type PlanCode,
  type Product,
  type ProductLocalizedFields,
  type Restaurant,
  type TargetLocaleCode,
  type TranslatableRestaurantSnapshot,
  type TranslationMode,
  type TranslationQuotaStatus,
  type TranslationWorkspaceData,
} from "@/core/domain";
import {
  ForbiddenError,
  QuotaExceededError,
} from "@/core/errors/domain-errors";
import type {
  IAiUsageRepository,
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type { IMenuTranslatorService } from "@/core/services/menu-translator.service";
import type { SaveManualTranslationsInput } from "../validators/translation.schema";
import type { RestaurantService } from "./restaurant.service";
import type { SubscriptionService } from "./subscription.service";

function getCurrentMonthKey(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function resolveEffectivePlan(plan: PlanCode, status: string): PlanCode {
  if (status === "active" || status === "trialing") {
    return plan;
  }
  return "free";
}

function normalizeOptionalText(value: string | undefined): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeStringRecord(
  record: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!record) {
    return undefined;
  }
  const next: Record<string, string> = {};
  let hasEntries = false;
  for (const [key, value] of Object.entries(record)) {
    const trimmed = normalizeOptionalText(value);
    if (trimmed) {
      next[key] = trimmed;
      hasEntries = true;
    }
  }
  return hasEntries ? next : undefined;
}

function areStringRecordsEqual(
  a: Record<string, string> | undefined,
  b: Record<string, string> | undefined,
): boolean {
  const entriesA = Object.entries(a ?? {});
  const entriesB = Object.entries(b ?? {});
  if (entriesA.length !== entriesB.length) {
    return false;
  }
  const mapB = new Map(entriesB);
  for (const [key, value] of entriesA) {
    if (mapB.get(key) !== value) {
      return false;
    }
  }
  return true;
}

function isTextItemTranslated(
  sourceName: string,
  sourceDescription: string,
  fields: LocalizedTextFields | undefined,
): boolean {
  if (!normalizeOptionalText(fields?.name)) {
    return false;
  }
  if (
    normalizeOptionalText(sourceDescription) &&
    !normalizeOptionalText(fields?.description)
  ) {
    return false;
  }
  return true;
}

function isProductTranslated(
  product: Product,
  fields: ProductLocalizedFields | undefined,
): boolean {
  if (!isTextItemTranslated(product.name, product.description, fields)) {
    return false;
  }

  for (const variation of product.variations) {
    if (!normalizeOptionalText(fields?.variationLabels?.[variation.id])) {
      return false;
    }
  }

  for (const group of product.optionGroups ?? []) {
    if (!normalizeOptionalText(fields?.optionGroupNames?.[group.id])) {
      return false;
    }
    for (const option of group.options) {
      if (!normalizeOptionalText(fields?.optionItemNames?.[option.id])) {
        return false;
      }
    }
  }

  return true;
}

function computeLocaleCoverage(
  locale: TargetLocaleCode,
  restaurant: Restaurant,
  menus: Menu[],
  categories: Category[],
  products: Product[],
): LocaleCoverageSummary {
  const enabledSet = new Set(restaurant.enabledLocales ?? ["tr"]);
  let totalItems = 0;
  let translatedItems = 0;

  if (normalizeOptionalText(restaurant.description)) {
    totalItems += 1;
    if (
      normalizeOptionalText(restaurant.translations?.[locale]?.description)
    ) {
      translatedItems += 1;
    }
  }

  for (const menu of menus) {
    totalItems += 1;
    if (
      isTextItemTranslated(
        menu.name,
        menu.description,
        menu.translations?.[locale],
      )
    ) {
      translatedItems += 1;
    }
  }

  for (const category of categories) {
    totalItems += 1;
    if (
      isTextItemTranslated(
        category.name,
        category.description,
        category.translations?.[locale],
      )
    ) {
      translatedItems += 1;
    }
  }

  for (const product of products) {
    totalItems += 1;
    if (isProductTranslated(product, product.translations?.[locale])) {
      translatedItems += 1;
    }
  }

  const coveragePercent =
    totalItems === 0 ? 100 : Math.round((translatedItems / totalItems) * 100);

  return {
    locale,
    isPublished: enabledSet.has(locale),
    totalItems,
    translatedItems,
    coveragePercent,
  };
}

function buildLocaleBundle(
  locale: TargetLocaleCode,
  restaurant: Restaurant,
  menus: Menu[],
  categories: Category[],
  products: Product[],
): LocaleTranslationBundle {
  const slogan = normalizeOptionalText(
    restaurant.translations?.[locale]?.description,
  );

  const menuTranslations: Record<string, LocalizedTextFields> = {};
  for (const menu of menus) {
    const entry = menu.translations?.[locale];
    if (entry) {
      menuTranslations[menu.id] = {
        ...(normalizeOptionalText(entry.name)
          ? { name: entry.name!.trim() }
          : {}),
        ...(normalizeOptionalText(entry.description)
          ? { description: entry.description!.trim() }
          : {}),
      };
    }
  }

  const categoryTranslations: Record<string, LocalizedTextFields> = {};
  for (const category of categories) {
    const entry = category.translations?.[locale];
    if (entry) {
      categoryTranslations[category.id] = {
        ...(normalizeOptionalText(entry.name)
          ? { name: entry.name!.trim() }
          : {}),
        ...(normalizeOptionalText(entry.description)
          ? { description: entry.description!.trim() }
          : {}),
      };
    }
  }

  const productTranslations: Record<string, ProductLocalizedFields> = {};
  for (const product of products) {
    const entry = product.translations?.[locale];
    if (entry) {
      const variationLabels = normalizeStringRecord(entry.variationLabels);
      const optionGroupNames = normalizeStringRecord(entry.optionGroupNames);
      const optionItemNames = normalizeStringRecord(entry.optionItemNames);

      productTranslations[product.id] = {
        ...(normalizeOptionalText(entry.name)
          ? { name: entry.name!.trim() }
          : {}),
        ...(normalizeOptionalText(entry.description)
          ? { description: entry.description!.trim() }
          : {}),
        ...(variationLabels ? { variationLabels } : {}),
        ...(optionGroupNames ? { optionGroupNames } : {}),
        ...(optionItemNames ? { optionItemNames } : {}),
      };
    }
  }

  return {
    ...(slogan ? { slogan } : {}),
    menus: menuTranslations,
    categories: categoryTranslations,
    products: productTranslations,
  };
}

function buildSnapshot(
  restaurant: Restaurant,
  menus: Menu[],
  categories: Category[],
  products: Product[],
): TranslatableRestaurantSnapshot {
  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    slug: restaurant.slug,
    slogan: restaurant.description,
    enabledLocales: restaurant.enabledLocales ?? ["tr"],
    menus: menus.map((menu) => ({
      id: menu.id,
      name: menu.name,
      description: menu.description,
      isActive: menu.isActive,
      sortOrder: menu.sortOrder,
    })),
    categories: categories.map((category) => ({
      id: category.id,
      menuId: category.menuId,
      name: category.name,
      description: category.description,
      isActive: category.isActive,
      sortOrder: category.sortOrder,
    })),
    products: products.map((product) => ({
      id: product.id,
      menuId: product.menuId,
      categoryId: product.categoryId,
      name: product.name,
      description: product.description,
      isActive: product.isActive,
      sortOrder: product.sortOrder,
      variations: product.variations.map((v) => ({
        id: v.id,
        label: v.label,
      })),
      optionGroups: (product.optionGroups ?? []).map((group) => ({
        id: group.id,
        name: group.name,
        options: group.options.map((opt) => ({
          id: opt.id,
          label: opt.label,
        })),
      })),
    })),
  };
}

function mergeTextFields(
  mode: TranslationMode,
  existing: LocalizedTextFields | undefined,
  generated: LocalizedTextFields,
  sourceDescription: string,
): LocalizedTextFields {
  if (mode === "overwrite_all") {
    const name = normalizeOptionalText(generated.name);
    const description = normalizeOptionalText(sourceDescription)
      ? normalizeOptionalText(generated.description)
      : undefined;
    return {
      ...(name ? { name } : {}),
      ...(description ? { description } : {}),
    };
  }

  const name =
    normalizeOptionalText(existing?.name) ??
    normalizeOptionalText(generated.name);
  const description = normalizeOptionalText(sourceDescription)
    ? (normalizeOptionalText(existing?.description) ??
      normalizeOptionalText(generated.description))
    : undefined;

  return {
    ...(name ? { name } : {}),
    ...(description ? { description } : {}),
  };
}

function mergeStringRecord(
  mode: TranslationMode,
  allowedIds: readonly string[],
  existing: Record<string, string> | undefined,
  generated: Record<string, string> | undefined,
): Record<string, string> | undefined {
  const result: Record<string, string> = {};
  let hasEntries = false;

  for (const id of allowedIds) {
    const value =
      mode === "overwrite_all"
        ? normalizeOptionalText(generated?.[id])
        : (normalizeOptionalText(existing?.[id]) ??
          normalizeOptionalText(generated?.[id]));
    if (value) {
      result[id] = value;
      hasEntries = true;
    }
  }

  return hasEntries ? result : undefined;
}

export class TranslationService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly aiUsageRepository: IAiUsageRepository,
    private readonly subscriptionService: SubscriptionService,
    private readonly menuTranslatorService: IMenuTranslatorService,
    private readonly restaurantService: RestaurantService,
  ) {}

  async getTranslationQuotaStatus(
    userId: string,
  ): Promise<TranslationQuotaStatus> {
    const monthKey = getCurrentMonthKey();
    const [subscription, used] = await Promise.all([
      this.subscriptionService.getOrCreateSubscription(userId),
      this.aiUsageRepository.getMonthlyTranslationCount(userId, monthKey),
    ]);

    const effectivePlan = resolveEffectivePlan(
      subscription.plan,
      subscription.status,
    );
    const limit = AI_TRANSLATION_MONTHLY_LIMITS[effectivePlan];
    const remaining = Math.max(0, limit - used);

    return {
      plan: effectivePlan,
      monthKey,
      used,
      limit,
      remaining,
      canTranslate: used < limit,
    };
  }

  async getTranslationWorkspace(
    restaurantId: string,
    userId: string,
    activeLocale: TargetLocaleCode,
  ): Promise<TranslationWorkspaceData> {
    const restaurant = await this.restaurantService.getOwnedRestaurant(
      restaurantId,
      userId,
    );

    const [menus, categories, products, quota] = await Promise.all([
      this.menuRepository.findByRestaurant(restaurant.id),
      this.categoryRepository.findAllByRestaurant(restaurant.id),
      this.productRepository.findAllByRestaurant(restaurant.id),
      this.getTranslationQuotaStatus(userId),
    ]);

    const coverages = TARGET_LOCALE_CODES.map((locale) =>
      computeLocaleCoverage(locale, restaurant, menus, categories, products),
    );

    return {
      activeLocale,
      snapshot: buildSnapshot(restaurant, menus, categories, products),
      coverages,
      translations: buildLocaleBundle(
        activeLocale,
        restaurant,
        menus,
        categories,
        products,
      ),
      quota,
    };
  }

  async autoTranslateRestaurant(
    restaurantId: string,
    userId: string,
    targetLocale: TargetLocaleCode,
    mode: TranslationMode,
  ): Promise<AutoTranslateResult> {
    const [restaurant, quota] = await Promise.all([
      this.restaurantService.getOwnedRestaurant(restaurantId, userId),
      this.getTranslationQuotaStatus(userId),
    ]);

    if (!quota.canTranslate) {
      throw new QuotaExceededError(
        `Bu ayki AI çeviri limitinize ulaştınız (${quota.used}/${quota.limit}).`,
      );
    }

    const [menus, categories, products] = await Promise.all([
      this.menuRepository.findByRestaurant(restaurant.id),
      this.categoryRepository.findAllByRestaurant(restaurant.id),
      this.productRepository.findAllByRestaurant(restaurant.id),
    ]);

    const sourceSlogan = normalizeOptionalText(restaurant.description);
    const needsSlogan =
      Boolean(sourceSlogan) &&
      (mode === "overwrite_all" ||
        !normalizeOptionalText(
          restaurant.translations?.[targetLocale]?.description,
        ));

    const menusToTranslate =
      mode === "overwrite_all"
        ? menus
        : menus.filter(
            (menu) =>
              !isTextItemTranslated(
                menu.name,
                menu.description,
                menu.translations?.[targetLocale],
              ),
          );

    const categoriesToTranslate =
      mode === "overwrite_all"
        ? categories
        : categories.filter(
            (category) =>
              !isTextItemTranslated(
                category.name,
                category.description,
                category.translations?.[targetLocale],
              ),
          );

    const productsToTranslate =
      mode === "overwrite_all"
        ? products
        : products.filter(
            (product) =>
              !isProductTranslated(
                product,
                product.translations?.[targetLocale],
              ),
          );

    if (
      !needsSlogan &&
      menusToTranslate.length === 0 &&
      categoriesToTranslate.length === 0 &&
      productsToTranslate.length === 0
    ) {
      return {
        targetLocale,
        translatedCount: 0,
        skippedAll: true,
        restaurantSlug: restaurant.slug,
        quota,
        translations: buildLocaleBundle(
          targetLocale,
          restaurant,
          menus,
          categories,
          products,
        ),
        coverages: TARGET_LOCALE_CODES.map((locale) =>
          computeLocaleCoverage(locale, restaurant, menus, categories, products),
        ),
      };
    }

    const generated = await this.menuTranslatorService.translateBundle({
      restaurantName: restaurant.name,
      targetLocale,
      ...(needsSlogan ? { slogan: sourceSlogan } : {}),
      menus: menusToTranslate.map((menu) => ({
        id: menu.id,
        name: menu.name,
        description: menu.description,
      })),
      categories: categoriesToTranslate.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
      })),
      products: productsToTranslate.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        variations: product.variations.map((v) => ({
          id: v.id,
          label: v.label,
        })),
        optionGroups: (product.optionGroups ?? []).map((group) => ({
          id: group.id,
          name: group.name,
          options: group.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
          })),
        })),
      })),
    });

    const menuUpdates: Array<{ id: string; fields: LocalizedTextFields }> = [];
    for (const menu of menusToTranslate) {
      const generatedFields = generated.menus[menu.id];
      if (!generatedFields) {
        continue;
      }
      const merged = mergeTextFields(
        mode,
        menu.translations?.[targetLocale],
        generatedFields,
        menu.description,
      );
      if (merged.name || merged.description) {
        menuUpdates.push({ id: menu.id, fields: merged });
      }
    }

    const categoryUpdates: Array<{ id: string; fields: LocalizedTextFields }> =
      [];
    for (const category of categoriesToTranslate) {
      const generatedFields = generated.categories[category.id];
      if (!generatedFields) {
        continue;
      }
      const merged = mergeTextFields(
        mode,
        category.translations?.[targetLocale],
        generatedFields,
        category.description,
      );
      if (merged.name || merged.description) {
        categoryUpdates.push({ id: category.id, fields: merged });
      }
    }

    const productUpdates: Array<{
      id: string;
      fields: ProductLocalizedFields;
    }> = [];
    for (const product of productsToTranslate) {
      const generatedFields = generated.products[product.id];
      if (!generatedFields) {
        continue;
      }
      const existing = product.translations?.[targetLocale];
      const textFields = mergeTextFields(
        mode,
        existing,
        generatedFields,
        product.description,
      );

      const variationLabels = mergeStringRecord(
        mode,
        product.variations.map((v) => v.id),
        existing?.variationLabels,
        generatedFields.variationLabels,
      );
      const optionGroupNames = mergeStringRecord(
        mode,
        (product.optionGroups ?? []).map((g) => g.id),
        existing?.optionGroupNames,
        generatedFields.optionGroupNames,
      );
      const optionItemNames = mergeStringRecord(
        mode,
        (product.optionGroups ?? []).flatMap((g) =>
          g.options.map((o) => o.id),
        ),
        existing?.optionItemNames,
        generatedFields.optionItemNames,
      );

      const mergedProduct: ProductLocalizedFields = {
        ...textFields,
        ...(variationLabels ? { variationLabels } : {}),
        ...(optionGroupNames ? { optionGroupNames } : {}),
        ...(optionItemNames ? { optionItemNames } : {}),
      };

      if (Object.keys(mergedProduct).length > 0) {
        productUpdates.push({ id: product.id, fields: mergedProduct });
      }
    }

    const nextSlogan = needsSlogan
      ? normalizeOptionalText(generated.slogan)
      : undefined;

    const persistPromises: Promise<unknown>[] = [];
    if (needsSlogan && nextSlogan) {
      persistPromises.push(
        this.restaurantRepository.updateLocaleTranslation(
          restaurant.id,
          userId,
          targetLocale,
          { slogan: nextSlogan },
        ),
      );
    }
    if (menuUpdates.length > 0) {
      persistPromises.push(
        this.menuRepository.bulkUpdateLocaleTranslations(
          userId,
          targetLocale,
          menuUpdates,
        ),
      );
    }
    if (categoryUpdates.length > 0) {
      persistPromises.push(
        this.categoryRepository.bulkUpdateLocaleTranslations(
          userId,
          targetLocale,
          categoryUpdates,
        ),
      );
    }
    if (productUpdates.length > 0) {
      persistPromises.push(
        this.productRepository.bulkUpdateLocaleTranslations(
          userId,
          targetLocale,
          productUpdates,
        ),
      );
    }

    await Promise.all(persistPromises);

    const nextUsed =
      await this.aiUsageRepository.incrementMonthlyTranslationCount(
        userId,
        quota.monthKey,
      );

    const updatedQuota: TranslationQuotaStatus = {
      ...quota,
      used: nextUsed,
      remaining: Math.max(0, quota.limit - nextUsed),
      canTranslate: nextUsed < quota.limit,
    };

    const translatedCount =
      (needsSlogan && nextSlogan ? 1 : 0) +
      menuUpdates.length +
      categoryUpdates.length +
      productUpdates.length;

    const menuUpdateMap = new Map(
      menuUpdates.map((entry) => [entry.id, entry.fields]),
    );
    const categoryUpdateMap = new Map(
      categoryUpdates.map((entry) => [entry.id, entry.fields]),
    );
    const productUpdateMap = new Map(
      productUpdates.map((entry) => [entry.id, entry.fields]),
    );

    const updatedRestaurant: Restaurant =
      needsSlogan && nextSlogan
        ? {
            ...restaurant,
            translations: {
              ...restaurant.translations,
              [targetLocale]: {
                ...restaurant.translations?.[targetLocale],
                description: nextSlogan,
              },
            },
          }
        : restaurant;

    const updatedMenus: Menu[] = menus.map((menu) => {
      const updatedFields = menuUpdateMap.get(menu.id);
      if (!updatedFields) return menu;
      return {
        ...menu,
        translations: {
          ...menu.translations,
          [targetLocale]: updatedFields,
        },
      };
    });

    const updatedCategories: Category[] = categories.map((category) => {
      const updatedFields = categoryUpdateMap.get(category.id);
      if (!updatedFields) return category;
      return {
        ...category,
        translations: {
          ...category.translations,
          [targetLocale]: updatedFields,
        },
      };
    });

    const updatedProducts: Product[] = products.map((product) => {
      const updatedFields = productUpdateMap.get(product.id);
      if (!updatedFields) return product;
      return {
        ...product,
        translations: {
          ...product.translations,
          [targetLocale]: updatedFields,
        },
      };
    });

    return {
      targetLocale,
      translatedCount,
      skippedAll: false,
      restaurantSlug: restaurant.slug,
      quota: updatedQuota,
      translations: buildLocaleBundle(
        targetLocale,
        updatedRestaurant,
        updatedMenus,
        updatedCategories,
        updatedProducts,
      ),
      coverages: TARGET_LOCALE_CODES.map((locale) =>
        computeLocaleCoverage(
          locale,
          updatedRestaurant,
          updatedMenus,
          updatedCategories,
          updatedProducts,
        ),
      ),
    };
  }

  async saveManualTranslations(
    restaurantId: string,
    userId: string,
    input: SaveManualTranslationsInput,
  ): Promise<{ updatedCount: number; restaurantSlug: string }> {
    const restaurant = await this.restaurantService.getOwnedRestaurant(
      restaurantId,
      userId,
    );

    const [menus, categories, products] = await Promise.all([
      this.menuRepository.findByRestaurant(restaurant.id),
      this.categoryRepository.findAllByRestaurant(restaurant.id),
      this.productRepository.findAllByRestaurant(restaurant.id),
    ]);

    const menuMap = new Map(menus.map((item) => [item.id, item]));
    const categoryMap = new Map(categories.map((item) => [item.id, item]));
    const productMap = new Map(products.map((item) => [item.id, item]));

    const locale = input.targetLocale;
    let sloganChanged = false;
    let nextSlogan: string | undefined;

    if (input.slogan !== undefined) {
      const currentSlogan = normalizeOptionalText(
        restaurant.translations?.[locale]?.description,
      );
      nextSlogan = normalizeOptionalText(input.slogan);
      if (currentSlogan !== nextSlogan) {
        sloganChanged = true;
      }
    }

    const menuUpdates: Array<{ id: string; fields: LocalizedTextFields }> = [];
    if (input.menus) {
      for (const [id, patch] of Object.entries(input.menus)) {
        const existingMenu = menuMap.get(id);
        if (!existingMenu) {
          throw new ForbiddenError(
            "Güncellenmek istenen menü bu restorana ait değil.",
          );
        }
        const current = existingMenu.translations?.[locale];
        const nextName =
          patch.name !== undefined
            ? normalizeOptionalText(patch.name)
            : normalizeOptionalText(current?.name);
        const nextDesc =
          patch.description !== undefined
            ? normalizeOptionalText(patch.description)
            : normalizeOptionalText(current?.description);

        if (
          nextName !== normalizeOptionalText(current?.name) ||
          nextDesc !== normalizeOptionalText(current?.description)
        ) {
          menuUpdates.push({
            id,
            fields: {
              ...(nextName ? { name: nextName } : {}),
              ...(nextDesc ? { description: nextDesc } : {}),
            },
          });
        }
      }
    }

    const categoryUpdates: Array<{ id: string; fields: LocalizedTextFields }> =
      [];
    if (input.categories) {
      for (const [id, patch] of Object.entries(input.categories)) {
        const existingCategory = categoryMap.get(id);
        if (!existingCategory) {
          throw new ForbiddenError(
            "Güncellenmek istenen kategori bu restorana ait değil.",
          );
        }
        const current = existingCategory.translations?.[locale];
        const nextName =
          patch.name !== undefined
            ? normalizeOptionalText(patch.name)
            : normalizeOptionalText(current?.name);
        const nextDesc =
          patch.description !== undefined
            ? normalizeOptionalText(patch.description)
            : normalizeOptionalText(current?.description);

        if (
          nextName !== normalizeOptionalText(current?.name) ||
          nextDesc !== normalizeOptionalText(current?.description)
        ) {
          categoryUpdates.push({
            id,
            fields: {
              ...(nextName ? { name: nextName } : {}),
              ...(nextDesc ? { description: nextDesc } : {}),
            },
          });
        }
      }
    }

    const productUpdates: Array<{
      id: string;
      fields: ProductLocalizedFields;
    }> = [];
    if (input.products) {
      for (const [id, patch] of Object.entries(input.products)) {
        const existingProduct = productMap.get(id);
        if (!existingProduct) {
          throw new ForbiddenError(
            "Güncellenmek istenen ürün bu restorana ait değil.",
          );
        }
        const current = existingProduct.translations?.[locale];
        const nextName =
          patch.name !== undefined
            ? normalizeOptionalText(patch.name)
            : normalizeOptionalText(current?.name);
        const nextDesc =
          patch.description !== undefined
            ? normalizeOptionalText(patch.description)
            : normalizeOptionalText(current?.description);

        const allowedVariationIds = new Set(
          existingProduct.variations.map((v) => v.id),
        );
        const nextVariationLabels =
          patch.variationLabels !== undefined
            ? normalizeStringRecord(
                Object.fromEntries(
                  Object.entries(patch.variationLabels).filter(([varId]) =>
                    allowedVariationIds.has(varId),
                  ),
                ),
              )
            : normalizeStringRecord(current?.variationLabels);

        const allowedGroupIds = new Set(
          (existingProduct.optionGroups ?? []).map((g) => g.id),
        );
        const nextGroupNames =
          patch.optionGroupNames !== undefined
            ? normalizeStringRecord(
                Object.fromEntries(
                  Object.entries(patch.optionGroupNames).filter(([groupId]) =>
                    allowedGroupIds.has(groupId),
                  ),
                ),
              )
            : normalizeStringRecord(current?.optionGroupNames);

        const allowedOptionIds = new Set(
          (existingProduct.optionGroups ?? []).flatMap((g) =>
            g.options.map((o) => o.id),
          ),
        );
        const nextOptionNames =
          patch.optionItemNames !== undefined
            ? normalizeStringRecord(
                Object.fromEntries(
                  Object.entries(patch.optionItemNames).filter(([optId]) =>
                    allowedOptionIds.has(optId),
                  ),
                ),
              )
            : normalizeStringRecord(current?.optionItemNames);

        const hasChanged =
          nextName !== normalizeOptionalText(current?.name) ||
          nextDesc !== normalizeOptionalText(current?.description) ||
          !areStringRecordsEqual(
            nextVariationLabels,
            normalizeStringRecord(current?.variationLabels),
          ) ||
          !areStringRecordsEqual(
            nextGroupNames,
            normalizeStringRecord(current?.optionGroupNames),
          ) ||
          !areStringRecordsEqual(
            nextOptionNames,
            normalizeStringRecord(current?.optionItemNames),
          );

        if (hasChanged) {
          productUpdates.push({
            id,
            fields: {
              ...(nextName ? { name: nextName } : {}),
              ...(nextDesc ? { description: nextDesc } : {}),
              ...(nextVariationLabels
                ? { variationLabels: nextVariationLabels }
                : {}),
              ...(nextGroupNames ? { optionGroupNames: nextGroupNames } : {}),
              ...(nextOptionNames ? { optionItemNames: nextOptionNames } : {}),
            },
          });
        }
      }
    }

    const persistPromises: Promise<unknown>[] = [];
    if (sloganChanged) {
      persistPromises.push(
        this.restaurantRepository.updateLocaleTranslation(
          restaurant.id,
          userId,
          locale,
          { slogan: nextSlogan },
        ),
      );
    }
    if (menuUpdates.length > 0) {
      persistPromises.push(
        this.menuRepository.bulkUpdateLocaleTranslations(
          userId,
          locale,
          menuUpdates,
        ),
      );
    }
    if (categoryUpdates.length > 0) {
      persistPromises.push(
        this.categoryRepository.bulkUpdateLocaleTranslations(
          userId,
          locale,
          categoryUpdates,
        ),
      );
    }
    if (productUpdates.length > 0) {
      persistPromises.push(
        this.productRepository.bulkUpdateLocaleTranslations(
          userId,
          locale,
          productUpdates,
        ),
      );
    }

    await Promise.all(persistPromises);

    const updatedCount =
      (sloganChanged ? 1 : 0) +
      menuUpdates.length +
      categoryUpdates.length +
      productUpdates.length;

    return {
      updatedCount,
      restaurantSlug: restaurant.slug,
    };
  }

  async toggleLocalePublish(
    restaurantId: string,
    userId: string,
    targetLocale: TargetLocaleCode,
    isPublished: boolean,
  ): Promise<{ enabledLocales: LocaleCode[]; restaurantSlug: string }> {
    const restaurant = await this.restaurantService.getOwnedRestaurant(
      restaurantId,
      userId,
    );

    const current = new Set<LocaleCode>(restaurant.enabledLocales ?? ["tr"]);
    current.add("tr");

    if (isPublished) {
      current.add(targetLocale);
    } else {
      current.delete(targetLocale);
    }

    const nextEnabledLocales = await this.restaurantRepository.updateEnabledLocales(
      restaurant.id,
      userId,
      Array.from(current),
    );

    return {
      enabledLocales: nextEnabledLocales,
      restaurantSlug: restaurant.slug,
    };
  }
}
