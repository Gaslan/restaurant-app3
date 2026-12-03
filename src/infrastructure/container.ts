import { CategoryService } from "@/application/services/category.service";
import { DashboardService } from "@/application/services/dashboard.service";
import { MenuService } from "@/application/services/menu.service";
import { ProductService } from "@/application/services/product.service";
import { PublicQrService } from "@/application/services/public-qr.service";
import { RestaurantService } from "@/application/services/restaurant.service";
import { SubscriptionService } from "@/application/services/subscription.service";
import type {
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
  ISubscriptionRepository,
} from "@/core/repositories";
import type { IStorageService } from "@/core/services/storage.service";
import { FirestoreCategoryRepository } from "./firestore/repositories/firestore-category.repository";
import { FirestoreMenuRepository } from "./firestore/repositories/firestore-menu.repository";
import { FirestoreProductRepository } from "./firestore/repositories/firestore-product.repository";
import { FirestoreRestaurantRepository } from "./firestore/repositories/firestore-restaurant.repository";
import { FirestoreSubscriptionRepository } from "./firestore/repositories/firestore-subscription.repository";
import { CloudinaryStorageService } from "./storage/cloudinary-storage.service";

interface InfrastructureInstances {
  restaurantRepository?: IRestaurantRepository;
  menuRepository?: IMenuRepository;
  categoryRepository?: ICategoryRepository;
  productRepository?: IProductRepository;
  subscriptionRepository?: ISubscriptionRepository;
  storageService?: IStorageService;
  subscriptionService?: SubscriptionService;
  restaurantService?: RestaurantService;
  menuService?: MenuService;
  categoryService?: CategoryService;
  productService?: ProductService;
  publicQrService?: PublicQrService;
  dashboardService?: DashboardService;
}

const instances: InfrastructureInstances = {};

export function getRestaurantRepository(): IRestaurantRepository {
  if (!instances.restaurantRepository) {
    instances.restaurantRepository = new FirestoreRestaurantRepository();
  }
  return instances.restaurantRepository;
}

export function getMenuRepository(): IMenuRepository {
  if (!instances.menuRepository) {
    instances.menuRepository = new FirestoreMenuRepository();
  }
  return instances.menuRepository;
}

export function getCategoryRepository(): ICategoryRepository {
  if (!instances.categoryRepository) {
    instances.categoryRepository = new FirestoreCategoryRepository();
  }
  return instances.categoryRepository;
}

export function getProductRepository(): IProductRepository {
  if (!instances.productRepository) {
    instances.productRepository = new FirestoreProductRepository();
  }
  return instances.productRepository;
}

export function getSubscriptionRepository(): ISubscriptionRepository {
  if (!instances.subscriptionRepository) {
    instances.subscriptionRepository = new FirestoreSubscriptionRepository();
  }
  return instances.subscriptionRepository;
}

export function getStorageService(): IStorageService {
  if (!instances.storageService) {
    instances.storageService = new CloudinaryStorageService();
  }
  return instances.storageService;
}

export function getSubscriptionService(): SubscriptionService {
  if (!instances.subscriptionService) {
    instances.subscriptionService = new SubscriptionService(
      getSubscriptionRepository(),
      getRestaurantRepository(),
    );
  }
  return instances.subscriptionService;
}

export function getRestaurantService(): RestaurantService {
  if (!instances.restaurantService) {
    instances.restaurantService = new RestaurantService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getSubscriptionService(),
      getStorageService(),
    );
  }
  return instances.restaurantService;
}

export function getMenuService(): MenuService {
  if (!instances.menuService) {
    instances.menuService = new MenuService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getStorageService(),
    );
  }
  return instances.menuService;
}

export function getCategoryService(): CategoryService {
  if (!instances.categoryService) {
    instances.categoryService = new CategoryService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getStorageService(),
    );
  }
  return instances.categoryService;
}

export function getProductService(): ProductService {
  if (!instances.productService) {
    instances.productService = new ProductService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getStorageService(),
    );
  }
  return instances.productService;
}

export function getPublicQrService(): PublicQrService {
  if (!instances.publicQrService) {
    instances.publicQrService = new PublicQrService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
    );
  }
  return instances.publicQrService;
}

export function getDashboardService(): DashboardService {
  if (!instances.dashboardService) {
    instances.dashboardService = new DashboardService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getSubscriptionService(),
    );
  }
  return instances.dashboardService;
}

export const container = {
  get restaurantRepository(): IRestaurantRepository {
    return getRestaurantRepository();
  },
  get menuRepository(): IMenuRepository {
    return getMenuRepository();
  },
  get categoryRepository(): ICategoryRepository {
    return getCategoryRepository();
  },
  get productRepository(): IProductRepository {
    return getProductRepository();
  },
  get subscriptionRepository(): ISubscriptionRepository {
    return getSubscriptionRepository();
  },
  get storageService(): IStorageService {
    return getStorageService();
  },
  get subscriptionService(): SubscriptionService {
    return getSubscriptionService();
  },
  get restaurantService(): RestaurantService {
    return getRestaurantService();
  },
  get menuService(): MenuService {
    return getMenuService();
  },
  get categoryService(): CategoryService {
    return getCategoryService();
  },
  get productService(): ProductService {
    return getProductService();
  },
  get publicQrService(): PublicQrService {
    return getPublicQrService();
  },
  get dashboardService(): DashboardService {
    return getDashboardService();
  },
};
