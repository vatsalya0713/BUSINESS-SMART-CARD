import type { AccountType } from "./card";

/* ------------------------------------------------------------------ Users */
export type PlatformAdminRole = "super_admin" | "support_admin";
export type UserRole = "user" | PlatformAdminRole;
export type UserStatus = "active" | "invited" | "suspended" | "deactivated";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  accountType: AccountType;
  status: UserStatus;
  planId: PlanId;
  country: string;
  language: string;
  organizationId?: string;
  createdAt: string;
  lastActiveAt: string;
}

/* ------------------------------------------------------------------ Leads */
export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal_sent"
  | "converted"
  | "lost";
export type LeadPriority = "low" | "medium" | "high" | "urgent";
export type PreferredContactMethod = "phone" | "whatsapp" | "email";
export type LeadSource =
  | "public_website"
  | "enquiry_form"
  | "qr_code"
  | "qr_scan"
  | "nfc_tap"
  | "manual"
  | "referral"
  | "whatsapp"
  | "direct"
  | "other";

export type LeadActivityType =
  | "lead_created"
  | "status_changed"
  | "priority_changed"
  | "assigned"
  | "note_added"
  | "followup_scheduled"
  | "followup_completed"
  | "converted_to_contact"
  | "marked_lost";

export interface LeadActivity {
  id: string;
  leadId: string;
  activityType: LeadActivityType;
  description: string;
  metadata?: Record<string, unknown>;
  performedBy?: string;
  performedByName?: string;
  createdAt: string;
}

export type LeadFollowupStatus = "pending" | "completed" | "cancelled";

export interface LeadFollowup {
  id: string;
  leadId: string;
  assignedMemberId?: string;
  assignedMemberName?: string;
  scheduledAt: string;
  status: LeadFollowupStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface LeadNote {
  id: string;
  body: string;
  createdAt: string;
  author: string;
}

export interface Lead {
  id: string;
  cardId: string;
  cardName?: string;
  cardSlug?: string;
  ownershipType?: "individual" | "organization";
  organizationId?: string;
  contactId?: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  preferredContactMethod?: PreferredContactMethod;
  consentGiven?: boolean;
  status: LeadStatus;
  priority: LeadPriority;
  source: LeadSource;
  assignedMemberId?: string;
  assignedMemberName?: string;
  nextFollowUpAt?: string;
  convertedAt?: string;
  lostReason?: string;
  notes: LeadNote[];
  activities?: LeadActivity[];
  followups?: LeadFollowup[];
  createdAt: string;
  updatedAt?: string;
}

export interface EnquiryInput {
  cardSlug: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  preferredContactMethod?: PreferredContactMethod;
  consent?: boolean;
  source?: LeadSource;
  websiteHoneypot?: string;
}

/* --------------------------------------------------------------- Contacts */
export interface SavedContact {
  id: string;
  name: string;
  designation?: string;
  company?: string;
  email?: string;
  phone?: string;
  tags: string[];
  source: "manual" | "exchanged" | "scanned" | "imported" | "lead";
  city?: string;
  notes?: string;
  cardId?: string;
  ownershipType?: "individual" | "organization";
  organizationId?: string;
  savedAt: string;
  updatedAt?: string;
}

/* -------------------------------------------------------------- Analytics */
export type DateRangePreset = "7d" | "30d" | "90d" | "12m" | "custom";

export interface DateRange {
  from: string; // ISO date
  to: string; // ISO date
  preset: DateRangePreset;
}

export interface MetricSummary {
  key:
    | "views"
    | "uniqueVisitors"
    | "qrScans"
    | "whatsappClicks"
    | "callClicks"
    | "emailClicks"
    | "contactDownloads"
    | "leadSubmissions";
  label: string;
  value: number;
  /** Percentage change vs previous period, e.g. 12.4 or -3.1 */
  change: number;
}

export interface TimeSeriesPoint {
  date: string; // ISO date or month label
  value: number;
  secondary?: number;
}

export interface BreakdownItem {
  label: string;
  value: number;
}

export interface AnalyticsReport {
  /** Always `true` in Phase 1. Real analytics arrive in a later phase. */
  isDemoData: boolean;
  range: DateRange;
  metrics: MetricSummary[];
  daily: TimeSeriesPoint[];
  monthly: TimeSeriesPoint[];
  trafficSources: BreakdownItem[];
  devices: BreakdownItem[];
  topCards: { cardId: string; name: string; views: number; leads: number; ctr: number }[];
}

export interface ActivityItem {
  id: string;
  type: "lead" | "view" | "scan" | "publish" | "save" | "team";
  title: string;
  description: string;
  createdAt: string;
}

/* ------------------------------------------------------------------- Team */
export type TeamRole = "owner" | "admin" | "manager" | "editor" | "viewer" | "employee";
export type MemberCardStatus = "active" | "pending" | "not_created" | "disabled";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  industry: string;
  size: string;
  website?: string;
  brandColor: string;
  departments: string[];
  seatsUsed: number;
  seatsTotal: number;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: TeamRole;
  department: string;
  designation: string;
  cardStatus: MemberCardStatus;
  cardId?: string;
  joinedAt: string;
  lastActiveAt?: string;
}

