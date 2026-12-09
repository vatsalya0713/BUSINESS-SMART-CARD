/**
 * Service contracts.
 *
 * UI code depends ONLY on these interfaces (via `@/services`). Phase 1 binds
 * them to in-memory mock implementations; Phase 2 swaps in Supabase-backed
 * implementations without changing any component.
 *
 * Every method is async so the swap to network-backed calls is transparent.
 */
import type {
  AccountType,
  ActivityItem,
  AdminCard,
  AdminMetric,
  AdminOrganization,
  AdminSubscription,
  AnalyticsReport,
  AuditLogEntry,
  BillingInterval,
  BusinessCard,
  BusinessCategory,
  CardStatus,
  Coupon,
  DateRange,
  EnquiryInput,
  Invoice,
  Lead,
  LeadSource,
  LeadStatus,
  NfcOrder,
  NfcOrderStatus,
  Organization,
  Payment,
  PlanId,
  SavedContact,
  Subscription,
  SupportTicket,
  TeamInvitation,
  TeamMember,
  TeamRole,
  TemplateCategory,
  TemplateCategoryRecord,
  TemplateDefinition,
  TemplateTier,
  UsageItem,
  User,
  UserStatus,
} from "@/types";
import type { QrRecord } from "@/mocks/qr";

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface CardListQuery {
  ownerId: string;
  search?: string;
  status?: CardStatus | "all";
}

export interface CardService {
  list(query: CardListQuery): Promise<BusinessCard[]>;
  getById(id: string): Promise<BusinessCard | null>;
  /** Public lookup — only returns published, non-private cards. */
  getPublishedBySlug(slug: string): Promise<BusinessCard | null>;
  listPublishedSlugs(): Promise<string[]>;
  create(input: Omit<BusinessCard, "id" | "createdAt" | "updatedAt" | "stats">): Promise<ServiceResult<BusinessCard>>;
  update(id: string, patch: Partial<BusinessCard>): Promise<ServiceResult<BusinessCard>>;
  duplicate(id: string): Promise<ServiceResult<BusinessCard>>;
  setStatus(id: string, status: CardStatus): Promise<ServiceResult<BusinessCard>>;
  remove(id: string): Promise<ServiceResult<null>>;
  isSlugAvailable(slug: string): Promise<boolean>;
}

export interface TemplateQuery {
  search?: string;
  category?: TemplateCategory | "all";
  tier?: TemplateTier | "all";
  sort?: "popular" | "newest" | "name";
}

export interface TemplateService {
  list(query?: TemplateQuery): Promise<TemplateDefinition[]>;
  getBySlug(slug: string): Promise<TemplateDefinition | null>;
  getById(id: string): Promise<TemplateDefinition | null>;
}

export interface EnquiryService {
  /** Phase 1: validates and simulates submission. Nothing is persisted. */
  submit(input: EnquiryInput): Promise<ServiceResult<Pick<Lead, "id" | "createdAt">>>;
}

export interface SessionService {
  /** Phase 1 returns the demo user. Phase 2: Supabase Auth session. */
  getCurrentUser(): Promise<User>;
}

export interface LeadQuery {
  search?: string;
  status?: LeadStatus | "all";
  source?: LeadSource | "all";
  cardId?: string | "all";
}

export interface LeadService {
  list(query?: LeadQuery): Promise<Lead[]>;
  updateStatus(id: string, status: LeadStatus): Promise<ServiceResult<Lead>>;
  addNote(id: string, body: string, author?: string): Promise<ServiceResult<Lead>>;
  remove(id: string): Promise<ServiceResult<null>>;
}

export interface ContactQuery {
  search?: string;
  source?: SavedContact["source"] | "all";
  tag?: string | "all";
}

export interface ContactService {
  list(query?: ContactQuery): Promise<SavedContact[]>;
  create(input: Omit<SavedContact, "id" | "savedAt">): Promise<ServiceResult<SavedContact>>;
  remove(id: string): Promise<ServiceResult<null>>;
}

export interface AnalyticsService {
  getReport(range: DateRange): Promise<AnalyticsReport>;
  getRecentActivity(): Promise<ActivityItem[]>;
}

