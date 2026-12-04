import { z } from "zod";

export const ANALYTICS_PRODUCT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export const trackQrEventsBatchSchema = z.object({
  welcomeViews: z.number().int().min(0).max(1).default(0),
  menuViews: z.number().int().min(0).max(3).default(0),
  productIds: z
    .array(z.string().regex(ANALYTICS_PRODUCT_ID_REGEX))
    .max(20)
    .default([]),
});

export const analyticsRangeSchema = z.enum(["7d", "30d"]).catch("7d");

export type TrackQrEventsBatchInput = z.infer<typeof trackQrEventsBatchSchema>;
