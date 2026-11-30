"use server";

import type { ImageAsset } from "@/core/domain";
import { DomainError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import type { ActionResult } from "./types";

export type UploadImageFolder = "logos" | "categories" | "products";

const ALLOWED_FOLDERS: ReadonlySet<string> = new Set([
  "logos",
  "categories",
  "products",
]);

const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export async function uploadRestaurantImageAction(
  restaurantId: string,
  folder: UploadImageFolder,
  formData: FormData,
): Promise<ActionResult<ImageAsset>> {
  const session = await requireSession();

  if (!ALLOWED_FOLDERS.has(folder)) {
    return {
      success: false,
      error: "Geçersiz yükleme klasörü.",
    };
  }

  try {
    await container.restaurantService.getOwnedRestaurant(
      restaurantId,
      session.user.id,
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return {
        success: false,
        error: error.message,
      };
    }
    return {
      success: false,
      error: "Restoran erişimi doğrulanamadı.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return {
      success: false,
      error: "Lütfen yüklemek için geçerli bir görsel dosyası seçin.",
    };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      success: false,
      error: "Yalnızca JPG, PNG veya WebP formatında görsel yükleyebilirsiniz.",
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      success: false,
      error: "Görsel boyutu en fazla 5 MB olabilir.",
    };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const asset = await container.storageService.uploadImage(
      buffer,
      `restaurants/${restaurantId}/${folder}`,
    );

    return {
      success: true,
      data: asset,
    };
  } catch (error) {
    console.error("[uploadRestaurantImageAction] Görsel yükleme hatası:", error);
    return {
      success: false,
      error: "Görsel yüklenirken bir hata oluştu. Lütfen tekrar deneyin.",
    };
  }
}
