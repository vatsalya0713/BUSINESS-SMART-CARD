import {
  deleteAccountRequestSchema,
  updateAccountPreferencesSchema,
  updateAccountPrivacySchema,
  updateAccountProfileSchema,
} from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";
import type { AccountPreferences, AccountPrivacySettings } from "@/types";

import type { AccountService } from "../contracts/account.contract";
import { getMockDemoUser, isMockDemoSignedIn, patchMockDemoUser } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

let preferencesStore: AccountPreferences = {
  theme: "system",
  defaultCurrency: "INR",
  language: "en",
  timezone: "Asia/Kolkata",
  emailNotifications: true,
  leadAlerts: true,
  weeklyDigest: false,
};

let privacyStore: AccountPrivacySettings = {
  showPoweredByBadge: true,
  allowSearchIndexingByDefault: true,
  shareAnalyticsWithOrgAdmins: true,
};

export const mockAccountService = {
  async getProfile() {
    if (!isMockDemoSignedIn()) return null;
    return getMockDemoUser();
  },

  async updateProfile(input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to update your profile.");
    }
    const parsed = updateAccountProfileSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid profile data.");
    }
    const updated = patchMockDemoUser(parsed.data);
    return okResult(updated);
  },

  async getPreferences() {
    return clone(preferencesStore);
  },

  async updatePreferences(input) {
    const parsed = updateAccountPreferencesSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid preferences.");
    }
    preferencesStore = { ...preferencesStore, ...parsed.data };
    return okResult(clone(preferencesStore));
  },

  async getPrivacy() {
    return clone(privacyStore);
  },

  async updatePrivacy(input) {
    const parsed = updateAccountPrivacySchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid privacy settings.");
    }
    privacyStore = { ...privacyStore, ...parsed.data };
    return okResult(clone(privacyStore));
  },

  async requestAccountDeletion(input) {
    if (input) {
      const parsed = deleteAccountRequestSchema.safeParse(input);
      if (!parsed.success) {
        return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Confirmation is required.");
      }
    }
    return okResult({ requestedAt: new Date().toISOString() });
  },
} satisfies AccountService;
