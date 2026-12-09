"use server";

import type { AccountDeletionInput, UpdateProfileInput } from "@/services/contracts/account.contract";
import { getServerServices } from "@/services/server";
import type { AccountPreferences, AccountPrivacySettings } from "@/types";

export async function getProfileAction() {
  return getServerServices().account.getProfile();
}

export async function updateProfileAction(input: UpdateProfileInput) {
  return getServerServices().account.updateProfile(input);
}

export async function getPreferencesAction() {
  return getServerServices().account.getPreferences();
}

export async function updatePreferencesAction(input: Partial<AccountPreferences>) {
  return getServerServices().account.updatePreferences(input);
}

export async function getPrivacyAction() {
  return getServerServices().account.getPrivacy();
}

export async function updatePrivacyAction(input: Partial<AccountPrivacySettings>) {
  return getServerServices().account.updatePrivacy(input);
}

export async function requestAccountDeletionAction(input?: AccountDeletionInput) {
  return getServerServices().account.requestAccountDeletion(input);
}
