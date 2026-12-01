"use server";

import { z } from "zod";
import {
  CLOUDINARY_IMAGE_FOLDERS,
  entityIdSchema,
  type CloudinaryImageFolder,
} from "@/application/validators/restaurant.schema";
import type { ImageAsset } from "@/core/domain";
import { DomainError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import type { ActionResult } from "./types";

export type UploadImageFolder = CloudinaryImageFolder;

const uploadInputSchema = z.object({
  restaurantId: entityIdSchema,
  folder: z.enum(CLOUDINARY_IMAGE_FOLDERS),
});

const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  switch (mimeType) {
    case "image/jpeg":
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case "image/png":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    default:
      return false;
  }
}

export async function uploadRestaurantImageAction(
  restaurantId: string,
  folder: UploadImageFolder,
  formData: FormData,
): Promise<ActionResult<ImageAsset>> {
  const session = await requireSession();

  const parsedInput = uploadInputSchema.safeParse({ restaurantId, folder });
  if (!parsedInput.success) {
    return {
      success: false,
      error: "Geçersiz restoran kimliği veya yükleme klasörü.",
    };
  }

  const { restaurantId: validRestaurantId, folder: validFolder } =
    parsedInput.data;

  try {
    await container.restaurantService.getOwnedRestaurant(
      validRestaurantId,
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

    if (!hasValidImageSignature(buffer, file.type)) {
      return {
        success: false,
        error:
          "Dosya içeriği seçilen görsel formatıyla (JPG, PNG veya WebP) eşleşmiyor.",
      };
    }

    const asset = await container.storageService.uploadImage(
      buffer,
      `restaurants/${validRestaurantId}/${validFolder}`,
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
