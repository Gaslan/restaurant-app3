import type { QrPrintCardPayload } from "../domain/qr-print";

export interface IQrPdfGeneratorService {
  generatePdf(payload: QrPrintCardPayload): Promise<Uint8Array>;
}
