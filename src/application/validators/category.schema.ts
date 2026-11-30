import { z } from "zod";
import { reorderSchema } from "./menu.schema";
import { imageAssetSchema } from "./restaurant.schema";

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Kategori adı en az 2 karakter olmalıdır.")
    .max(80, "Kategori adı en fazla 80 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(300, "Açıklama en fazla 300 karakter olabilir.")
    .optional()
    .default(""),
  image: imageAssetSchema.nullable().optional().default(null),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Kategori adı en az 2 karakter olmalıdır.")
    .max(80, "Kategori adı en fazla 80 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(300, "Açıklama en fazla 300 karakter olabilir.")
    .optional()
    .default(""),
  image: imageAssetSchema.nullable(),
  isActive: z.boolean(),
});

export const toggleCategoryActiveSchema = z.object({
  isActive: z.boolean(),
});

export const reorderCategorySchema = reorderSchema;

export type CreateCategoryFormInput = z.input<typeof createCategorySchema>;
export type CreateCategoryValidatedInput = z.output<
  typeof createCategorySchema
>;
export type UpdateCategoryFormInput = z.input<typeof updateCategorySchema>;
export type UpdateCategoryValidatedInput = z.output<
  typeof updateCategorySchema
>;
export type ReorderCategoryInput = z.output<typeof reorderCategorySchema>;
