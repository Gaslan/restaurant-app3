import type {
  AnalyticsRange,
  DailyViewPoint,
  HourlyViewPoint,
  Product,
  QrDailyStat,
  RestaurantAnalyticsReport,
  TopOpenedProductItem,
} from "@/core/domain";
import type {
  IAnalyticsRepository,
  IProductRepository,
  IRestaurantRepository,
} from "@/core/repositories";
import type { TrackQrEventsBatchInput } from "../validators/analytics.schema";
import type { RestaurantService } from "./restaurant.service";

const ISTANBUL_TIMEZONE = "Europe/Istanbul";
const TIMEZONE_LABEL = "Türkiye Saati (UTC+3)";
const ACTIVE_PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORBIDDEN_MAP_KEYS = new Set(["__proto__", "constructor", "prototype"]);

interface CachedActiveProducts {
  expiresAt: number;
  activeIds: Set<string>;
}

const istanbulDateHourFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: ISTANBUL_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

const shortTrDateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function getCurrentIstanbulDateAndHour(now = new Date()): {
  date: string;
  hour: string;
} {
  const parts = istanbulDateHourFormatter.formatToParts(now);
  let year = "1970";
  let month = "01";
  let day = "01";
  let hour = "00";

  for (const part of parts) {
    if (part.type === "year") year = part.value;
    else if (part.type === "month") month = part.value;
    else if (part.type === "day") day = part.value;
    else if (part.type === "hour") hour = part.value;
  }

  const normalizedHour = hour === "24" ? "00" : hour.padStart(2, "0");

  return {
    date: `${year}-${month}-${day}`,
    hour: normalizedHour,
  };
}

function generatePastDateSequence(endDateStr: string, count: number): string[] {
  const [yearStr, monthStr, dayStr] = endDateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const dates: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const utcDate = new Date(Date.UTC(year, month - 1, day - offset));
    const yyyy = utcDate.getUTCFullYear();
    const mm = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(utcDate.getUTCDate()).padStart(2, "0");
    dates.push(`${yyyy}-${mm}-${dd}`);
  }

  return dates;
}

function formatShortTrDateLabel(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const utcDate = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)),
  );
  return shortTrDateFormatter.format(utcDate);
}

function formatHourRangeLabel(hourIndex: number): string {
  const start = String(hourIndex).padStart(2, "0");
  const end = String((hourIndex + 1) % 24).padStart(2, "0");
  return `${start}:00 – ${end}:00`;
}

export class AnalyticsService {
  private readonly activeProductsCache = new Map<string, CachedActiveProducts>();

  constructor(
    private readonly analyticsRepository: IAnalyticsRepository,
    private readonly restaurantRepository: IRestaurantRepository,
    private readonly productRepository: IProductRepository,
    private readonly restaurantService: RestaurantService,
  ) {}

  private async getActiveProductIdsForRestaurant(
    restaurantId: string,
  ): Promise<Set<string>> {
    const now = Date.now();
    const cached = this.activeProductsCache.get(restaurantId);
    if (cached && cached.expiresAt > now) {
      return cached.activeIds;
    }

    const products =
      await this.productRepository.findAllByRestaurant(restaurantId);
    const activeIds = new Set<string>();
    for (const product of products) {
      if (product.isActive && product.restaurantId === restaurantId) {
        activeIds.add(product.id);
      }
    }

    if (this.activeProductsCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.activeProductsCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.activeProductsCache.delete(oldestKey);
      }
    }

    this.activeProductsCache.set(restaurantId, {
      expiresAt: now + ACTIVE_PRODUCTS_CACHE_TTL_MS,
      activeIds,
    });

