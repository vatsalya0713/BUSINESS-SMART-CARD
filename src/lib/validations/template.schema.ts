import { z } from "zod";

import { idSchema, slugSchema } from "./common.schema";

export const templateCategorySchema = z.enum([
  "minimal",
  "luxury",
  "corporate",
  "professional",
  "creative",
  "healthcare",
  "real-estate",
  "education",
  "hospitality",
  "legal",
  "technology",
  "finance",
  "freelancer",
]);

export const templateQuerySchema = z.object({
  category: z.union([templateCategorySchema, z.literal("all")]).optional(),
  tier: z.enum(["all", "free", "premium"]).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(["popular", "name", "newest"]).optional(),
  includeDrafts: z.boolean().optional(),
});

export const adminCreateTemplateSchema = z.object({
  id: idSchema.optional(),
  slug: slugSchema.optional(),
  name: z.string().trim().min(2).max(80),
  category: templateCategorySchema,
  tier: z.enum(["free", "premium"]),
  version: z.string().trim().regex(/^\d+\.\d+\.\d+$/, "Use semver format (e.g. 1.0.0)"),
  baseRendererKey: idSchema.default("aurora"),
  status: z.enum(["published", "draft"]).default("draft"),
  description: z.string().trim().min(4).max(300),
});
