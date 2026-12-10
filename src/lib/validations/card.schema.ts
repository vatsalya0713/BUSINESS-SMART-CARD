import { z } from "zod";

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";

import {
  approvedImageUrlSchema,
  idSchema,
  optionalApprovedImageUrlSchema,
  optionalEmailSchema,
  optionalPhoneSchema,
  optionalUrlSchema,
  paginationQuerySchema,
  slugSchema,
} from "./common.schema";
import { cardThemeOverridesSchema } from "./theme.schema";

export const cardStatusSchema = z.enum(["draft", "published", "unpublished", "archived"]);
export const cardVisibilitySchema = z.enum(["public", "unlisted", "private"]);
export const accountTypeSchema = z.enum(["individual", "organization"]);
export const cardOwnershipTypeSchema = z.enum(["individual", "organization"]);
export const cardScopeSchema = z.enum(["personal", "organization", "all_accessible"]);

export const businessCategorySchema = z.enum([
  "doctor",
  "lawyer",
  "freelancer",
  "real-estate",
  "consultant",
  "agency",
  "corporate",
  "education",
  "healthcare",
  "other",
]);

export const cardSectionTypeSchema = z.enum([
  "about",
  "contact",
  "social",
  "services",
  "products",
  "gallery",
  "portfolio",
  "testimonials",
  "location",
  "hours",
  "enquiry",
]);

export const cardProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  designation: z.string().trim().max(120),
  bio: z.string().trim().max(2000),
  photoUrl: optionalApprovedImageUrlSchema,
  pronouns: z.string().trim().max(40).optional(),
});

export const cardBusinessSchema = z.object({
  companyName: z.string().trim().max(160),
  category: businessCategorySchema,
  logoUrl: optionalApprovedImageUrlSchema,
  tagline: z.string().trim().max(180).optional(),
  description: z.string().trim().max(2000).optional(),
  coverImageUrl: optionalApprovedImageUrlSchema,
  yearsInBusiness: z.number().int().min(0).max(200).optional(),
});

export const cardContactSchema = z.object({
  phone: optionalPhoneSchema,
  whatsapp: optionalPhoneSchema,
  email: optionalEmailSchema,
  website: optionalUrlSchema,
  address: z.string().trim().max(400).optional(),
  mapQuery: z.string().trim().max(240).optional(),
});

export const cardSectionConfigSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: cardSectionTypeSchema,
  visible: z.boolean(),
  title: z.string().trim().max(100).optional(),
});

export const socialLinkSchema = z.object({
  platform: z.enum([
    "linkedin",
    "instagram",
    "facebook",
    "twitter",
    "youtube",
    "github",
    "dribbble",
    "behance",
    "website",
  ]),
  url: z.string().trim().min(1).max(2048),
});

export const cardServiceItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1, "Service title is required").max(120),
  description: z.string().trim().max(600),
  price: z.string().trim().max(60).optional(),
  icon: z.string().trim().max(60).optional(),
});

export const cardProductItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1, "Product name is required").max(120),
  description: z.string().trim().max(600),
  price: z.string().trim().max(60).optional(),
  imageUrl: optionalApprovedImageUrlSchema,
});

export const cardGalleryItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  imageUrl: approvedImageUrlSchema,
  alt: z.string().trim().min(1, "Image alt text is required").max(160),
  caption: z.string().trim().max(240).optional(),
});

export const cardPortfolioItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1, "Portfolio title is required").max(140),
  description: z.string().trim().max(800),
  imageUrl: optionalApprovedImageUrlSchema,
  url: optionalUrlSchema,
  tags: z.array(z.string().trim().max(40)).max(12).optional(),
});

export const cardTestimonialItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  author: z.string().trim().min(1, "Author name is required").max(100),
  role: z.string().trim().max(120).optional(),
  quote: z.string().trim().min(1, "Testimonial quote is required").max(1000),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
});

export const workingHoursEntrySchema = z.object({
  day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
  open: z.string().trim().regex(/^\d{2}:\d{2}$/, "Use HH:mm format"),
  close: z.string().trim().regex(/^\d{2}:\d{2}$/, "Use HH:mm format"),
  closed: z.boolean(),
});

