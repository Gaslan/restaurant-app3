"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import {
  uploadRestaurantImageAction,
  type UploadImageFolder,
} from "@/actions/upload.actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ImageAsset } from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export interface ImageUploadFieldProps {
  restaurantId: string;
  folder: UploadImageFolder;
  value: ImageAsset | null;
  onChange: (asset: ImageAsset | null) => void;
  label?: string;
  description?: string;
  aspectRatio?: "square" | "video" | "wide";
  objectFit?: "contain" | "cover";
  disabled?: boolean;
  className?: string;
}

const ASPECT_CLASS_MAP: Record<
  NonNullable<ImageUploadFieldProps["aspectRatio"]>,
  string
> = {
  square: "aspect-square max-w-[200px]",
  video: "aspect-video",
  wide: "aspect-[16/7]",
};

export function ImageUploadField({
  restaurantId,
  folder,
  value,
  onChange,
  label,
  description,
  aspectRatio = "video",
  objectFit = "cover",
  disabled = false,
  className,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const isBusy = disabled || isUploading;

  function resetInput() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function processFile(file: File | undefined) {
    if (!file || isBusy) {
      resetInput();
      return;
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      toast.error(tr.upload.invalidType);
      resetInput();
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error(tr.upload.fileTooLarge);
      resetInput();
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await uploadRestaurantImageAction(
        restaurantId,
        folder,
        formData,
      );

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      onChange(result.data);
      toast.success(tr.upload.uploadSuccess);
    } catch {
      toast.error(tr.upload.uploadError);
    } finally {
      setIsUploading(false);
      resetInput();
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    void processFile(file);
  }

  function handleDragOver(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isBusy && !isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isBusy) return;
    const file = event.dataTransfer.files?.[0];
    void processFile(file);
  }

  function openFilePicker() {
    if (isBusy) return;
    inputRef.current?.click();
  }

  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <div className="space-y-0.5">
          <Label htmlFor={inputId}>{label}</Label>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={isBusy}
        className="sr-only"
      />

      {value ? (
        <div className="space-y-3">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "relative w-full overflow-hidden rounded-xl border bg-muted/30 transition-colors",
              ASPECT_CLASS_MAP[aspectRatio],
              isDragging ? "border-primary bg-primary/5" : "border-border",
            )}
          >
            <Image
              src={value.url}
              alt={label ?? "Yüklenen görsel"}
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className={cn(
                objectFit === "contain" ? "object-contain p-2" : "object-cover",
              )}
            />

            {isUploading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-xs">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span className="text-xs font-medium text-foreground">
                  {tr.upload.uploading}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={openFilePicker}
            >
              <RefreshCw className="size-3.5" />
              <span>{tr.upload.changeImage}</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isBusy}
              onClick={() => onChange(null)}
            >
              <Trash2 className="size-3.5" />
              <span>{tr.upload.removeImage}</span>
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openFilePicker}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          disabled={isBusy}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
            aspectRatio === "square" ? "max-w-[260px]" : "",
            isDragging
              ? "border-primary bg-primary/5 text-primary"
              : "border-border bg-muted/20 text-muted-foreground hover:border-primary/50 hover:bg-muted/40",
          )}
        >
          {isUploading ? (
            <>
              <Loader2 className="size-7 animate-spin text-primary" />
              <span className="text-sm font-medium text-foreground">
                {tr.upload.uploading}
              </span>
            </>
          ) : (
            <>
              <span className="flex size-10 items-center justify-center rounded-full bg-background shadow-xs ring-1 ring-border">
                {isDragging ? (
                  <UploadCloud className="size-5 text-primary" />
                ) : (
                  <ImagePlus className="size-5 text-muted-foreground" />
                )}
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {tr.upload.dropzoneHint}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tr.upload.formatHint}
                </p>
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}
