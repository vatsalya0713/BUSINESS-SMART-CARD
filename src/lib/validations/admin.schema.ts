import { z } from "zod";

import { emailSchema, slugSchema } from "./common.schema";

export const adminUpdatePlatformSettingsSchema = z
  .object({
    platformName: z.string().trim().min(2).max(80),
    supportEmail: emailSchema,
    aiAssistantEnabled: z.boolean(),
    nfcCatalogEnabled: z.boolean(),
    maintenanceMode: z.boolean(),
  })
  .strict();

export const adminCreateCategorySchema = z
  .object({
    name: z.string().trim().min(2, "Category name is required").max(60),
    slug: slugSchema.optional(),
  })
  .strict();

export const adminCreateCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3)
      .max(24)
      .regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, hyphens or underscores"),
    discountType: z.enum(["percent", "fixed"]),
    value: z.number().positive(),
    maxRedemptions: z.number().int().positive().optional(),
    expiresAt: z.string().trim().optional(),
  })
  .strict()
  .refine((v) => v.discountType !== "percent" || v.value <= 100, {
    message: "Percentage discount cannot exceed 100",
    path: ["value"],
  });
