import { z } from "zod";

import { hexColorSchema, idSchema } from "./common.schema";

export const createQrRecordSchema = z
  .object({
    label: z.string().trim().min(1, "QR label is required").max(100),
    cardId: idSchema,
    organizationId: idSchema.optional(),
    fgColor: hexColorSchema.default("#111827"),
    bgColor: hexColorSchema.default("#FFFFFF"),
    hasLogo: z.boolean().default(false),
    logoAssetId: idSchema.optional(),
  })
  .strict();

export const updateQrRecordSchema = z
  .object({
    label: z.string().trim().min(1).max(100).optional(),
    fgColor: hexColorSchema.optional(),
    bgColor: hexColorSchema.optional(),
    hasLogo: z.boolean().optional(),
    logoAssetId: idSchema.nullable().optional(),
  })
  .strict();