export interface TeamInvitation {
  id: string;
  email: string;
  role: TeamRole;
  department: string;
  invitedBy: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  sentAt: string;
  expiresAt: string;
}

/* ---------------------------------------------------------------- Billing */
export type PlanId = "free" | "pro" | "business" | "enterprise";
export type BillingInterval = "monthly" | "yearly";
export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED";

/** Prices in minor units are avoided in Phase 1 for clarity; amounts are major units. */
export type PriceTable = Partial<Record<CurrencyCode, { monthly: number; yearly: number }>>;

export interface PlanEntitlements {
  cards: number | "unlimited";
  templates: "free" | "all";
  leadsPerMonth: number | "unlimited";
  analyticsRetentionDays: number;
  teamSeats: number | "unlimited";
  customDomain: boolean;
  removeBranding: boolean;
  advancedEditor: boolean;
  integrations: boolean;
  prioritySupport: boolean;
}

export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  prices: PriceTable | null; // null => contact sales
  highlighted?: boolean;
  badge?: string;
  cta: string;
  features: string[];
  entitlements: PlanEntitlements;
}

export interface Subscription {
  planId: PlanId;
  interval: BillingInterval;
  status: "active" | "trialing" | "past_due" | "canceled";
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  currency: CurrencyCode;
}

export interface UsageItem {
  key: string;
  label: string;
  used: number;
  limit: number | "unlimited";
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  amount: number;
  currency: CurrencyCode;
  status: "paid" | "open" | "failed" | "refunded";
  description: string;
}

/* ------------------------------------------------------------------ Admin */
export interface AdminMetric {
  key: string;
  label: string;
  value: number;
  change: number;
  format?: "number" | "currency";
}

export interface AdminOrganization extends Organization {
  ownerName: string;
  planId: PlanId;
  status: "active" | "trial" | "suspended";
}

export interface AdminCard {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  templateId: string;
  status: import("./card").CardStatus;
  views: number;
  createdAt: string;
  flagged: boolean;
}

export interface TemplateCategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  templateCount: number;
  active: boolean;
}

export interface AdminSubscription {
  id: string;
  customer: string;
  planId: PlanId;
  interval: BillingInterval;
  amount: number;
  currency: CurrencyCode;
  status: Subscription["status"];
  renewsAt: string;
}

export interface Payment {
  id: string;
  customer: string;
  amount: number;
  currency: CurrencyCode;
  method: "card" | "upi" | "netbanking" | "wallet";
  status: "succeeded" | "pending" | "failed" | "refunded";
  description: string;
  createdAt: string;
}

export type NfcOrderStatus = "pending" | "processing" | "printed" | "shipped" | "delivered" | "cancelled";

export interface NfcOrder {
  id: string;
  customer: string;
  cardType: "PVC Matte" | "PVC Glossy" | "Metal Black" | "Metal Gold" | "Bamboo";
  quantity: number;
  amount: number;
  currency: CurrencyCode;
  status: NfcOrderStatus;
  city: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: "percent" | "fixed";
  value: number;
  redemptions: number;
  maxRedemptions?: number;
  expiresAt?: string;
  active: boolean;
}

export interface SupportTicket {
  id: string;
  subject: string;
  customer: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "pending" | "resolved" | "closed";
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  ip: string;
  severity: "info" | "warning" | "critical";
  createdAt: string;
}

/* ------------------------------------------- Multi-org, Context & Offboarding */

export interface OrganizationMembership {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: TeamRole;
  departmentId?: string;
  status: "active" | "invited" | "suspended";
  joinedAt: string;
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  memberCount?: number;
}

export interface OrganizationInvitation extends TeamInvitation {
  organizationId: string;
}

export type CardDisposition = "unpublish" | "archive" | "reassign";

