export interface IAiUsageRepository {
  getMonthlyImportCount(userId: string, monthKey: string): Promise<number>;
  incrementMonthlyImportCount(
    userId: string,
    monthKey: string,
  ): Promise<number>;
}