    return activeIds;
  }

  async recordPublicBatchBySlug(
    slug: string,
    rawBatch: TrackQrEventsBatchInput,
  ): Promise<void> {
    const normalizedSlug = slug.trim().toLowerCase();
    if (
      !normalizedSlug ||
      normalizedSlug.length > 80 ||
      !SLUG_REGEX.test(normalizedSlug)
    ) {
      return;
    }

    const welcomeViewsDelta = Math.min(1, Math.max(0, rawBatch.welcomeViews));
    const menuViewsDelta = Math.min(3, Math.max(0, rawBatch.menuViews));

    const uniqueProductIds = Array.from(
      new Set(
        rawBatch.productIds.filter(
          (id) => typeof id === "string" && !FORBIDDEN_MAP_KEYS.has(id),
        ),
      ),
    );

    if (
      welcomeViewsDelta === 0 &&
      menuViewsDelta === 0 &&
      uniqueProductIds.length === 0
    ) {
      return;
    }

    const restaurant =
      await this.restaurantRepository.findBySlug(normalizedSlug);
    if (!restaurant || !restaurant.isActive) {
      return;
    }

    const productOpenDeltas: Record<string, number> = {};
    let validProductOpensCount = 0;

    if (uniqueProductIds.length > 0) {
      const activeIds = await this.getActiveProductIdsForRestaurant(
        restaurant.id,
      );
      for (const productId of uniqueProductIds) {
        if (activeIds.has(productId)) {
          productOpenDeltas[productId] = 1;
          validProductOpensCount += 1;
        }
      }
    }

    if (
      welcomeViewsDelta === 0 &&
      menuViewsDelta === 0 &&
      validProductOpensCount === 0
    ) {
      return;
    }

    const { date, hour } = getCurrentIstanbulDateAndHour();

    await this.analyticsRepository.incrementDailyStats({
      restaurantId: restaurant.id,
      date,
      hour,
      welcomeViewsDelta,
      menuViewsDelta,
      productOpenDeltas,
    });
  }

  async getRestaurantAnalytics(
    restaurantId: string,
    userId: string,
    range: AnalyticsRange,
  ): Promise<RestaurantAnalyticsReport> {
    const restaurant = await this.restaurantService.getOwnedRestaurant(
      restaurantId,
      userId,
    );

    const safeRange: AnalyticsRange = range === "30d" ? "30d" : "7d";
    const days = safeRange === "30d" ? 30 : 7;
    const { date: todayIstanbul } = getCurrentIstanbulDateAndHour();

    const allDates = generatePastDateSequence(todayIstanbul, days * 2);
    const previousDates = allDates.slice(0, days);
    const currentDates = allDates.slice(days);

    const [stats, products] = await Promise.all([
      this.analyticsRepository.findByRestaurantAndDates(
        restaurant.id,
        allDates,
      ),
      this.productRepository.findAllByRestaurant(restaurant.id),
    ]);

    const statsByDate = new Map<string, QrDailyStat>();
    for (const stat of stats) {
      statsByDate.set(stat.date, stat);
    }

    let previousTotalViews = 0;
    for (const date of previousDates) {
      const stat = statsByDate.get(date);
      if (stat) {
        previousTotalViews += stat.welcomeViews + stat.menuViews;
      }
    }

    let totalViews = 0;
    let totalMenuViews = 0;
    let totalProductOpens = 0;

    const hourlyTotals = new Array<number>(24).fill(0);
    const productCountTotals = new Map<string, number>();

    const dailySeries: DailyViewPoint[] = currentDates.map((date) => {
      const stat = statsByDate.get(date);
      const welcomeViews = stat?.welcomeViews ?? 0;
      const menuViews = stat?.menuViews ?? 0;
      const productOpens = stat?.productOpens ?? 0;
      const dayTotalViews = welcomeViews + menuViews;

      totalViews += dayTotalViews;
      totalMenuViews += menuViews;
      totalProductOpens += productOpens;

      if (stat) {
        for (const [hourKey, count] of Object.entries(stat.hourlyViews)) {
          const hourNum = Number.parseInt(hourKey, 10);
          if (
            Number.isInteger(hourNum) &&
            hourNum >= 0 &&
            hourNum <= 23 &&
            count > 0
          ) {
            hourlyTotals[hourNum] += count;
          }
        }

        for (const [productId, count] of Object.entries(stat.productCounts)) {
          if (count > 0) {
            productCountTotals.set(
              productId,
              (productCountTotals.get(productId) ?? 0) + count,
            );
          }
        }
      }

      return {
        date,
        label: formatShortTrDateLabel(date),
        totalViews: dayTotalViews,
        welcomeViews,
        menuViews,
        productOpens,
      };
    });

    const totalViewsDeltaPercent =
      previousTotalViews === 0
        ? null
        : Math.round(
            ((totalViews - previousTotalViews) / previousTotalViews) * 100,
          );

    const nonZeroHours = hourlyTotals
      .map((views, hourIndex) => ({ hourIndex, views }))
      .filter((entry) => entry.views > 0)
      .sort((a, b) => {
        if (b.views !== a.views) return b.views - a.views;
        return a.hourIndex - b.hourIndex;
      });

    const peakHourSet = new Set<number>(
      nonZeroHours.slice(0, 3).map((entry) => entry.hourIndex),
    );
    const topHour = nonZeroHours[0] ?? null;

    const hourlyDistribution: HourlyViewPoint[] = hourlyTotals.map(
      (views, hourIndex) => ({
        hour: String(hourIndex).padStart(2, "0"),
        label: formatHourRangeLabel(hourIndex),
        views,
        isPeak: peakHourSet.has(hourIndex),
      }),
    );

    const productMap = new Map<string, Product>();
    for (const product of products) {
      if (product.restaurantId === restaurant.id) {
        productMap.set(product.id, product);
      }
    }

    const matchedItems: Array<{ product: Product; opens: number }> = [];
    let matchedOpensTotal = 0;

    for (const [productId, opens] of productCountTotals.entries()) {
      const product = productMap.get(productId);
      if (!product || opens <= 0) {
        continue;
      }
      matchedItems.push({ product, opens });
      matchedOpensTotal += opens;
    }

    matchedItems.sort((a, b) => {
      if (b.opens !== a.opens) return b.opens - a.opens;
      return a.product.name.localeCompare(b.product.name, "tr-TR");
    });

    const shareDenominator = Math.max(totalProductOpens, matchedOpensTotal);

    const topProducts: TopOpenedProductItem[] = matchedItems
      .slice(0, 5)
      .map(({ product, opens }) => ({
        productId: product.id,
        name: product.name,
        imageUrl: product.image?.url ?? null,
        price: product.price,
        opens,
        sharePercent:
          shareDenominator > 0
            ? Math.round((opens / shareDenominator) * 100)
            : 0,
      }));

    const hasAnyData =
      totalViews > 0 ||
      totalProductOpens > 0 ||
      previousTotalViews > 0 ||
      hourlyDistribution.some((point) => point.views > 0);

    return {
      range: safeRange,
      currency: restaurant.currency,
      timezoneLabel: TIMEZONE_LABEL,
      summary: {
        totalViews,
        previousTotalViews,
        totalViewsDeltaPercent,
        menuViews: totalMenuViews,
        productOpens: totalProductOpens,
        peakHourLabel: topHour ? formatHourRangeLabel(topHour.hourIndex) : null,
        peakHourViews: topHour?.views ?? 0,
      },
      dailySeries,
      hourlyDistribution,
      topProducts,
      hasAnyData,
    };
  }
}
