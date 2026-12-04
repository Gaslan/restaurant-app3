import type { CurrencyCode } from "../domain/catalog";
import type { ExtractedMenuDraft } from "../domain/menu-import";

export const ALLOWED_MENU_SOURCE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type AllowedMenuSourceMimeType =
  (typeof ALLOWED_MENU_SOURCE_MIME_TYPES)[number];

export interface MenuSourceFile {
  buffer: Buffer;
  mimeType: AllowedMenuSourceMimeType;
  fileName: string;
}

export interface IMenuExtractorService {
  extractMenuDraft(
    files: MenuSourceFile[],
    options: { currency: CurrencyCode; restaurantName: string },
  ): Promise<ExtractedMenuDraft>;
}
