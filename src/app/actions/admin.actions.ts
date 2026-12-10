"use server";

import type { AdminListQuery } from "@/services/contracts/admin.contract";
import { getServerServices } from "@/services/server";
import type {
  AdminCard,
  AdminOrganization,
  NfcOrderStatus,
  PlatformSettings,
  SupportTicket,
  TemplateCategoryRecord,
  TemplateDefinition,
  UserStatus,
} from "@/types";
import type { AdminService } from "@/services/contracts/admin.contract";

export async function getAdminMetricsAction() {
  return getServerServices().admin.getMetrics();
}

export async function getAdminReportsAction(query?: { range?: "30d" | "90d" | "12m" }) {
  return getServerServices().admin.getReports(query);
}

export async function getAdminPlatformSettingsAction() {
  return getServerServices().admin.getPlatformSettings();
}

export async function updateAdminPlatformSettingsAction(input: Omit<PlatformSettings, "updatedAt">) {
  return getServerServices().admin.updatePlatformSettings(input);
}

export async function listAdminUsersAction(query?: AdminListQuery) {
  return getServerServices().admin.listUsers(query);
}

export async function updateAdminUserStatusAction(id: string, status: UserStatus) {
  return getServerServices().admin.updateUserStatus(id, status);
}

export async function listAdminOrgsAction(query?: AdminListQuery) {
  return getServerServices().admin.listOrganizations(query);
}

export async function updateAdminOrgStatusAction(id: string, status: AdminOrganization["status"]) {
  return getServerServices().admin.updateOrganizationStatus(id, status);
}

export async function listAdminCardsAction(query?: AdminListQuery) {
  return getServerServices().admin.listCards(query);
}

export async function updateAdminCardAction(id: string, patch: Partial<AdminCard>) {
  return getServerServices().admin.updateCard(id, patch);
}

export async function listAdminTemplatesAction(query?: AdminListQuery) {
  return getServerServices().admin.listTemplates(query);
}

export async function createAdminTemplateAction(input: Parameters<AdminService["createTemplate"]>[0]) {
  return getServerServices().admin.createTemplate(input);
}

export async function updateAdminTemplateAction(id: string, patch: Partial<TemplateDefinition>) {
  return getServerServices().admin.updateTemplate(id, patch);
}

export async function listAdminCategoriesAction() {
  return getServerServices().admin.listCategories();
}

export async function saveAdminCategoryAction(
  input: Partial<TemplateCategoryRecord> & { name: string; slug: string },
) {
  return getServerServices().admin.saveCategory(input);
}

export async function listAdminSubscriptionsAction(query?: AdminListQuery) {
  return getServerServices().admin.listSubscriptions(query);
}

export async function listAdminPaymentsAction(query?: AdminListQuery) {
  return getServerServices().admin.listPayments(query);
}

export async function refundAdminPaymentAction(id: string) {
  return getServerServices().admin.refundPayment(id);
}

export async function listAdminNfcOrdersAction(query?: AdminListQuery) {
  return getServerServices().admin.listNfcOrders(query);
}

export async function updateAdminNfcOrderStatusAction(id: string, status: NfcOrderStatus) {
  return getServerServices().admin.updateNfcOrderStatus(id, status);
}

export async function listAdminCouponsAction(query?: AdminListQuery) {
  return getServerServices().admin.listCoupons(query);
}

export async function createAdminCouponAction(input: Parameters<AdminService["createCoupon"]>[0]) {
  return getServerServices().admin.createCoupon(input);
}

export async function toggleAdminCouponAction(id: string) {
  return getServerServices().admin.toggleCoupon(id);
}

export async function listAdminSupportTicketsAction(query?: AdminListQuery) {
  return getServerServices().admin.listSupportTickets(query);
}

export async function updateAdminTicketStatusAction(id: string, status: SupportTicket["status"]) {
  return getServerServices().admin.updateTicketStatus(id, status);
}

export async function replyToAdminSupportTicketAction(id: string, input: { message: string }) {
  return getServerServices().admin.replyToSupportTicket(id, input);
}

export async function listAdminAuditLogsAction(query?: AdminListQuery) {
  return getServerServices().admin.listAuditLogs(query);
}
