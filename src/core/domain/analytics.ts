import type { CurrencyCode } from "./catalog";

export type AnalyticsRange = "7d" | "30d";

export interface QrDailyStat {
  restaurantId: string;
  date: string;
  welcomeViews: number;
  menuViews: number;
  productOpens: number;
  hourlyViews: Record<string, number>;
  productCounts: Record<string, number>;
  updatedAt: Date;
}

export interface RecordQrAnalyticsBatchInput {
  restaurantId: string;
  date: string;
  hour: string;
  welcomeViewsDelta: number;
  menuViewsDelta: number;
  productOpenDeltas: Record<string, number>;
}

export interface DailyViewPoint {
  date: string;
  label: string;
  totalViews: number;
  welcomeViews: number;
  menuViews: number;
  productOpens: number;
}

export interface HourlyViewPoint {
  hour: string;
  label: string;
  views: number;
  isPeak: boolean;
}

export interface TopOpenedProductItem {
  productId: string;
  name: string;
  imageUrl?: string | null;
  price: number;
  opens: number;
  sharePercent: number;
}

export interface RestaurantAnalyticsReport {
  range: AnalyticsRange;
  currency: CurrencyCode;
  timezoneLabel: string;
  summary: {
    totalViews: number;
    previousTotalViews: number;
    totalViewsDeltaPercent: number | null;
    menuViews: number;
    productOpens: number;
    peakHourLabel: string | null;
    peakHourViews: number;
  };
  dailySeries: DailyViewPoint[];
  hourlyDistribution: HourlyViewPoint[];
  topProducts: TopOpenedProductItem[];
  hasAnyData: boolean;
}
