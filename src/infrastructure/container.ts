import { AnalyticsService } from "@/application/services/analytics.service";
import { BulkPricingService } from "@/application/services/bulk-pricing.service";
import { CategoryService } from "@/application/services/category.service";
import { DashboardService } from "@/application/services/dashboard.service";
import { MenuImportService } from "@/application/services/menu-import.service";
import { MenuService } from "@/application/services/menu.service";
import { ProductService } from "@/application/services/product.service";
import { PublicQrService } from "@/application/services/public-qr.service";
import { QrPrintService } from "@/application/services/qr-print.service";
import { RestaurantService } from "@/application/services/restaurant.service";
import { SubscriptionService } from "@/application/services/subscription.service";
import { TranslationService } from "@/application/services/translation.service";
import type {
  IAiUsageRepository,
  IAnalyticsRepository,
  ICategoryRepository,
  IMenuRepository,
  IProductRepository,
  IRestaurantRepository,
  ISubscriptionRepository,
} from "@/core/repositories";
import type { IMenuExtractorService } from "@/core/services/menu-extractor.service";
import type { IMenuTranslatorService } from "@/core/services/menu-translator.service";
import type { IQrPdfGeneratorService } from "@/core/services/qr-pdf-generator.service";
import type { IStorageService } from "@/core/services/storage.service";
import { GeminiMenuExtractorService } from "./ai/gemini-menu-extractor.service";
import { GeminiMenuTranslatorService } from "./ai/gemini-menu-translator.service";
import { FirestoreAiUsageRepository } from "./firestore/repositories/firestore-ai-usage.repository";
import { FirestoreAnalyticsRepository } from "./firestore/repositories/firestore-analytics.repository";
import { FirestoreCategoryRepository } from "./firestore/repositories/firestore-category.repository";
import { FirestoreMenuRepository } from "./firestore/repositories/firestore-menu.repository";
import { FirestoreProductRepository } from "./firestore/repositories/firestore-product.repository";
import { FirestoreRestaurantRepository } from "./firestore/repositories/firestore-restaurant.repository";
import { FirestoreSubscriptionRepository } from "./firestore/repositories/firestore-subscription.repository";
import { PdfLibQrGeneratorService } from "./pdf/pdf-lib-qr-generator.service";
import { CloudinaryStorageService } from "./storage/cloudinary-storage.service";

interface InfrastructureInstances {
  restaurantRepository?: IRestaurantRepository;
  menuRepository?: IMenuRepository;
  categoryRepository?: ICategoryRepository;
  productRepository?: IProductRepository;
  subscriptionRepository?: ISubscriptionRepository;
  aiUsageRepository?: IAiUsageRepository;
  analyticsRepository?: IAnalyticsRepository;
  storageService?: IStorageService;
  menuExtractorService?: IMenuExtractorService;
  menuTranslatorService?: IMenuTranslatorService;
  qrPdfGeneratorService?: IQrPdfGeneratorService;
  subscriptionService?: SubscriptionService;
  restaurantService?: RestaurantService;
  menuService?: MenuService;
  categoryService?: CategoryService;
  productService?: ProductService;
  bulkPricingService?: BulkPricingService;
  publicQrService?: PublicQrService;
  dashboardService?: DashboardService;
  menuImportService?: MenuImportService;
  qrPrintService?: QrPrintService;
  analyticsService?: AnalyticsService;
  translationService?: TranslationService;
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

export function getAiUsageRepository(): IAiUsageRepository {
  if (!instances.aiUsageRepository) {
    instances.aiUsageRepository = new FirestoreAiUsageRepository();
  }
  return instances.aiUsageRepository;
}

export function getAnalyticsRepository(): IAnalyticsRepository {
  if (!instances.analyticsRepository) {
    instances.analyticsRepository = new FirestoreAnalyticsRepository();
  }
  return instances.analyticsRepository;
}

export function getStorageService(): IStorageService {
  if (!instances.storageService) {
    instances.storageService = new CloudinaryStorageService();
  }
  return instances.storageService;
}

export function getMenuExtractorService(): IMenuExtractorService {
  if (!instances.menuExtractorService) {
    instances.menuExtractorService = new GeminiMenuExtractorService();
  }
  return instances.menuExtractorService;
}

export function getMenuTranslatorService(): IMenuTranslatorService {
  if (!instances.menuTranslatorService) {
    instances.menuTranslatorService = new GeminiMenuTranslatorService();
  }
  return instances.menuTranslatorService;
}

export function getQrPdfGeneratorService(): IQrPdfGeneratorService {
  if (!instances.qrPdfGeneratorService) {
    instances.qrPdfGeneratorService = new PdfLibQrGeneratorService();
  }
  return instances.qrPdfGeneratorService;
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
      getAnalyticsRepository(),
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

export function getBulkPricingService(): BulkPricingService {
  if (!instances.bulkPricingService) {
    instances.bulkPricingService = new BulkPricingService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
    );
  }
  return instances.bulkPricingService;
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

export function getMenuImportService(): MenuImportService {
  if (!instances.menuImportService) {
    instances.menuImportService = new MenuImportService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getAiUsageRepository(),
      getSubscriptionService(),
      getMenuExtractorService(),
    );
  }
  return instances.menuImportService;
}

export function getQrPrintService(): QrPrintService {
  if (!instances.qrPrintService) {
    instances.qrPrintService = new QrPrintService(
      getRestaurantService(),
      getQrPdfGeneratorService(),
    );
  }
  return instances.qrPrintService;
}

export function getAnalyticsService(): AnalyticsService {
  if (!instances.analyticsService) {
    instances.analyticsService = new AnalyticsService(
      getAnalyticsRepository(),
      getRestaurantRepository(),
      getProductRepository(),
      getRestaurantService(),
    );
  }
  return instances.analyticsService;
}

export function getTranslationService(): TranslationService {
  if (!instances.translationService) {
    instances.translationService = new TranslationService(
      getRestaurantRepository(),
      getMenuRepository(),
      getCategoryRepository(),
      getProductRepository(),
      getAiUsageRepository(),
      getSubscriptionService(),
      getMenuTranslatorService(),
      getRestaurantService(),
    );
  }
  return instances.translationService;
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
  get aiUsageRepository(): IAiUsageRepository {
    return getAiUsageRepository();
  },
  get analyticsRepository(): IAnalyticsRepository {
    return getAnalyticsRepository();
  },
  get storageService(): IStorageService {
    return getStorageService();
  },
  get menuExtractorService(): IMenuExtractorService {
    return getMenuExtractorService();
  },
  get menuTranslatorService(): IMenuTranslatorService {
    return getMenuTranslatorService();
  },
  get qrPdfGeneratorService(): IQrPdfGeneratorService {
    return getQrPdfGeneratorService();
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
  get bulkPricingService(): BulkPricingService {
    return getBulkPricingService();
  },
  get publicQrService(): PublicQrService {
    return getPublicQrService();
  },
  get dashboardService(): DashboardService {
    return getDashboardService();
  },
  get menuImportService(): MenuImportService {
    return getMenuImportService();
  },
  get qrPrintService(): QrPrintService {
    return getQrPrintService();
  },
  get analyticsService(): AnalyticsService {
    return getAnalyticsService();
  },
  get translationService(): TranslationService {
    return getTranslationService();
  },
};
