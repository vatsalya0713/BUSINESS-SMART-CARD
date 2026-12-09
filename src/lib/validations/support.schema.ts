import { z } from "zod";

import { emailSchema, optionalPhoneSchema, paginationQuerySchema } from "./common.schema";

export const submitPublicContactSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    email: emailSchema,
    phone: optionalPhoneSchema,
    topic: z.enum(["sales", "nfc", "support", "partnership"]),
    message: z.string().trim().min(10, "Please share a few details").max(1000),
  })
  .strict();

export const createSupportTicketSchema = z
  .object({
    subject: z.string().trim().min(4, "Subject is required").max(160),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    message: z.string().trim().min(10, "Describe your issue").max(2000),
  })
  .strict();

export const replySupportTicketSchema = z
  .object({
    message: z.string().trim().min(2, "Reply cannot be empty").max(2000),
  })
  .strict();

export const ticketQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["all", "open", "pending", "resolved", "closed"]).optional(),
});
