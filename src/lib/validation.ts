/** Backward-compatible re-export of core Zod primitives from centralized validation schemas. */
export {
  emailSchema,
  optionalEmailSchema,
  optionalPhoneSchema,
  passwordSchema,
  passwordStrength,
  requiredPhoneSchema,
  optionalUrlSchema,
  slugSchema,
} from "./validations/common.schema";
