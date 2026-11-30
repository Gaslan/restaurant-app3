import type { ImageAsset } from "../domain/common";

export interface IStorageService {
  uploadImage(buffer: Buffer, folder: string): Promise<ImageAsset>;
  deleteImage(publicId: string): Promise<void>;
}
