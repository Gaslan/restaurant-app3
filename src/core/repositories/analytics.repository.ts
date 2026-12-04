import type { QrDailyStat, RecordQrAnalyticsBatchInput } from "../domain/analytics";

export interface IAnalyticsRepository {
  incrementDailyStats(input: RecordQrAnalyticsBatchInput): Promise<void>;
  findByRestaurantAndDates(
    restaurantId: string,
    dates: string[],
  ): Promise<QrDailyStat[]>;
  deleteByRestaurant(restaurantId: string): Promise<void>;
}
