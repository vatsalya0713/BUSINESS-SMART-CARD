import type { AuthService } from "../contracts";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Phase 1 UI interaction handlers only.
 * Does NOT implement fake authentication or store credentials; Phase 2 will
 * bind this contract to Supabase Auth.
 */
export const mockAuthService: AuthService = {
  async login({ email }) {
    await delay(450);
    if (email.toLowerCase().includes("error")) {
      return { ok: false, error: "Simulated sign-in error triggered by 'error' in email." };
    }
    return { ok: true, data: { redirectTo: "/dashboard" } };
  },

  async signup({ email }) {
    await delay(500);
    if (email.toLowerCase().includes("taken")) {
      return { ok: false, error: "Simulated conflict: an account with this email already exists." };
    }
    return { ok: true, data: { redirectTo: "/verify-email" } };
  },

  async requestPasswordReset() {
    await delay(450);
    return { ok: true, data: null };
  },

  async resetPassword() {
    await delay(450);
    return { ok: true, data: null };
  },

  async verifyEmail(code) {
    await delay(400);
    if (code.trim().length !== 6) {
      return { ok: false, error: "Enter the 6-digit verification code." };
    }
    return { ok: true, data: null };
  },

  async completeOnboarding(input) {
    await delay(450);
    return { ok: true, data: input };
  },
};
