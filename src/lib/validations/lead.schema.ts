import { z } from "zod";

import {
  emailSchema,
  idSchema,
  optionalEmailSchema,
  optionalPhoneSchema,
  paginationQuerySchema,
  slugSchema,
} from "./common.schema";

export const leadStatusSchema = z.enum([
  "new",
  "contacted",
  "qualified",
  "proposal_sent",
  "converted",
  "lost",
]);

export const leadPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);

export const preferredContactMethodSchema = z.enum(["phone", "whatsapp", "email"]);

export const leadSourceSchema = z.enum([
  "public_website",
  "enquiry_form",
  "qr_code",
  "qr_scan",
  "nfc_tap",
  "manual",
  "referral",
  "whatsapp",
  "direct",
  "other",
]);

export const followupStatusSchema = z.enum(["pending", "completed", "cancelled"]);

export function sanitizeTextInput(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export const enquiryInputSchema = z
  .object({
    cardSlug: slugSchema,
    name: z.string().transform(sanitizeTextInput).pipe(z.string().min(2, "Please enter your name").max(100)),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    company: z.string().transform(sanitizeTextInput).pipe(z.string().max(120)).optional(),
    subject: z.string().transform(sanitizeTextInput).pipe(z.string().max(140)).optional(),
    message: z
      .string()
      .transform(sanitizeTextInput)
      .pipe(z.string().min(4, "Please write a brief message").max(1000)),
    preferredContactMethod: preferredContactMethodSchema.optional(),
    consent: z.boolean().optional(),
    source: leadSourceSchema.optional(),
    websiteHoneypot: z.string().max(200).optional(),
  })
  .strict();

export const createManualLeadSchema = z
  .object({
    cardId: idSchema,
    name: z.string().transform(sanitizeTextInput).pipe(z.string().min(2, "Lead name is required").max(100)),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    company: z.string().transform(sanitizeTextInput).pipe(z.string().max(120)).optional(),
    subject: z.string().transform(sanitizeTextInput).pipe(z.string().max(140)).optional(),
    message: z
      .string()
      .transform(sanitizeTextInput)
      .pipe(z.string().min(4, "Add brief enquiry details").max(1000)),
    preferredContactMethod: preferredContactMethodSchema.optional(),
    source: leadSourceSchema.default("manual"),
    priority: leadPrioritySchema.default("medium"),
  })
  .strict();

export const updateLeadStatusSchema = z
  .object({
    status: leadStatusSchema,
    lostReason: z.string().transform(sanitizeTextInput).pipe(z.string().max(500)).optional(),
  })
  .strict();

export const scheduleFollowupSchema = z
  .object({
    scheduledAt: z
      .string()
      .trim()
      .refine((v) => !Number.isNaN(Date.parse(v)), "Select a valid follow-up date & time"),
    notes: z.string().transform(sanitizeTextInput).pipe(z.string().max(500)).optional(),
    assignedMemberId: idSchema.optional(),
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
    body: z.string().transform(sanitizeTextInput).pipe(z.string().min(1, "Note cannot be empty").max(1000)),
  })
  .strict();

export const leadQuerySchema = paginationQuerySchema.extend({
  ownerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  cardId: z.string().trim().max(128).optional(),
  status: z.union([leadStatusSchema, z.literal("all")]).optional(),
  priority: z.union([leadPrioritySchema, z.literal("all")]).optional(),
  source: z.union([leadSourceSchema, z.literal("all")]).optional(),
  assignedMemberId: z.string().trim().max(128).optional(),
  dateFrom: z.string().trim().max(40).optional(),
  dateTo: z.string().trim().max(40).optional(),
  sortBy: z.enum(["newest", "oldest", "priority", "next_followup"]).optional(),
  onlyPendingFollowups: z.boolean().optional(),
});
