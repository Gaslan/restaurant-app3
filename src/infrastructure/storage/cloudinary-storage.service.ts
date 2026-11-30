import { v2 as cloudinary } from "cloudinary";
import type { ImageAsset } from "@/core/domain";
import type { IStorageService } from "@/core/services/storage.service";

let isConfigured = false;

function ensureCloudinaryConfigured(): void {
  if (isConfigured) {
    return;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary yapılandırması eksik: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY ve CLOUDINARY_API_SECRET ortam değişkenleri tanımlanmalıdır.",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  isConfigured = true;
}

export class CloudinaryStorageService implements IStorageService {
  async uploadImage(buffer: Buffer, folder: string): Promise<ImageAsset> {
    ensureCloudinaryConfigured();

    return new Promise<ImageAsset>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          quality: "auto",
          fetch_format: "auto",
        },
        (error, result) => {
          if (error) {
            reject(
              new Error(`Cloudinary görsel yükleme hatası: ${error.message}`),
            );
            return;
          }

          if (!result?.secure_url || !result.public_id) {
            reject(
              new Error(
                "Cloudinary geçerli bir görsel URL'si veya publicId döndürmedi.",
              ),
            );
            return;
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      stream.on("error", (streamError) => {
        reject(streamError);
      });

      stream.end(buffer);
    });
  }

  async deleteImage(publicId: string): Promise<void> {
    if (!publicId) {
      return;
    }

    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });
  }
}
