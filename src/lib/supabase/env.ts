import { AppServiceError } from "@/services/errors";

export type ActiveServiceProvider = "mock" | "supabase";

export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

/**
 * Active service provider selector (`NEXT_PUBLIC_SERVICE_PROVIDER`).
 * Defaults cleanly to `"mock"` for local demonstrations and existing test suites
 * unless `"supabase"` is explicitly selected.
 */
export function getConfiguredServiceProvider(): ActiveServiceProvider {
  const raw = process.env.NEXT_PUBLIC_SERVICE_PROVIDER?.trim().toLowerCase();
  if (raw === "supabase") return "supabase";
  return "mock";
}

export function isSupabaseProviderEnabled(): boolean {
  return getConfiguredServiceProvider() === "supabase";
}

/**
 * Validates and returns public Supabase configuration (`NEXT_PUBLIC_SUPABASE_URL` &
 * `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Reads public environment keys only.
 */
export function getSupabasePublicEnv(): SupabasePublicEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !/^https?:\/\/.+/.test(url)) {
    throw new AppServiceError(
      "INTERNAL_ERROR",
      "Supabase URL configuration is missing or invalid.",
    );
  }
  if (!publishableKey || publishableKey.length < 16) {
    throw new AppServiceError(
      "INTERNAL_ERROR",
      "Supabase publishable key configuration is missing or invalid.",
    );
  }

  return { url, publishableKey };
}

/** Non-throwing configuration readiness helper for health checks & diagnostics. */
export function hasSupabasePublicEnv(): boolean {
  try {
    getSupabasePublicEnv();
    return true;
  } catch {
    return false;
  }
}
