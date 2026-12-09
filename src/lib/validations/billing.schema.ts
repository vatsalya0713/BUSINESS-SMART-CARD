import { z } from "zod";

import { idSchema, optionalPhoneSchema } from "./common.schema";

export const planIdSchema = z.enum(["free", "pro", "business", "enterprise"]);
export const billingIntervalSchema = z.enum(["monthly", "yearly"]);
export const currencyCodeSchema = z.enum(["INR", "USD", "EUR", "GBP", "AED"]);

export const createCheckoutSessionSchema = z
  .object({
    planId: planIdSchema,
    interval: billingIntervalSchema,
    currency: currencyCodeSchema.default("INR"),
    organizationId: idSchema.optional(),
  })
  .strict();

export const createNfcOrderSchema = z
  .object({
    cardId: idSchema,
    cardType: z.enum(["PVC Matte", "PVC Glossy", "Metal Black", "Metal Gold", "Bamboo"]),
    quantity: z.number().int().min(1).max(500),
    recipientName: z.string().trim().min(2).max(100),
    phone: optionalPhoneSchema,
    city: z.string().trim().min(2).max(80),
  })
  .strict();
