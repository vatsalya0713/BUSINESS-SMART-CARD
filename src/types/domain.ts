import type { AccountType } from "./card";

/* ------------------------------------------------------------------ Users */
export type UserRole = "user" | "super_admin";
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
export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";
export type LeadSource = "enquiry_form" | "qr_scan" | "whatsapp" | "nfc_tap" | "direct";

export interface LeadNote {
  id: string;
  body: string;
  createdAt: string;
  author: string;
}

export interface Lead {
  id: string;
  cardId: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  message: string;
  status: LeadStatus;
  source: LeadSource;
  notes: LeadNote[];
  createdAt: string;
}

export interface EnquiryInput {
  cardSlug: string;
  name: string;
  email?: string;
  phone?: string;
  message: string;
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
  source: "exchanged" | "scanned" | "imported" | "lead";
  city?: string;
  savedAt: string;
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
export type TeamRole = "owner" | "admin" | "manager" | "employee";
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
