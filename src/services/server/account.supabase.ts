import "server-only";

import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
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

const DEFAULT_PREFERENCES: Readonly<AccountPreferences> = Object.freeze({
  theme: "system",
  defaultCurrency: "INR",
  language: "en",
  timezone: "Asia/Kolkata",
  emailNotifications: true,
  leadAlerts: true,
  weeklyDigest: false,
});

const DEFAULT_PRIVACY: Readonly<AccountPrivacySettings> = Object.freeze({
  showPoweredByBadge: true,
  allowSearchIndexingByDefault: true,
  shareAnalyticsWithOrgAdmins: true,
});

type UserSettingsRow = Database["public"]["Tables"]["user_settings"]["Row"];

function mapPreferencesRow(row: Partial<UserSettingsRow> | null, fallbackLanguage?: string): AccountPreferences {
  return {
    theme: row?.theme ?? DEFAULT_PREFERENCES.theme,
    defaultCurrency: row?.default_currency ?? DEFAULT_PREFERENCES.defaultCurrency,
    language: row?.language ?? fallbackLanguage ?? DEFAULT_PREFERENCES.language,
    timezone: row?.timezone ?? DEFAULT_PREFERENCES.timezone,
    emailNotifications: row?.email_notifications ?? DEFAULT_PREFERENCES.emailNotifications,
    leadAlerts: row?.lead_alerts ?? DEFAULT_PREFERENCES.leadAlerts,
    weeklyDigest: row?.weekly_digest ?? DEFAULT_PREFERENCES.weeklyDigest,
  };
}

function mapPrivacyRow(row: Partial<UserSettingsRow> | null): AccountPrivacySettings {
  return {
    showPoweredByBadge: row?.show_powered_by_badge ?? DEFAULT_PRIVACY.showPoweredByBadge,
    allowSearchIndexingByDefault:
      row?.allow_search_indexing_by_default ?? DEFAULT_PRIVACY.allowSearchIndexingByDefault,
    shareAnalyticsWithOrgAdmins:
      row?.share_analytics_with_org_admins ?? DEFAULT_PRIVACY.shareAnalyticsWithOrgAdmins,
  };
}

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

  async getPreferences(): Promise<AccountPreferences> {
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ...DEFAULT_PREFERENCES };
    }

    const [{ data: settings }, { data: profile }] = await Promise.all([
      supabase.from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles").select("language").eq("id", user.id).maybeSingle(),
    ]);

    return mapPreferencesRow(settings ?? null, profile?.language);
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

    const { data: existing } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const current = mapPreferencesRow(existing ?? null);
    const merged: AccountPreferences = { ...current, ...parsed.data };

    const { data: saved, error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: user.id,
          theme: merged.theme,
          default_currency: merged.defaultCurrency,
          language: merged.language,
          timezone: merged.timezone,
          email_notifications: merged.emailNotifications,
          lead_alerts: merged.leadAlerts,
          weekly_digest: merged.weeklyDigest,
        },
        { onConflict: "user_id" },
      )
      .select("*")
      .single();

    if (error || !saved) {
      return errResult("FORBIDDEN", "Unable to persist user preferences.");
    }

    if (parsed.data.language) {
      await supabase
        .from("profiles")
        .update({ language: parsed.data.language })
        .eq("id", user.id);
    }

    return okResult(mapPreferencesRow(saved));
  },

  async getPrivacy(): Promise<AccountPrivacySettings> {
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ...DEFAULT_PRIVACY };
    }

    const { data: settings } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    return mapPrivacyRow(settings ?? null);
  },

  async updatePrivacy(input) {
    const parsed = updateAccountPrivacySchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid privacy settings.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in to update privacy settings.");

    const { data: existing } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const current = mapPrivacyRow(existing ?? null);
    const merged: AccountPrivacySettings = { ...current, ...parsed.data };

    const { data: saved, error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: user.id,
          show_powered_by_badge: merged.showPoweredByBadge,
          allow_search_indexing_by_default: merged.allowSearchIndexingByDefault,
          share_analytics_with_org_admins: merged.shareAnalyticsWithOrgAdmins,
        },
        { onConflict: "user_id" },
      )
      .select("*")
      .single();

    if (error || !saved) {
      return errResult("FORBIDDEN", "Unable to persist privacy settings.");
    }

    return okResult(mapPrivacyRow(saved));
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
    return errResult(
      "NOT_IMPLEMENTED",
      "Self-service account deletion is not enabled yet. Contact support for account closure.",
    );
  },
} satisfies AccountService;
