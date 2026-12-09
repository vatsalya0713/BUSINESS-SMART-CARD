import { z } from "zod";

import { hexColorSchema, idSchema, optionalApprovedImageUrlSchema, slugSchema } from "./common.schema";

export const createOrganizationSchema = z
  .object({
    name: z.string().trim().min(2, "Organization name is required").max(120),
    slug: slugSchema.optional(),
    brandColor: hexColorSchema.default("#2563EB"),
    logoUrl: optionalApprovedImageUrlSchema,
  })
  .strict();

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    brandColor: hexColorSchema.optional(),
    logoUrl: optionalApprovedImageUrlSchema,
    departments: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  })
  .strict();

export const switchOrganizationSchema = z
  .object({
    organizationId: idSchema,
  })
  .strict();
