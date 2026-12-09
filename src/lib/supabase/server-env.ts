import "server-only";

import { AppServiceError } from "@/services/errors";

export interface SupabaseServerSecretEnv {
  secretKey: string;
}

/**
 * Validates privileged server-only Supabase credentials (`SUPABASE_SECRET_KEY`).
 * Fails closed without falling back to publishable keys or legacy demo credentials.
 */
export function getSupabaseServerSecretEnv(): SupabaseServerSecretEnv {
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!secretKey || secretKey.length < 16) {
    throw new AppServiceError(
      "INTERNAL_ERROR",
      "Server-only Supabase secret configuration is missing.",
    );
  }
  return { secretKey };
}
