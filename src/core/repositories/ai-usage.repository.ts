export interface IAiUsageRepository {
  getMonthlyImportCount(userId: string, monthKey: string): Promise<number>;
  incrementMonthlyImportCount(
    userId: string,
    monthKey: string,
  ): Promise<number>;
  getMonthlyTranslationCount(userId: string, monthKey: string): Promise<number>;
  incrementMonthlyTranslationCount(
    userId: string,
    monthKey: string,
  ): Promise<number>;
}
