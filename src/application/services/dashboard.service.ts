import type { CurrencyCode, PlanCode } from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type { SubscriptionService } from "./subscription.service";

export type DashboardSetupStepKey =
  | "logo"
  | "location"
  | "menu"
  | "category"
  | "product";

export interface DashboardSetupStep {
  key: DashboardSetupStepKey;
  title: string;
  description: string;
  completed: boolean;
  href: string;
}

export interface DashboardMenuSummary {
  id: string;
  name: string;
  isActive: boolean;
  categoryCount: number;
  productCount: number;
}

export interface DashboardOverviewDto {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    description: string;
    currency: CurrencyCode;
    isActive: boolean;
  };
  stats: {
    totalMenuCount: number;
    activeMenuCount: number;
    totalCategoryCount: number;
    activeCategoryCount: number;
    totalProductCount: number;
    activeProductCount: number;
    soldOutProductCount: number;
  };
  setup: {
    steps: DashboardSetupStep[];
    completedSteps: number;
    totalSteps: number;
    completionPercent: number;
  };
  quota: {
    usedRestaurants: number;
    maxRestaurants: number;
    planCode: PlanCode;
  };
  menus: DashboardMenuSummary[];
}

export class DashboardService {
  constructor(
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly menuRepository: IMenuRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  /**
   * Restoran genel bakış sayfası için sahiplik doğrulamalı salt okunur özet ve kurulum ilerlemesini hesaplar.
   */
  async getRestaurantOverview(
    restaurantId: string,
    userId: string,
  ): Promise<DashboardOverviewDto> {
    const restaurant = await this.restaurantRepository.findById(restaurantId);
    if (!restaurant) {
      throw new NotFoundError("Restoran bulunamadı.");
    }
    if (restaurant.ownerId !== userId) {
      throw new ForbiddenError("Bu restorana erişim yetkiniz bulunmuyor.");
    }

    const [menus, subscription, usedRestaurants] = await Promise.all([
      this.menuRepository.findByRestaurant(restaurantId),
      this.subscriptionService.getOrCreateSubscription(userId),
      this.restaurantRepository.countByOwner(userId),
    ]);

    const menuDetails = await Promise.all(
      menus.map(async (menu) => {
        const [categories, products] = await Promise.all([
          this.categoryRepository.findByMenu(menu.id),
          this.productRepository.findByMenu(menu.id),
        ]);
        return { menu, categories, products };
      }),
    );

    let activeMenuCount = 0;
    let totalCategoryCount = 0;
    let activeCategoryCount = 0;
    let totalProductCount = 0;
    let activeProductCount = 0;
    let soldOutProductCount = 0;

    const menuSummaries: DashboardMenuSummary[] = menuDetails.map(
      ({ menu, categories, products }) => {
        if (menu.isActive) {
          activeMenuCount += 1;
        }

        totalCategoryCount += categories.length;
        for (const category of categories) {
          if (category.isActive) {
            activeCategoryCount += 1;
          }
        }

        totalProductCount += products.length;
        for (const product of products) {
          if (product.isActive) {
            activeProductCount += 1;
          }
          if (product.isSoldOut) {
            soldOutProductCount += 1;
          }
        }

        return {
          id: menu.id,
          name: menu.name,
          isActive: menu.isActive,
          categoryCount: categories.length,
          productCount: products.length,
        };
      },
    );

    const hasLogo = Boolean(restaurant.logo?.url?.trim());
    const hasLocation = Boolean(
      restaurant.location.address.trim() ||
        (restaurant.location.latitude !== null &&
          restaurant.location.longitude !== null),
    );

    const setupSteps: DashboardSetupStep[] = [
      {
        key: "logo",
        title: "Marka kimliği ve logo",
        description:
          "QR menü karşılama ekranında görünecek restoran logonuzu yükleyin.",
        completed: hasLogo,
        href: `/dashboard/${restaurantId}/settings`,
      },
      {
        key: "location",
        title: "Konum ve çalışma saatleri",
        description:
          "Müşterilerin size kolayca ulaşması için adres veya harita konumu ekleyin.",
        completed: hasLocation,
        href: `/dashboard/${restaurantId}/settings`,
      },
      {
        key: "menu",
        title: "İlk menü oluşturuldu",
        description:
          "QR menünüzde gösterilecek en az bir aktif menü yayınlayın.",
        completed: activeMenuCount > 0,
        href: `/dashboard/${restaurantId}/menus`,
      },
      {
        key: "category",
        title: "Kategori eklendi",
        description:
          "Ürünlerinizi düzenlemek için en az bir aktif kategori oluşturun.",
        completed: activeCategoryCount > 0,
        href: `/dashboard/${restaurantId}/menus`,
      },
      {
        key: "product",
        title: "İlk ürün yayında",
        description:
          "Müşterilerin görüntüleyebileceği en az bir aktif ürün ekleyin.",
        completed: activeProductCount > 0,
        href: `/dashboard/${restaurantId}/menus`,
      },
    ];

    const completedSteps = setupSteps.filter((step) => step.completed).length;
    const totalSteps = setupSteps.length;
    const completionPercent = Math.round((completedSteps / totalSteps) * 100);

    return {
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        description: restaurant.description,
        currency: restaurant.currency,
        isActive: restaurant.isActive,
      },
      stats: {
        totalMenuCount: menus.length,
        activeMenuCount,
        totalCategoryCount,
        activeCategoryCount,
        totalProductCount,
        activeProductCount,
        soldOutProductCount,
      },
      setup: {
        steps: setupSteps,
        completedSteps,
        totalSteps,
        completionPercent,
      },
      quota: {
        usedRestaurants,
        maxRestaurants: subscription.maxRestaurants,
        planCode: subscription.plan,
      },
      menus: menuSummaries,
    };
  }
}
