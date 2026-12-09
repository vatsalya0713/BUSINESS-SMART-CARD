import type { ServiceResult } from "@/services/errors";
import type { AccountPreferences, AccountPrivacySettings, User } from "@/types";

export interface UpdateProfileInput {
  name: string;
  email: string;
  country: string;
  language: string;
  avatarUrl?: string;
}

export interface AccountDeletionInput {
  confirmationText: "DELETE";
  reason?: string;
}

export interface AccountService {
  getProfile(): Promise<User | null>;
  updateProfile(input: UpdateProfileInput): Promise<ServiceResult<User>>;
  getPreferences(): Promise<AccountPreferences>;
  updatePreferences(input: Partial<AccountPreferences>): Promise<ServiceResult<AccountPreferences>>;
  getPrivacy(): Promise<AccountPrivacySettings>;
  updatePrivacy(input: Partial<AccountPrivacySettings>): Promise<ServiceResult<AccountPrivacySettings>>;
  requestAccountDeletion(input?: AccountDeletionInput): Promise<ServiceResult<{ requestedAt: string }>>;
}
