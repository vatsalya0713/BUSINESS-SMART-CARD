import type { ServiceResult } from "@/services/errors";
import type { AccountType, BusinessCategory } from "@/types";

export interface OnboardingInput {
  accountType: AccountType;
  fullName: string;
  photoUrl?: string;
  country: string;
  language: string;
  category: BusinessCategory;
  goal: "branding" | "promotion" | "employees" | "leads";
}

export interface SignInInput {
  email: string;
  password: string;
  remember?: boolean;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface ResetPasswordInput {
  password: string;
  token?: string;
}

export interface AuthService {
  /** Phase 2A mock interaction handlers only — real auth binds in Phase 2B. */
  signUp(input: SignUpInput): Promise<ServiceResult<{ redirectTo: string }>>;
  signIn(input: SignInInput): Promise<ServiceResult<{ redirectTo: string }>>;
  signOut(): Promise<ServiceResult<null>>;
  signInWithGoogle(): Promise<ServiceResult<{ redirectTo: string }>>;
  requestPasswordReset(email: string): Promise<ServiceResult<null>>;
  resetPassword(input: ResetPasswordInput | string): Promise<ServiceResult<null>>;
  verifyEmail(token: string): Promise<ServiceResult<null>>;
  resendVerificationEmail(): Promise<ServiceResult<null>>;
  completeOnboarding(input: OnboardingInput): Promise<ServiceResult<OnboardingInput>>;
  /** Compatibility aliases for Phase 1 auth forms. */
  login(input: SignInInput): Promise<ServiceResult<{ redirectTo: string }>>;
  signup(input: SignUpInput): Promise<ServiceResult<{ redirectTo: string }>>;
}
