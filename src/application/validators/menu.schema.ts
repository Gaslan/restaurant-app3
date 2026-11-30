import { z } from "zod";

export const createMenuSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Menü adı en az 2 karakter olmalıdır.")
    .max(80, "Menü adı en fazla 80 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(300, "Açıklama en fazla 300 karakter olabilir.")
    .optional()
    .default(""),
  isActive: z.boolean().optional().default(true),
});

export const updateMenuSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Menü adı en az 2 karakter olmalıdır.")
    .max(80, "Menü adı en fazla 80 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(300, "Açıklama en fazla 300 karakter olabilir.")
    .optional()
    .default(""),
  isActive: z.boolean(),
});

export const toggleMenuActiveSchema = z.object({
  isActive: z.boolean(),
});

export const reorderSchema = z
  .object({
    itemId: z.string().trim().min(1, "Öğe kimliği zorunludur."),
    prevSortOrder: z
      .string()
      .min(1, "Geçersiz sıralama anahtarı.")
      .nullable(),
    nextSortOrder: z
      .string()
      .min(1, "Geçersiz sıralama anahtarı.")
      .nullable(),
  })
  .refine(
    (value) =>
      value.prevSortOrder === null ||
      value.nextSortOrder === null ||
      value.prevSortOrder < value.nextSortOrder,
    {
      message: "Geçersiz sıralama aralığı.",
      path: ["nextSortOrder"],
    },
  );

export type CreateMenuFormInput = z.input<typeof createMenuSchema>;
export type CreateMenuValidatedInput = z.output<typeof createMenuSchema>;
export type UpdateMenuFormInput = z.input<typeof updateMenuSchema>;
export type UpdateMenuValidatedInput = z.output<typeof updateMenuSchema>;
export type ReorderInput = z.output<typeof reorderSchema>;
