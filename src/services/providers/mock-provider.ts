import type {
  AccountService,
  AdminService,
  AnalyticsService,
  AuthService,
  BillingService,
  CardService,
  ContactService,
  CustomStudioService,
  DomainService,
  EnquiryService,
  IntegrationService,
  LeadService,
  MediaService,
  NotificationService,
  OrganizationService,
  QrService,
  SessionService,
  SupportService,
  TeamService,
  TemplateService,
} from "../contracts";
import { mockAccountService } from "../mock/account.mock";
import { mockAdminService } from "../mock/admin.mock";
import { mockAnalyticsService } from "../mock/analytics.mock";
import { mockAuthService } from "../mock/auth.mock";
import { mockBillingService } from "../mock/billing.mock";
import { mockCardService } from "../mock/card.mock";
import { mockDomainService } from "../mock/domain.mock";
import { mockIntegrationService } from "../mock/integration.mock";
import { mockContactService, mockEnquiryService, mockLeadService } from "../mock/leads.mock";
import { mockCustomStudioService } from "../mock/custom-studio.mock";
import { mockMediaService } from "../mock/media.mock";
import { mockNotificationService } from "../mock/notification.mock";
import { mockOrganizationService } from "../mock/organization.mock";
import { mockQrService } from "../mock/qr.mock";
import { mockSessionService } from "../mock/session.mock";
import { mockSupportService } from "../mock/support.mock";
import { mockTeamService } from "../mock/team.mock";
import { mockTemplateService } from "../mock/template.mock";

export type ServiceProvider = "mock" | "supabase";

export interface ServiceRegistry {
  readonly cards: CardService;
  readonly templates: TemplateService;
  readonly customStudio: CustomStudioService;
  readonly enquiries: EnquiryService;
  readonly session: SessionService;
  readonly auth: AuthService;
  readonly organizations: OrganizationService;
  readonly team: TeamService;
  readonly leads: LeadService;
  readonly contacts: ContactService;
  readonly analytics: AnalyticsService;
  readonly billing: BillingService;
  readonly qr: QrService;
  readonly admin: AdminService;
  readonly account: AccountService;
  readonly notifications: NotificationService;
  readonly domains: DomainService;
  readonly integrations: IntegrationService;
  readonly media: MediaService;
  readonly support: SupportService;
}

export const mockServicesBundle: ServiceRegistry = {
  cards: mockCardService,
  templates: mockTemplateService,
  customStudio: mockCustomStudioService,
  enquiries: mockEnquiryService,
  session: mockSessionService,
  auth: mockAuthService,
  organizations: mockOrganizationService,
  team: mockTeamService,
  leads: mockLeadService,
  contacts: mockContactService,
  analytics: mockAnalyticsService,
  billing: mockBillingService,
  qr: mockQrService,
  admin: mockAdminService,
  account: mockAccountService,
  notifications: mockNotificationService,
  domains: mockDomainService,
  integrations: mockIntegrationService,
  media: mockMediaService,
  support: mockSupportService,
};
