import { z } from "zod";

import { emailSchema, optionalApprovedImageUrlSchema } from "./common.schema";

export const updateAccountProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Full name is required").max(100),
    email: emailSchema,
    country: z.string().trim().min(2).max(10),
    language: z.string().trim().min(2).max(16),
    avatarUrl: optionalApprovedImageUrlSchema,
  })
  .strict();

export const updateAccountPreferencesSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"]).optional(),
    defaultCurrency: z.enum(["INR", "USD", "EUR", "GBP", "AED"]).optional(),
    language: z.string().trim().min(2).max(16).optional(),
    timezone: z.string().trim().min(2).max(64).optional(),
    emailNotifications: z.boolean().optional(),
    leadAlerts: z.boolean().optional(),
    weeklyDigest: z.boolean().optional(),
  })
  .strict();

export const updateAccountPrivacySchema = z
  .object({
    showPoweredByBadge: z.boolean().optional(),
    allowSearchIndexingByDefault: z.boolean().optional(),
    shareAnalyticsWithOrgAdmins: z.boolean().optional(),
  })
  .strict();

export const deleteAccountRequestSchema = z
  .object({
    confirmationText: z.literal("DELETE", { error: 'Type "DELETE" to confirm account deletion' }),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();
