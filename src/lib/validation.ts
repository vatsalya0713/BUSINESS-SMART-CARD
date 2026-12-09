import { z } from "zod";

import { isValidEmail, normalisePhone, toSafeWebUrl } from "@/lib/safe-url";

/** Shared, reusable Zod primitives for all forms. */
export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .refine(isValidEmail, "Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[0-9]/, "Include a number");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || !!normalisePhone(v), "Enter a valid phone number, e.g. +91 98765 43210");

export const requiredPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .refine((v) => !!normalisePhone(v), "Enter a valid phone number, e.g. +91 98765 43210");

export const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || !!toSafeWebUrl(v), "Enter a valid website, e.g. example.com");

export const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || isValidEmail(v), "Enter a valid email address");

export const slugSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(60, "At most 60 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

/** Password strength 0–4 for meters. */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return s as 0 | 1 | 2 | 3 | 4;
}
