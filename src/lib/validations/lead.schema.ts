import { z } from "zod";

import { emailSchema, idSchema, optionalEmailSchema, optionalPhoneSchema, paginationQuerySchema, slugSchema } from "./common.schema";

export const leadStatusSchema = z.enum(["new", "contacted", "qualified", "converted", "lost"]);
export const leadSourceSchema = z.enum(["card_enquiry", "qr_scan", "nfc_tap", "direct", "whatsapp"]);

export const enquiryInputSchema = z
  .object({
    cardSlug: slugSchema,
    name: z.string().trim().min(2, "Please enter your name").max(100),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    company: z.string().trim().max(120).optional(),
    message: z.string().trim().min(4, "Please write a brief message").max(1000),
  })
  .strict();

export const publicContactSubmitSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    email: emailSchema,
    phone: optionalPhoneSchema,
    topic: z.enum(["sales", "nfc", "support", "partnership"]),
    message: z.string().trim().min(10, "Please share a few details").max(1000),
  })
  .strict();

export const leadNoteInputSchema = z
  .object({
    body: z.string().trim().min(1, "Note cannot be empty").max(1000),
  })
  .strict();

export const leadQuerySchema = paginationQuerySchema.extend({
  ownerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  cardId: z.string().trim().max(128).optional(),
  status: z.union([leadStatusSchema, z.literal("all")]).optional(),
  source: z.union([leadSourceSchema, z.literal("all")]).optional(),
});
