import { PLAN_LIMITS, type Subscription } from "@/core/domain";
import { QuotaExceededError } from "@/core/errors/domain-errors";
import type {
  IRestaurantRepository,
  ISubscriptionRepository,
} from "@/core/repositories";

export interface SubscriptionSummary {
  subscription: Subscription;
  usedRestaurants: number;
  remainingRestaurants: number;
  canCreateRestaurant: boolean;
}

export class SubscriptionService {
  constructor(
    private readonly subscriptionRepository: ISubscriptionRepository,
    private readonly restaurantRepository: IRestaurantRepository,
  ) {}

  /**
   * Kullanıcının aboneliğini getirir; kaydı yoksa varsayılan `free` planı oluşturur.
   */
  async getOrCreateSubscription(userId: string): Promise<Subscription> {
    const existing = await this.subscriptionRepository.findByUserId(userId);
    if (existing) {
      return existing;
    }

    return this.subscriptionRepository.upsert({
      userId,
      plan: "free",
      status: "active",
      maxRestaurants: PLAN_LIMITS.free,
      currentPeriodEnd: null,
    });
  }

  /**
   * Kullanıcının abonelik kaydını ve mevcut restoran kota kullanım özetini döndürür.
   */
  async getSubscriptionSummary(userId: string): Promise<SubscriptionSummary> {
    const [subscription, usedRestaurants] = await Promise.all([
      this.getOrCreateSubscription(userId),
      this.restaurantRepository.countByOwner(userId),
    ]);

    const remainingRestaurants = Math.max(
      0,
      subscription.maxRestaurants - usedRestaurants,
    );

    return {
      subscription,
      usedRestaurants,
      remainingRestaurants,
      canCreateRestaurant: usedRestaurants < subscription.maxRestaurants,
    };
  }

  /**
   * Kullanıcının yeni restoran oluşturma kotasının uygun olup olmadığını doğrular.
   */
  async assertCanCreateRestaurant(userId: string): Promise<Subscription> {
    const [subscription, currentCount] = await Promise.all([
      this.getOrCreateSubscription(userId),
      this.restaurantRepository.countByOwner(userId),
    ]);

    if (currentCount >= subscription.maxRestaurants) {
      throw new QuotaExceededError(
        `Mevcut planınızda en fazla ${subscription.maxRestaurants} restoran oluşturabilirsiniz. Limitinize ulaştınız.`,
      );
    }

    return subscription;
  }
}
