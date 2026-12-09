import { forgotPasswordSchema, loginSchema, signupSchema, verifyEmailSchema } from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";

import type { AuthService } from "../contracts/auth.contract";
import { setMockDemoSignedIn } from "./session.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Phase 2A mock authentication interaction handlers.
 * Real authentication, cookies, and session exchange bind to Supabase Auth in Phase 2B.
 */
export const mockAuthService = {
  async signIn(input) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid login credentials.");
    }
    await delay(250);
    if (parsed.data.email.toLowerCase().includes("error")) {
      return errResult("UNAUTHENTICATED", "Simulated sign-in error triggered by 'error' in email.");
    }
    setMockDemoSignedIn(true);
    return okResult({ redirectTo: "/dashboard" });
  },

  async login(input) {
    return this.signIn(input);
  },

  async signUp(input) {
    const parsed = signupSchema.safeParse({ ...input, acceptTerms: true });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid signup details.");
    }
    await delay(250);
    if (parsed.data.email.toLowerCase().includes("taken")) {
      return errResult("CONFLICT", "Simulated conflict: an account with this email already exists.");
    }
    return okResult({ redirectTo: "/verify-email" });
  },

  async signup(input) {
    return this.signUp(input);
  },

  async signOut() {
    await delay(100);
    setMockDemoSignedIn(false);
    return okResult(null);
  },

  async signInWithGoogle() {
    await delay(200);
    setMockDemoSignedIn(true);
    return okResult({ redirectTo: "/dashboard" });
  },

  async requestPasswordReset(email) {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Enter a valid email address.");
    }
    await delay(200);
    return okResult(null);
  },

  async resetPassword(input) {
    const password = typeof input === "string" ? input : input.password;
    if (!password || password.length < 8) {
      return errResult("VALIDATION_ERROR", "Password must be at least 8 characters.");
    }
    await delay(200);
    return okResult(null);
  },

  async verifyEmail(token) {
    const parsed = verifyEmailSchema.safeParse({ code: token });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Enter the 6-digit verification code.");
    }
    await delay(150);
    return okResult(null);
  },

  async resendVerificationEmail() {
    await delay(150);
    return okResult(null);
  },

  async completeOnboarding(input) {
    if (!input.fullName.trim()) {
      return errResult("VALIDATION_ERROR", "Full name is required.");
    }
    await delay(200);
    return okResult(input);
  },
} satisfies AuthService;
