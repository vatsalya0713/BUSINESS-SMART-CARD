import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv } from "./env";
import { getSupabaseServerSecretEnv } from "./server-env";
import type { Database } from "./types";

/**
 * Privileged server-only Supabase admin client bypassing RLS.
 * MUST ONLY be invoked inside explicitly authorized server operations after
 * verifying `platform_admins` or transactional server rules.
 */
export function getSupabaseAdminClient() {
  const { url } = getSupabasePublicEnv();
  const { secretKey } = getSupabaseServerSecretEnv();

  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
