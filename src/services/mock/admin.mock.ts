import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { slugify } from "@/lib/format";
import {
  adminCreateCouponSchema,
  adminUpdatePlatformSettingsSchema,
  replySupportTicketSchema,
} from "@/lib/validations";
import {
  MOCK_ADMIN_CARDS,
  MOCK_ADMIN_METRICS,
  MOCK_ADMIN_ORGANIZATIONS,
  MOCK_ADMIN_SUBSCRIPTIONS,
  MOCK_ADMIN_USERS,
  MOCK_AUDIT_LOGS,
  MOCK_COUPONS,
  MOCK_NFC_ORDERS,
  MOCK_PAYMENTS,
  MOCK_SUPPORT_TICKETS,
  MOCK_TEMPLATE_CATEGORIES,
} from "@/mocks/admin";
import { errResult, okResult } from "@/services/errors";
import type {
  AdminCard,
  AdminOrganization,
  Coupon,
  NfcOrder,
  Payment,
  PlatformReportSummary,
  PlatformSettings,
  SupportTicket,
  SupportTicketReply,
  TemplateCategoryRecord,
  TemplateDefinition,
  User,
} from "@/types";

import type { AdminListQuery, AdminService } from "../contracts/admin.contract";
import { getMockDemoUser } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

const usersStore: User[] = clone(MOCK_ADMIN_USERS);
const orgsStore: AdminOrganization[] = clone(MOCK_ADMIN_ORGANIZATIONS);
const cardsStore: AdminCard[] = clone(MOCK_ADMIN_CARDS);
let templatesStore: TemplateDefinition[] = clone(TEMPLATE_REGISTRY);
let categoriesStore: TemplateCategoryRecord[] = clone(MOCK_TEMPLATE_CATEGORIES);
const paymentsStore: Payment[] = clone(MOCK_PAYMENTS);
const nfcOrdersStore: NfcOrder[] = clone(MOCK_NFC_ORDERS);
let couponsStore: Coupon[] = clone(MOCK_COUPONS);
const ticketsStore: SupportTicket[] = clone(MOCK_SUPPORT_TICKETS);
const ticketRepliesStore: SupportTicketReply[] = [];

let platformSettingsStore: PlatformSettings = {
  platformName: "Business Smart Card",
  supportEmail: "support@businesssmartcard.in",
  aiAssistantEnabled: false,
  nfcCatalogEnabled: true,
  maintenanceMode: false,
  updatedAt: "2026-12-09T10:00:00+05:30",
};

function paginateAdmin<T>(items: T[], query?: AdminListQuery): T[] {
  if (!query?.limit) return items;
  const offset = query.cursor ? Math.max(0, Number.parseInt(query.cursor, 10) || 0) : 0;
  return items.slice(offset, offset + query.limit);
}

