import { getPlan } from "@/config/plans";
import type {
  AnalyticsService,
  BillingService,
  DomainService,
  IntegrationService,
  QrService,
  SupportService,
} from "@/services/contracts";
import { errResult } from "@/services/errors";
import type {
  AnalyticsReport,
  DateRange,
  PlanEntitlements,
  Subscription,
} from "@/types";

function notImplemented<T = never>(feature: string) {
  return Promise.resolve(
    errResult<T>(
      "NOT_IMPLEMENTED",
      `${feature} is not enabled yet in Supabase mode.`,
    ),
  );
}

function defaultDateRange(range?: DateRange): DateRange {
  if (range) return range;
  const now = new Date();
  const from = new Date(now.getTime() - 30 * 86400_000).toISOString().slice(0, 10);
  return { from, to: now.toISOString().slice(0, 10), preset: "30d" };
}

/**
 * Explicit fail-closed / honest implementations for modules outside Phase 2D Supabase persistence.
 * Zero mock data or fabricated mutation success is ever returned in Supabase mode.
 */
export const supabaseDeferredAnalyticsService: AnalyticsService = {
  async getReport(query): Promise<AnalyticsReport> {
    const range = "range" in query ? query.range : query;
    return {
      isDemoData: false,
      range: defaultDateRange(range),
      metrics: [],
      daily: [],
      monthly: [],
      trafficSources: [],
      devices: [],
      topCards: [],
    };
  },
  getRecentActivity: async () => [],
  trackEvent: () => notImplemented("Live analytics event ingestion"),
};

export const supabaseDeferredBillingService: BillingService = {
  async getSubscription(): Promise<Subscription> {
    return {
      planId: "free",
      interval: "monthly",
      status: "active",
      currentPeriodEnd: new Date(Date.now() + 30 * 86400_000).toISOString(),
      cancelAtPeriodEnd: false,
      currency: "INR",
    };
  },
  async getEntitlements(): Promise<PlanEntitlements> {
    return structuredClone(getPlan("free").entitlements);
  },
  getUsage: async () => [],
  listInvoices: async () => [],
  changePlan: () => notImplemented("Live subscription billing"),
  cancelSubscription: () => notImplemented("Live subscription cancellation"),
  createCheckoutSession: () => notImplemented("Payment gateway checkout"),
  createPortalSession: () => notImplemented("Customer billing portal"),
  listNfcOrders: async () => [],
  createNfcOrder: () => notImplemented("NFC card order checkout"),
};

export const supabaseDeferredQrService: QrService = {
  list: async () => [],
  getById: async () => null,
  create: () => notImplemented("QR preset persistence"),
  update: () => notImplemented("QR preset persistence"),
  remove: () => notImplemented("QR preset deletion"),
  listHistory: async () => [],
  saveRecord: () => notImplemented("QR preset persistence"),
};

export const supabaseDeferredDomainService: DomainService = {
  list: async () => [],
  add: () => notImplemented("Custom domains"),
  verifyDns: () => notImplemented("Custom domain DNS verification"),
  remove: () => notImplemented("Custom domains"),
  linkCard: () => notImplemented("Custom domain linking"),
};

export const supabaseDeferredIntegrationService: IntegrationService = {
  list: async () => [],
  toggle: () => notImplemented("Integrations"),
  configure: () => notImplemented("Integrations"),
};

export const supabaseDeferredSupportService: SupportService = {
  submitPublicContact: () => notImplemented("Support contact submission"),
  createTicket: () => notImplemented("Support tickets"),
  listTickets: async () => [],
  replyToTicket: () => notImplemented("Support ticket replies"),
};
