import "server-only";

import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  deleteAccountRequestSchema,
  updateAccountPreferencesSchema,
  updateAccountPrivacySchema,
  updateAccountProfileSchema,
} from "@/lib/validations";
import type { AccountService } from "@/services/contracts/account.contract";
import { errResult, okResult } from "@/services/errors";
import type { AccountPreferences, AccountPrivacySettings, User } from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

let defaultPrefs: AccountPreferences = {
  theme: "system",
  defaultCurrency: "INR",
  language: "en",
  timezone: "Asia/Kolkata",
  emailNotifications: true,
  leadAlerts: true,
  weeklyDigest: false,
};

let defaultPrivacy: AccountPrivacySettings = {
  showPoweredByBadge: true,
  allowSearchIndexingByDefault: true,
  shareAnalyticsWithOrgAdmins: true,
};

export const supabaseServerAccountService = {
  async getProfile(): Promise<User | null> {
    return supabaseServerSessionService.getCurrentUser();
  },

  async updateProfile(input) {
    const parsed = updateAccountProfileSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid profile data.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in to update your profile.");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.name,
        email: parsed.data.email,
        country: parsed.data.country,
        language: parsed.data.language,
        avatar_url: parsed.data.avatarUrl ?? null,
      })
      .eq("id", user.id);

    if (error) {
      return errResult("FORBIDDEN", "Unable to update profile fields.");
    }

    const updated = await supabaseServerSessionService.getCurrentUser();
    if (!updated) return errResult("UNAUTHENTICATED", "Session expired.");
    return okResult(updated);
  },

  async getPreferences() {
    const user = await supabaseServerSessionService.getCurrentUser();
    return {
      ...defaultPrefs,
      ...(user ? { language: user.language } : {}),
    };
  },

  async updatePreferences(input) {
    const parsed = updateAccountPreferencesSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid preferences.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in to update preferences.");

    if (parsed.data.language) {
      await supabase
        .from("profiles")
        .update({ language: parsed.data.language })
        .eq("id", user.id);
    }
    defaultPrefs = { ...defaultPrefs, ...parsed.data };
    return okResult(structuredClone(defaultPrefs));
  },

  async getPrivacy() {
    return structuredClone(defaultPrivacy);
  },

  async updatePrivacy(input) {
    const parsed = updateAccountPrivacySchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid privacy settings.");
    }
    defaultPrivacy = { ...defaultPrivacy, ...parsed.data };
    return okResult(structuredClone(defaultPrivacy));
  },

  async requestAccountDeletion(input) {
    if (input) {
      const parsed = deleteAccountRequestSchema.safeParse(input);
      if (!parsed.success) {
        return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Confirmation required.");
      }
    }
    const user = await supabaseServerSessionService.getCurrentUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");
    return okResult({ requestedAt: new Date().toISOString() });
  },
} satisfies AccountService;
