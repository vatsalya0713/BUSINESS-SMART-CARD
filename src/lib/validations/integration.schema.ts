import { z } from "zod";

import { safeUrlSchema } from "./common.schema";

export const toggleIntegrationSchema = z
  .object({
    enabled: z.boolean(),
  })
  .strict();

export const configureIntegrationSchema = z
  .object({
    endpointUrl: safeUrlSchema.optional(),
    label: z.string().trim().max(80).optional(),
  })
  .strict();
