"use server";

import type { OnboardingInput, ResetPasswordInput, SignInInput, SignUpInput } from "@/services/contracts/auth.contract";
import { getServerServices } from "@/services/server";

export async function signInAction(input: SignInInput) {
  return getServerServices().auth.signIn(input);
}

export async function signUpAction(input: SignUpInput) {
  return getServerServices().auth.signUp(input);
}

export async function signOutAction() {
  return getServerServices().auth.signOut();
}

export async function signInWithGoogleAction() {
  return getServerServices().auth.signInWithGoogle();
}

export async function requestPasswordResetAction(email: string) {
  return getServerServices().auth.requestPasswordReset(email);
}

export async function resetPasswordAction(input: ResetPasswordInput | string) {
  return getServerServices().auth.resetPassword(input);
}

export async function verifyEmailAction(token: string) {
  return getServerServices().auth.verifyEmail(token);
}

export async function resendVerificationEmailAction() {
  return getServerServices().auth.resendVerificationEmail();
}

export async function completeOnboardingAction(input: OnboardingInput) {
  return getServerServices().auth.completeOnboarding(input);
}

export async function getCurrentUserAction() {
  return getServerServices().session.getCurrentUser();
}

export async function getCurrentContextAction() {
  return getServerServices().session.getCurrentContext();
}
