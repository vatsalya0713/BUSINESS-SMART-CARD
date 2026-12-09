import { z } from "zod";

import { idSchema } from "./common.schema";

export const ALLOWED_IMAGE_MIMES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;

export const createSignedUploadSchema = z
  .object({
    fileName: z.string().trim().min(1).max(200),
    mimeType: z.enum(ALLOWED_IMAGE_MIMES, {
      error: "Only PNG, JPEG, and WebP images are permitted (SVG is disallowed).",
    }),
    sizeBytes: z
      .number()
      .int()
      .positive()
      .max(MAX_IMAGE_UPLOAD_BYTES, "File exceeds the 5 MB upload limit"),
    purpose: z.enum(["avatar", "logo", "cover", "gallery", "portfolio", "qr_logo"]),
    organizationId: idSchema.optional(),
  })
  .strict();

export const confirmUploadSchema = z
  .object({
    assetId: idSchema,
    previewUrl: z.string().trim().max(2048).optional(),
  })
  .strict();