export const cardCreateSchema = z
  .object({
    slug: slugSchema,
    name: z.string().trim().min(1, "Card name is required").max(120),
    templateId: idSchema,
    templateVersion: z.string().trim().max(32).optional(),
    ownershipType: cardOwnershipTypeSchema.optional(),
    ownerId: z.string().max(128).optional(),
    organizationId: idSchema.optional(),
    assignedMemberId: idSchema.optional(),
    accountType: accountTypeSchema.default("individual"),
    status: cardStatusSchema.default("draft"),
    visibility: cardVisibilitySchema.default("public"),
    profile: cardProfileSchema,
    business: cardBusinessSchema,
    contact: cardContactSchema,
    socials: z.array(socialLinkSchema).max(20).optional(),
    sections: z.array(cardSectionConfigSchema).max(20).optional(),
    services: z.array(cardServiceItemSchema).max(30).optional(),
    products: z.array(cardProductItemSchema).max(30).optional(),
    gallery: z.array(cardGalleryItemSchema).max(30).optional(),
    portfolio: z.array(cardPortfolioItemSchema).max(30).optional(),
    testimonials: z.array(cardTestimonialItemSchema).max(30).optional(),
    hours: z.array(workingHoursEntrySchema).max(7).optional(),
    theme: cardThemeOverridesSchema.default({}),
  })
  .strict();

export const cardDraftPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: slugSchema.optional(),
    templateId: idSchema.optional(),
    templateVersion: z.string().trim().max(32).optional(),
    visibility: cardVisibilitySchema.optional(),
    profile: cardProfileSchema.partial().optional(),
    business: cardBusinessSchema.partial().optional(),
    contact: cardContactSchema.partial().optional(),
    sections: z.array(cardSectionConfigSchema).max(20).optional(),
    socials: z.array(socialLinkSchema).max(20).optional(),
    services: z.array(cardServiceItemSchema).max(30).optional(),
    products: z.array(cardProductItemSchema).max(30).optional(),
    gallery: z.array(cardGalleryItemSchema).max(30).optional(),
    portfolio: z.array(cardPortfolioItemSchema).max(30).optional(),
    testimonials: z.array(cardTestimonialItemSchema).max(30).optional(),
    hours: z.array(workingHoursEntrySchema).max(7).optional(),
    theme: cardThemeOverridesSchema.optional(),
  })
  .strip();

export const cardListQuerySchema = paginationQuerySchema.extend({
  ownerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  scope: cardScopeSchema.optional(),
  status: z.union([cardStatusSchema, z.literal("all")]).optional(),
  visibility: cardVisibilitySchema.optional(),
});

export interface PublishValidationResult {
  valid: boolean;
  message?: string;
  details?: Record<string, string>;
}

/**
 * Validates that a card draft is complete and safe before creating an immutable
 * published snapshot (`business_cards` + `card_published_snapshots`).
 */
export function validatePublishableDraft(input: {
  slug: string;
  name: string;
  templateId: string;
  visibility: string;
  profile: { fullName?: string; designation?: string; bio?: string; photoUrl?: string };
  business: { companyName?: string; category?: string; logoUrl?: string; coverImageUrl?: string };
  contact: { phone?: string; whatsapp?: string; email?: string; website?: string; address?: string };
}): PublishValidationResult {
  const details: Record<string, string> = {};

  if (!input.name || input.name.trim().length < 2) {
    details.name = "Card title must be at least 2 characters.";
  }

  const slugCheck = slugSchema.safeParse(input.slug);
  if (!slugCheck.success) {
    details.slug = slugCheck.error.issues[0]?.message ?? "Valid card slug is required.";
  }

  const tpl = TEMPLATE_REGISTRY.find((t) => t.id === input.templateId);
  if (!tpl || tpl.status !== "published") {
    details.templateId = "Selected template is invalid or unavailable for publishing.";
  }

  if (!["public", "unlisted", "private"].includes(input.visibility)) {
    details.visibility = "Select valid visibility (public, unlisted, or private).";
  }

  const profileCheck = cardProfileSchema.safeParse({
    fullName: input.profile.fullName ?? "",
    designation: input.profile.designation ?? "",
    bio: input.profile.bio ?? "",
    photoUrl: input.profile.photoUrl,
  });
  if (!profileCheck.success || (input.profile.fullName?.trim().length ?? 0) < 2) {
    details.fullName = "Full name (at least 2 characters) is required before publishing.";
  }

  const hasBusinessOrRole =
    (input.business.companyName?.trim().length ?? 0) >= 2 ||
    (input.profile.designation?.trim().length ?? 0) >= 2;
  if (!hasBusinessOrRole) {
    details.companyName = "Provide either your company name or designation before publishing.";
  }

  const contactCheck = cardContactSchema.safeParse(input.contact);
  if (!contactCheck.success) {
    details.contact = contactCheck.error.issues[0]?.message ?? "One or more contact fields are invalid.";
  } else {
    const hasChannel = Boolean(
      input.contact.phone?.trim() ||
        input.contact.whatsapp?.trim() ||
        input.contact.email?.trim() ||
        input.contact.website?.trim(),
    );
    if (!hasChannel) {
      details.contact = "Add at least one contact channel (phone, WhatsApp, email, or website) before publishing.";
    }
  }

  const firstMsg = Object.values(details)[0];
  return Object.keys(details).length === 0
    ? { valid: true }
    : { valid: false, message: firstMsg, details };
}