export interface MemberOffboardingInput {
  cardDisposition: CardDisposition;
  reassignToMemberId?: string;
  createPersonalCopyForDepartingUser?: boolean;
  reason?: string;
}

export interface MemberOffboardingResult {
  removedMemberId: string;
  affectedCardIds: string[];
  disposition: CardDisposition;
  createdPersonalCopies: number;
}

export interface CurrentUserContext {
  user: User;
  memberships: OrganizationMembership[];
  activeOrganization: Organization | null;
  activeMembership: OrganizationMembership | null;
  activeTeamRole: TeamRole | null;
  platformRole: UserRole;
  entitlements: PlanEntitlements;
}

/* ------------------------------------------- QR, Domains, Integrations, Media */

export interface QrRecord {
  id: string;
  label: string;
  cardId: string;
  cardName: string;
  slug: string;
  /** Canonical public URL resolved from card slug. Never a preview URL. */
  targetUrl: string;
  ownerId?: string;
  organizationId?: string;
  fgColor: string;
  bgColor: string;
  hasLogo: boolean;
  logoAssetId?: string;
  scans: number;
  createdAt: string;
}

export type DomainStatus = "pending" | "verified" | "failed";

export interface DomainRecord {
  id: string;
  domain: string;
  ownerId: string;
  organizationId?: string;
  cardId?: string;
  cardName?: string;
  status: DomainStatus;
  dnsTxtRecord: string;
  verifiedAt?: string;
  createdAt: string;
}

export type IntegrationCategory = "crm" | "messaging" | "analytics" | "calendar";

export interface IntegrationRecord {
  id: string;
  key: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  enabled: boolean;
  configured: boolean;
  /** Masked summary only — secrets are never returned to client components. */
  endpointSummary?: string;
  updatedAt?: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  category: "lead" | "system" | "team" | "billing" | "admin";
  href?: string;
  read: boolean;
  createdAt: string;
}

export type AllowedUploadMime = "image/png" | "image/jpeg" | "image/webp";

export type MediaPurpose = "avatar" | "logo" | "cover" | "gallery" | "portfolio" | "qr_logo";

export interface MediaAsset {
  id: string;
  ownerId: string;
  organizationId?: string;
  purpose: MediaPurpose;
  fileName: string;
  mimeType: AllowedUploadMime;
  sizeBytes: number;
  previewUrl: string;
  status: "pending" | "confirmed";
  isTemporaryDemoAsset: boolean;
  createdAt: string;
}

/* -------------------------------------------------- Analytics Events & Support */

export type AnalyticsEventType =
  | "card_view"
  | "qr_scan"
  | "nfc_tap"
  | "whatsapp_click"
  | "call_click"
  | "email_click"
  | "vcard_save"
  | "lead_submit"
  | "share";

export interface AnalyticsEventInput {
  cardId: string;
  organizationId?: string;
  eventType: AnalyticsEventType;
  source?: "direct" | "qr" | "nfc" | "whatsapp" | "social" | "search";
  metadata?: Record<string, string>;
  occurredAt?: string;
}

export interface SupportTicketReply {
  id: string;
  ticketId: string;
  authorName: string;
  message: string;
  createdAt: string;
}

/* ------------------------------------------- Account, Billing & Admin Additions */

export interface AccountPreferences {
  theme: "light" | "dark" | "system";
  defaultCurrency: CurrencyCode;
  language: string;
  timezone: string;
  emailNotifications: boolean;
  leadAlerts: boolean;
  weeklyDigest: boolean;
}

export interface AccountPrivacySettings {
  showPoweredByBadge: boolean;
  allowSearchIndexingByDefault: boolean;
  shareAnalyticsWithOrgAdmins: boolean;
}

export interface BillingAmount {
  /** Monetary amount in minor units (e.g. paise for INR, cents for USD). */
  amountMinor: number;
  currency: CurrencyCode;
}

export interface CheckoutSessionResult {
  mode: "mock";
  sessionId: string;
  url: string;
  planId: PlanId;
  interval: BillingInterval;
  amount: BillingAmount;
  notice: string;
}

export interface PortalSessionResult {
  mode: "mock";
  url: string;
  notice: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  aiAssistantEnabled: boolean;
  nfcCatalogEnabled: boolean;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface PlatformReportSummary {
  mrrTrend: TimeSeriesPoint[];
  signupsByCategory: BreakdownItem[];
  totalUsers: number;
  totalCards: number;
  conversionRate: number;
  generatedAt: string;
}
