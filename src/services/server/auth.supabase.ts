import "server-only";

import { cookies } from "next/headers";

import { siteConfig } from "@/config/site";
import { checkRateLimit } from "@/lib/server-only/rate-limit";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  signupSchema,
  verifyEmailSchema,
} from "@/lib/validations";
import type { AuthService, OnboardingInput } from "@/services/contracts/auth.contract";
import { errResult, okResult } from "@/services/errors";

import { ACTIVE_ORG_COOKIE_NAME } from "./session.supabase";

export const supabaseServerAuthService = {
  async signIn(input) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid login credentials.");
    }
    const rl = checkRateLimit(`auth:signin:${parsed.data.email.toLowerCase()}`, 12, 60_000);
    if (!rl.allowed) {
      return errResult("RATE_LIMITED", "Too many sign-in attempts. Please wait a moment and try again.");
    }

    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return errResult("UNAUTHENTICATED", "Invalid email or password.");
    }
    return okResult({ redirectTo: "/dashboard" });
  },

  async login(input) {
    return this.signIn(input);
  },

  async signUp(input) {
    const parsed = signupSchema.safeParse({ ...input, acceptTerms: true });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid signup input.");
    }
    const rl = checkRateLimit(`auth:signup:${parsed.data.email.toLowerCase()}`, 8, 60_000);
    if (!rl.allowed) {
      return errResult("RATE_LIMITED", "Too many signup attempts. Please try again shortly.");
    }

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.name },
        emailRedirectTo: `${siteConfig.url}/auth/callback?next=/onboarding`,
      },
    });

    if (error) {
      return errResult("VALIDATION_ERROR", error.message);
    }

    // Ensure profile row exists safely if auto-confirm is enabled locally
    if (data.user) {
      await supabase
        .from("profiles")
        .upsert(
          { id: data.user.id, full_name: parsed.data.name, email: parsed.data.email },
          { onConflict: "id", ignoreDuplicates: true },
        );
    }

    return okResult({ redirectTo: data.session ? "/onboarding" : "/verify-email" });
  },

  async signup(input) {
    return this.signUp(input);
  },

  async signOut() {
    const supabase = await getSupabaseServerClient();
    await supabase.auth.signOut();
    const cookieStore = await cookies();
    cookieStore.delete(ACTIVE_ORG_COOKIE_NAME);
    return okResult(null);
  },

  async signInWithGoogle() {
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteConfig.url}/auth/callback?next=/dashboard`,
      },
    });
    if (error || !data.url) {
      return errResult("INTERNAL_ERROR", "Unable to start Google sign-in right now.");
    }
    return okResult({ redirectTo: data.url });
  },

  async requestPasswordReset(email) {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid email address.");
    }
    const rl = checkRateLimit(`auth:reset:${parsed.data.email.toLowerCase()}`, 6, 60_000);
    if (!rl.allowed) {
      return errResult("RATE_LIMITED", "Please wait before requesting another reset link.");
    }

    const supabase = await getSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${siteConfig.url}/auth/callback?next=/reset-password`,
    });
    // Always return generic success to avoid user email enumeration.
    return okResult(null);
  },

  async resetPassword(input) {
    const password = typeof input === "string" ? input : input.password;
    if (!password || password.length < 8) {
      return errResult("VALIDATION_ERROR", "Password must be at least 8 characters.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return errResult("UNAUTHENTICATED", "Reset session is missing or expired. Open the reset link from your email again.");
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return errResult("VALIDATION_ERROR", "Unable to update password cleanly.");
    }
    return okResult(null);
  },

  async verifyEmail(token) {
    const parsed = verifyEmailSchema.safeParse({ code: token });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid verification code.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) {
      return errResult("UNAUTHENTICATED", "Open the verification link from your inbox or sign in to verify.");
    }
    const { error } = await supabase.auth.verifyOtp({
      email: user.email,
      token: parsed.data.code,
      type: "signup",
    });
    if (error) {
      return errResult("VALIDATION_ERROR", "Verification code is invalid or expired.");
    }
    return okResult(null);
  },

  async resendVerificationEmail() {
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) {
      return errResult("UNAUTHENTICATED", "Sign in to resend verification instructions.");
    }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: user.email,
      options: { emailRedirectTo: `${siteConfig.url}/auth/callback?next=/onboarding` },
    });
    if (error) {
      return errResult("RATE_LIMITED", "Please wait before requesting another verification email.");
    }
    return okResult(null);
  },

  async completeOnboarding(input: OnboardingInput) {
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return errResult("UNAUTHENTICATED", "You must be signed in to complete onboarding.");
    }
    if (!input.fullName.trim()) {
      return errResult("VALIDATION_ERROR", "Full name is required.");
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: input.fullName.trim(),
        avatar_url: input.photoUrl ?? null,
        country: input.country,
        language: input.language,
        onboarding_completed: true,
        onboarding_goal: input.goal,
        onboarding_category: input.category,
      })
      .eq("id", user.id);

    if (profileError) {
      return errResult("INTERNAL_ERROR", "Unable to save onboarding profile.");
    }

    return okResult(input);
  },
} satisfies AuthService;
