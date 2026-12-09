import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getSupabasePublicEnv } from "./env";
import type { Database } from "./types";

/**
 * Request-scoped Supabase SSR client honoring authenticated user cookies and PostgreSQL RLS.
 */
export async function getSupabaseServerClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies directly; `src/proxy.ts` handles token refresh writes.
        }
      },
    },
  });
}

/**
 * Cookie-free public Supabase client (publishable key only, anon role).
 * Safe inside `generateStaticParams()` and public SSG queries on `public_published_cards`.
 */
export function getSupabasePublicClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createClient<Database>(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