export interface TeamService {
  getOrganization(): Promise<Organization>;
  updateOrganization(patch: Partial<Organization>): Promise<ServiceResult<Organization>>;
  listMembers(): Promise<TeamMember[]>;
  addMember(input: { name: string; email: string; role: TeamRole; department: string; designation: string }): Promise<ServiceResult<TeamMember>>;
  updateMemberRole(id: string, role: TeamRole): Promise<ServiceResult<TeamMember>>;
  removeMember(id: string): Promise<ServiceResult<null>>;
  listInvitations(): Promise<TeamInvitation[]>;
  sendInvitation(input: { email: string; role: TeamRole; department: string }): Promise<ServiceResult<TeamInvitation>>;
  revokeInvitation(id: string): Promise<ServiceResult<TeamInvitation>>;
  resendInvitation(id: string): Promise<ServiceResult<TeamInvitation>>;
}

export interface BillingService {
  getSubscription(): Promise<Subscription>;
  getUsage(): Promise<UsageItem[]>;
  listInvoices(): Promise<Invoice[]>;
  changePlan(planId: PlanId, interval: BillingInterval): Promise<ServiceResult<Subscription>>;
  cancelSubscription(): Promise<ServiceResult<Subscription>>;
}

export interface QrService {
  listHistory(): Promise<QrRecord[]>;
  saveRecord(input: Omit<QrRecord, "id" | "scans" | "createdAt">): Promise<ServiceResult<QrRecord>>;
}

export interface OnboardingInput {
  accountType: AccountType;
  fullName: string;
  photoUrl?: string;
  country: string;
  language: string;
  category: BusinessCategory;
  goal: "branding" | "promotion" | "employees" | "leads";
}

export interface AuthService {
  /** Phase 1 mock interaction handlers only — no real authentication occurs. */
  login(input: { email: string; password: string; remember?: boolean }): Promise<ServiceResult<{ redirectTo: string }>>;
  signup(input: { name: string; email: string; password: string }): Promise<ServiceResult<{ redirectTo: string }>>;
  requestPasswordReset(email: string): Promise<ServiceResult<null>>;
  resetPassword(password: string): Promise<ServiceResult<null>>;
  verifyEmail(code: string): Promise<ServiceResult<null>>;
  completeOnboarding(input: OnboardingInput): Promise<ServiceResult<OnboardingInput>>;
}

export interface AdminService {
  getMetrics(): Promise<AdminMetric[]>;
  listUsers(): Promise<User[]>;
  updateUserStatus(id: string, status: UserStatus): Promise<ServiceResult<User>>;
  listOrganizations(): Promise<AdminOrganization[]>;
  updateOrganizationStatus(id: string, status: AdminOrganization["status"]): Promise<ServiceResult<AdminOrganization>>;
  listCards(): Promise<AdminCard[]>;
  updateCard(id: string, patch: Partial<AdminCard>): Promise<ServiceResult<AdminCard>>;
  listTemplates(): Promise<TemplateDefinition[]>;
  createTemplate(input: Omit<TemplateDefinition, "createdAt" | "popularity">): Promise<ServiceResult<TemplateDefinition>>;
  updateTemplate(id: string, patch: Partial<TemplateDefinition>): Promise<ServiceResult<TemplateDefinition>>;
  listCategories(): Promise<TemplateCategoryRecord[]>;
  saveCategory(input: Partial<TemplateCategoryRecord> & { name: string; slug: string }): Promise<ServiceResult<TemplateCategoryRecord>>;
  listSubscriptions(): Promise<AdminSubscription[]>;
  listPayments(): Promise<Payment[]>;
  refundPayment(id: string): Promise<ServiceResult<Payment>>;
  listNfcOrders(): Promise<NfcOrder[]>;
  updateNfcOrderStatus(id: string, status: NfcOrderStatus): Promise<ServiceResult<NfcOrder>>;
  listCoupons(): Promise<Coupon[]>;
  createCoupon(input: Omit<Coupon, "id" | "redemptions">): Promise<ServiceResult<Coupon>>;
  toggleCoupon(id: string): Promise<ServiceResult<Coupon>>;
  listSupportTickets(): Promise<SupportTicket[]>;
  updateTicketStatus(id: string, status: SupportTicket["status"]): Promise<ServiceResult<SupportTicket>>;
  listAuditLogs(): Promise<AuditLogEntry[]>;
}
