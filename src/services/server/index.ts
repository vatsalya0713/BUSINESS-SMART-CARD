import "server-only";

import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { mockServicesBundle, type ServiceRegistry } from "@/services/providers/mock-provider";
import {
  supabaseDeferredAnalyticsService,
  supabaseDeferredDomainService,
  supabaseDeferredIntegrationService,
  supabaseDeferredQrService,
  supabaseDeferredSupportService,
} from "@/services/providers/supabase-deferred-services";
import { staticTemplateService } from "@/services/providers/template-registry-service";

import { supabaseServerAccountService } from "./account.supabase";
import { supabaseServerAdminService } from "./admin.supabase";
import { supabaseServerAuthService } from "./auth.supabase";
import { supabaseServerBillingService } from "./billing.supabase";
import { supabaseServerCardService } from "./card.supabase";
import { supabaseServerContactService } from "./contact.supabase";
import { supabaseServerCustomStudioService } from "./custom-studio.supabase";
import { supabaseServerEnquiryService, supabaseServerLeadService } from "./lead.supabase";
import { supabaseServerMediaService } from "./media.supabase";
import { supabaseServerNotificationService } from "./notification.supabase";
import { supabaseServerOrganizationService } from "./organization.supabase";
import { supabaseServerSessionService } from "./session.supabase";
import { supabaseServerTeamService } from "./team.supabase";

/**
 * Authoritative server-only Supabase service registry with zero mock fallbacks.
 * Deferred post-Phase 2D modules fail closed with `NOT_IMPLEMENTED` / empty records.
 */
const supabaseServerBundle: ServiceRegistry = {
  templates: staticTemplateService,
  customStudio: supabaseServerCustomStudioService,
  enquiries: supabaseServerEnquiryService,
  leads: supabaseServerLeadService,
  contacts: supabaseServerContactService,
  analytics: supabaseDeferredAnalyticsService,
  billing: supabaseServerBillingService,
  qr: supabaseDeferredQrService,
  notifications: supabaseServerNotificationService,
  domains: supabaseDeferredDomainService,
  integrations: supabaseDeferredIntegrationService,
  media: supabaseServerMediaService,
  support: supabaseDeferredSupportService,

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
