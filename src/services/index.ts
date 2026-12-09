/**
 * Service locator.
 *
 * Phase 1 binds every service to its mock implementation. Phase 2 replaces the
 * bindings below with Supabase-backed implementations of the same contracts.
 */
import { mockAdminService } from "./mock/admin.mock";
import { mockAnalyticsService } from "./mock/analytics.mock";
import { mockAuthService } from "./mock/auth.mock";
import { mockBillingService } from "./mock/billing.mock";
import { mockCardService } from "./mock/card.mock";
import { mockContactService, mockLeadService } from "./mock/leads.mock";
import { mockEnquiryService, mockSessionService, mockTemplateService } from "./mock/misc.mock";
import { mockQrService } from "./mock/qr.mock";
import { mockTeamService } from "./mock/team.mock";

export const services = {
  cards: mockCardService,
  templates: mockTemplateService,
  enquiries: mockEnquiryService,
  session: mockSessionService,
  leads: mockLeadService,
  contacts: mockContactService,
  analytics: mockAnalyticsService,
  team: mockTeamService,
  billing: mockBillingService,
  qr: mockQrService,
  auth: mockAuthService,
  admin: mockAdminService,
} as const;

export const IS_MOCK_DATA = true;

export type * from "./contracts";
