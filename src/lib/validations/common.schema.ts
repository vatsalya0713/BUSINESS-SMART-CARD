import { z } from "zod";

import { isValidEmail, normalisePhone, toSafeWebUrl } from "@/lib/safe-url";

/** Strict identifier primitive (excludes whitespace and control chars). */
export const idSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(128, "Identifier is too long")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid identifier format");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .refine(isValidEmail, "Enter a valid email address");

export const optionalEmailSchema = z
  .string()
  .trim()
  .max(254, "Email is too long")
  .optional()
  .refine((v) => !v || isValidEmail(v), "Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[0-9]/, "Include a number");

export const requiredPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .refine((v) => !!normalisePhone(v), "Enter a valid phone number, e.g. +91 98765 43210");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || !!normalisePhone(v), "Enter a valid phone number, e.g. +91 98765 43210");

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(2048, "URL is too long")
  .refine((v) => !!toSafeWebUrl(v), "Enter a valid HTTP/HTTPS URL");

export const optionalUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .optional()
  .refine((v) => !v || !!toSafeWebUrl(v), "Enter a valid website, e.g. example.com");

/** Strict hex color validator (#RGB or #RRGGBB only). */
export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "Use a valid hex color such as #2563EB");

/** Approved image URL policy: only HTTPS URLs or root-relative safe paths (no javascript:, data:, vbscript:, or //). */
export function isApprovedImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) {
    return !/[\s"'<>\\]/.test(value);
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const approvedImageUrlSchema = z
  .string()
  .trim()
  .max(2048, "Image URL is too long")
  .refine(isApprovedImageUrl, "Only HTTPS image URLs or safe local paths are allowed");

export const optionalApprovedImageUrlSchema = z
  .string()
  .trim()
  .max(2048, "Image URL is too long")
  .optional()
  .refine((v) => !v || isApprovedImageUrl(v), "Only HTTPS image URLs or safe local paths are allowed");

export const slugSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(60, "At most 60 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

export const paginationQuerySchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  cursor: z.string().trim().max(256).optional(),
  search: z.string().trim().max(120).optional(),
});

/** Password strength 0–4 for meters. */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return s as 0 | 1 | 2 | 3 | 4;
}
