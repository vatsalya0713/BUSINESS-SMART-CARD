import { z } from "zod";

import { idSchema } from "./common.schema";

const DOMAIN_REGEX = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}$/i;

export const addDomainSchema = z
  .object({
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .min(4, "Enter a valid domain, e.g. card.yourcompany.in")
      .max(253)
      .regex(DOMAIN_REGEX, "Enter a valid domain without https:// or paths"),
    cardId: idSchema.optional(),
    organizationId: idSchema.optional(),
  })
  .strict();

export const linkDomainCardSchema = z
  .object({
    cardId: idSchema.nullable(),
  })
  .strict();
