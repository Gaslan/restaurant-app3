import {
  DEFAULT_RESTAURANT_BRANDING,
  type QrPrintCardPayload,
  type QrPrintOptions,
  type QrPrintWifiInfo,
} from "@/core/domain";
import type { IQrPdfGeneratorService } from "@/core/services/qr-pdf-generator.service";
import type { RestaurantService } from "./restaurant.service";

export interface GenerateRestaurantQrPdfResult {
  pdfBytes: Uint8Array;
  filename: string;
}

export class QrPrintService {
  constructor(
    private readonly restaurantService: RestaurantService,
    private readonly qrPdfGeneratorService: IQrPdfGeneratorService,
  ) {}

  async generateRestaurantQrPdf(
    restaurantId: string,
    userId: string,
    options: QrPrintOptions,
  ): Promise<GenerateRestaurantQrPdfResult> {
    const restaurant = await this.restaurantService.getOwnedRestaurant(
      restaurantId,
      userId,
    );

    const baseAppUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    )
      .trim()
      .replace(/\/+$/, "");

    const qrUrl = `${baseAppUrl}/qr/${restaurant.slug}`;
    const displayUrl = qrUrl.replace(/^https?:\/\//i, "");

    const rawWifiSsid = restaurant.guestFeatures?.wifi?.ssid?.trim();
    const rawWifiPassword = restaurant.guestFeatures?.wifi?.password?.trim();

    let wifi: QrPrintWifiInfo | null = null;
    if (options.showWifi && rawWifiSsid) {
      wifi = {
        ssid: rawWifiSsid,
        ...(rawWifiPassword ? { password: rawWifiPassword } : {}),
      };
    }

    const payload: QrPrintCardPayload = {
      restaurantName: restaurant.name,
      slogan: restaurant.description?.trim() || undefined,
      qrUrl,
      displayUrl,
      primaryColor:
        restaurant.branding?.primaryColor ||
        DEFAULT_RESTAURANT_BRANDING.primaryColor,
      accentColor:
        restaurant.branding?.accentColor ||
        DEFAULT_RESTAURANT_BRANDING.accentColor,
      logoUrl: restaurant.logo?.url ?? null,
      wifi,
      options,
    };

    const pdfBytes = await this.qrPdfGeneratorService.generatePdf(payload);

    return {
      pdfBytes,
      filename: `${restaurant.slug}-${options.format}.pdf`,
    };
  }
}