export const mockAdminService = {
  async getMetrics() {
    return clone(MOCK_ADMIN_METRICS);
  },

  async getReports(): Promise<PlatformReportSummary> {
    return clone({
      mrrTrend: [
        { date: "Jul", value: 820000 },
        { date: "Aug", value: 940000 },
        { date: "Sep", value: 1080000 },
        { date: "Oct", value: 1210000 },
        { date: "Nov", value: 1340000 },
        { date: "Dec", value: 1486000 },
      ],
      signupsByCategory: [
        { label: "Consulting", value: 3420 },
        { label: "Real Estate", value: 2890 },
        { label: "Healthcare", value: 2410 },
        { label: "Freelancers", value: 2180 },
        { label: "Corporate", value: 1940 },
      ],
      totalUsers: 12840,
      totalCards: 18420,
      conversionRate: 14.8,
      generatedAt: new Date().toISOString(),
    });
  },

  async getPlatformSettings() {
    return clone(platformSettingsStore);
  },

  async updatePlatformSettings(input) {
    const parsed = adminUpdatePlatformSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid platform settings.");
    }
    platformSettingsStore = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(platformSettingsStore));
  },

  async listUsers(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = usersStore.filter(
      (u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async updateUserStatus(id, status) {
    const idx = usersStore.findIndex((u) => u.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "User not found.");
    usersStore[idx] = { ...usersStore[idx], status };
    return okResult(clone(usersStore[idx]));
  },

  async listOrganizations(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = orgsStore.filter(
      (o) => !q || o.name.toLowerCase().includes(q) || o.slug.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async updateOrganizationStatus(id, status) {
    const idx = orgsStore.findIndex((o) => o.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Organization not found.");
    orgsStore[idx] = { ...orgsStore[idx], status };
    return okResult(clone(orgsStore[idx]));
  },

  async listCards(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = cardsStore.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async updateCard(id, patch) {
    const idx = cardsStore.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");
    cardsStore[idx] = { ...cardsStore[idx], ...patch };
    return okResult(clone(cardsStore[idx]));
  },

  async listTemplates(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = templatesStore.filter(
      (t) => !q || t.name.toLowerCase().includes(q) || t.category.includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async createTemplate(input) {
    const tpl: TemplateDefinition = {
      ...input,
      baseRendererKey: input.baseRendererKey ?? "aurora",
      popularity: 75,
      createdAt: new Date().toISOString(),
    };
    templatesStore = [tpl, ...templatesStore];
    return okResult(clone(tpl));
  },

  async updateTemplate(id, patch) {
    const idx = templatesStore.findIndex((t) => t.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Template not found.");
    templatesStore[idx] = { ...templatesStore[idx], ...patch };
    return okResult(clone(templatesStore[idx]));
  },

  async listCategories() {
    return clone(categoriesStore);
  },

  async saveCategory(input) {
    if (input.id) {
      const idx = categoriesStore.findIndex((c) => c.id === input.id);
      if (idx === -1) return errResult("NOT_FOUND", "Category not found.");
      categoriesStore[idx] = { ...categoriesStore[idx], ...input };
      return okResult(clone(categoriesStore[idx]));
    }
    const created: TemplateCategoryRecord = {
      id: `cat_${Date.now()}`,
      name: input.name,
      slug: input.slug || slugify(input.name),
      description: input.description ?? "Custom template category.",
      templateCount: 0,
      active: input.active ?? true,
    };
    categoriesStore = [created, ...categoriesStore];
    return okResult(clone(created));
  },

  async listSubscriptions(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = MOCK_ADMIN_SUBSCRIPTIONS.filter(
      (s) => !q || s.customer.toLowerCase().includes(q) || s.planId.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async listPayments(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = paymentsStore.filter(
      (p) => !q || p.customer.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async refundPayment(id) {
    const idx = paymentsStore.findIndex((p) => p.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Payment not found.");
    paymentsStore[idx] = { ...paymentsStore[idx], status: "refunded" };
    return okResult(clone(paymentsStore[idx]));
  },

  async listNfcOrders(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = nfcOrdersStore.filter(
      (o) => !q || o.customer.toLowerCase().includes(q) || o.city.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async updateNfcOrderStatus(id, status) {
    const idx = nfcOrdersStore.findIndex((o) => o.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Order not found.");
    nfcOrdersStore[idx] = { ...nfcOrdersStore[idx], status };
    return okResult(clone(nfcOrdersStore[idx]));
  },

  async listCoupons(query?: AdminListQuery) {
    return clone(paginateAdmin(couponsStore, query));
  },

  async createCoupon(input) {
    const parsed = adminCreateCouponSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid coupon.");
    }
    const coupon: Coupon = {
      ...parsed.data,
      active: input.active ?? true,
      id: `cp_${Date.now()}`,
      redemptions: 0,
    };
    couponsStore = [coupon, ...couponsStore];
    return okResult(clone(coupon));
  },

  async toggleCoupon(id) {
    const idx = couponsStore.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Coupon not found.");
    couponsStore[idx] = { ...couponsStore[idx], active: !couponsStore[idx].active };
    return okResult(clone(couponsStore[idx]));
  },

  async listSupportTickets(query?: AdminListQuery) {
    const q = query?.search?.trim().toLowerCase();
    const filtered = ticketsStore.filter(
      (t) => !q || t.subject.toLowerCase().includes(q) || t.customer.toLowerCase().includes(q),
    );
    return clone(paginateAdmin(filtered, query));
  },

  async updateTicketStatus(id, status) {
    const idx = ticketsStore.findIndex((t) => t.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Ticket not found.");
    ticketsStore[idx] = { ...ticketsStore[idx], status, updatedAt: new Date().toISOString() };
    return okResult(clone(ticketsStore[idx]));
  },

  async replyToSupportTicket(id, input) {
    const parsed = replySupportTicketSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Reply cannot be empty.");
    }
    const ticket = ticketsStore.find((t) => t.id === id);
    if (!ticket) return errResult("NOT_FOUND", "Ticket not found.");
    const reply: SupportTicketReply = {
      id: `trep_${Date.now()}`,
      ticketId: id,
      authorName: getMockDemoUser().name,
      message: parsed.data.message,
      createdAt: new Date().toISOString(),
    };
    ticketRepliesStore.push(reply);
    ticket.status = "pending";
    ticket.updatedAt = reply.createdAt;
    return okResult(clone(reply));
  },

  async listAuditLogs(query?: AdminListQuery) {
    return clone(paginateAdmin(MOCK_AUDIT_LOGS, query));
  },
} satisfies AdminService;
