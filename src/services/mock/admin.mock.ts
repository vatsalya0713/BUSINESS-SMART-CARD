import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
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
import type {
  AdminCard,
  AdminOrganization,
  Coupon,
  NfcOrder,
  Payment,
  SupportTicket,
  TemplateCategoryRecord,
  TemplateDefinition,
  User,
} from "@/types";

import type { AdminService } from "../contracts";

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

export const mockAdminService: AdminService = {
  async getMetrics() {
    return clone(MOCK_ADMIN_METRICS);
  },
  async listUsers() {
    return clone(usersStore);
  },
  async updateUserStatus(id, status) {
    const idx = usersStore.findIndex((u) => u.id === id);
    if (idx === -1) return { ok: false, error: "User not found" };
    usersStore[idx] = { ...usersStore[idx], status };
    return { ok: true, data: clone(usersStore[idx]) };
  },
  async listOrganizations() {
    return clone(orgsStore);
  },
  async updateOrganizationStatus(id, status) {
    const idx = orgsStore.findIndex((o) => o.id === id);
    if (idx === -1) return { ok: false, error: "Organization not found" };
    orgsStore[idx] = { ...orgsStore[idx], status };
    return { ok: true, data: clone(orgsStore[idx]) };
  },
  async listCards() {
    return clone(cardsStore);
  },
  async updateCard(id, patch) {
    const idx = cardsStore.findIndex((c) => c.id === id);
    if (idx === -1) return { ok: false, error: "Card not found" };
    cardsStore[idx] = { ...cardsStore[idx], ...patch };
    return { ok: true, data: clone(cardsStore[idx]) };
  },
  async listTemplates() {
    return clone(templatesStore);
  },
  async createTemplate(input) {
    const tpl: TemplateDefinition = {
      ...input,
      popularity: 50,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    templatesStore = [tpl, ...templatesStore];
    return { ok: true, data: clone(tpl) };
  },
  async updateTemplate(id, patch) {
    const idx = templatesStore.findIndex((t) => t.id === id);
    if (idx === -1) return { ok: false, error: "Template not found" };
    templatesStore[idx] = { ...templatesStore[idx], ...patch };
    return { ok: true, data: clone(templatesStore[idx]) };
  },
  async listCategories() {
    return clone(categoriesStore);
  },
  async saveCategory(input) {
    const idx = input.id ? categoriesStore.findIndex((c) => c.id === input.id) : -1;
    if (idx >= 0) {
      categoriesStore[idx] = { ...categoriesStore[idx], ...input };
      return { ok: true, data: clone(categoriesStore[idx]) };
    }
    const cat: TemplateCategoryRecord = {
      id: `cat_${Date.now()}`,
      name: input.name,
      slug: input.slug,
      description: input.description ?? "",
      templateCount: input.templateCount ?? 0,
      active: input.active ?? true,
    };
    categoriesStore = [...categoriesStore, cat];
    return { ok: true, data: clone(cat) };
  },
  async listSubscriptions() {
    return clone(MOCK_ADMIN_SUBSCRIPTIONS);
  },
  async listPayments() {
    return clone(paymentsStore);
  },
  async refundPayment(id) {
    const idx = paymentsStore.findIndex((p) => p.id === id);
    if (idx === -1) return { ok: false, error: "Payment not found" };
    paymentsStore[idx] = { ...paymentsStore[idx], status: "refunded" };
    return { ok: true, data: clone(paymentsStore[idx]) };
  },
  async listNfcOrders() {
    return clone(nfcOrdersStore);
  },
  async updateNfcOrderStatus(id, status) {
    const idx = nfcOrdersStore.findIndex((o) => o.id === id);
    if (idx === -1) return { ok: false, error: "Order not found" };
    nfcOrdersStore[idx] = { ...nfcOrdersStore[idx], status };
    return { ok: true, data: clone(nfcOrdersStore[idx]) };
  },
  async listCoupons() {
    return clone(couponsStore);
  },
  async createCoupon(input) {
    const coupon: Coupon = { ...input, id: `cp_${Date.now()}`, redemptions: 0 };
    couponsStore = [coupon, ...couponsStore];
    return { ok: true, data: clone(coupon) };
  },
  async toggleCoupon(id) {
    const idx = couponsStore.findIndex((c) => c.id === id);
    if (idx === -1) return { ok: false, error: "Coupon not found" };
    couponsStore[idx] = { ...couponsStore[idx], active: !couponsStore[idx].active };
    return { ok: true, data: clone(couponsStore[idx]) };
  },
  async listSupportTickets() {
    return clone(ticketsStore);
  },
  async updateTicketStatus(id, status) {
    const idx = ticketsStore.findIndex((t) => t.id === id);
    if (idx === -1) return { ok: false, error: "Ticket not found" };
    ticketsStore[idx] = { ...ticketsStore[idx], status, updatedAt: new Date().toISOString() };
    return { ok: true, data: clone(ticketsStore[idx]) };
  },
  async listAuditLogs() {
    return clone(MOCK_AUDIT_LOGS);
  },
};
