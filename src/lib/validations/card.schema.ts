import { z } from "zod";

import {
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

export const cardCreateSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, "Card name is required").max(120),
  templateId: idSchema,
  templateVersion: z.string().trim().max(32).optional(),
  ownershipType: cardOwnershipTypeSchema.optional(),
  organizationId: idSchema.optional(),
  assignedMemberId: idSchema.optional(),
  accountType: accountTypeSchema.default("individual"),
  status: cardStatusSchema.default("draft"),
  visibility: cardVisibilitySchema.default("public"),
  profile: cardProfileSchema,
  business: cardBusinessSchema,
  contact: cardContactSchema,
  theme: cardThemeOverridesSchema.default({}),
});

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
    theme: cardThemeOverridesSchema.optional(),
  })
  .passthrough();

export const cardListQuerySchema = paginationQuerySchema.extend({
  ownerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  scope: cardScopeSchema.optional(),
  status: z.union([cardStatusSchema, z.literal("all")]).optional(),
  visibility: cardVisibilitySchema.optional(),
});
