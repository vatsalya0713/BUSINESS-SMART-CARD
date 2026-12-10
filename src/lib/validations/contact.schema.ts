import { z } from "zod";

import { idSchema, optionalEmailSchema, optionalPhoneSchema, paginationQuerySchema } from "./common.schema";

export const contactSourceSchema = z.enum(["manual", "exchanged", "scanned", "imported", "lead"]);

export const createContactSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    designation: z.string().trim().max(100).optional(),
    company: z.string().trim().max(120).optional(),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    city: z.string().trim().max(80).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
    source: contactSourceSchema.default("manual"),
    notes: z.string().trim().max(1000).optional(),
    cardId: idSchema.optional(),
    organizationId: idSchema.optional(),
  })
  .strict();

export const updateContactSchema = createContactSchema.partial().strict();

export const contactQuerySchema = paginationQuerySchema.extend({
  ownerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  cardId: idSchema.optional(),
  source: z.union([contactSourceSchema, z.literal("all")]).optional(),
  tag: z.string().trim().max(40).optional(),
});
