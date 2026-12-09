import { z } from "zod";

import { emailSchema, passwordSchema } from "./common.schema";

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password is required").max(128),
    remember: z.boolean().optional(),
  })
  .strict();

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Full name is required").max(100),
    email: emailSchema,
    password: passwordSchema,
    acceptTerms: z.literal(true, { error: "Accept the terms to continue" }),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
    token: z.string().trim().min(1).max(512).optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});
