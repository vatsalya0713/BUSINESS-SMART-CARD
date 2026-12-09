import "server-only";

import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { mockServicesBundle, type ServiceRegistry } from "@/services/providers/mock-provider";

import { supabaseServerAccountService } from "./account.supabase";
import { supabaseServerAdminService } from "./admin.supabase";
import { supabaseServerAuthService } from "./auth.supabase";
import { supabaseServerCardService } from "./card.supabase";
import { supabaseServerOrganizationService } from "./organization.supabase";
import { supabaseServerSessionService } from "./session.supabase";
import { supabaseServerTeamService } from "./team.supabase";

const supabaseServerBundle: ServiceRegistry = {
  ...mockServicesBundle,
  cards: supabaseServerCardService,
  session: supabaseServerSessionService,
  auth: supabaseServerAuthService,
  organizations: supabaseServerOrganizationService,
  team: supabaseServerTeamService,
  admin: supabaseServerAdminService,
  account: supabaseServerAccountService,
};

/**
 * Authoritative server-only service accessor for Server Components, Server Actions,
 * and Route Handlers. Never import this module into Client Components.
 */
export function getServerServices(): ServiceRegistry {
  if (!isSupabaseProviderEnabled()) {
    return mockServicesBundle;
  }
  return supabaseServerBundle;
}
