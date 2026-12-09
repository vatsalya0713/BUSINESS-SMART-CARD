import type { ServiceResult } from "@/services/errors";
import type {
  AdminCard,
  AdminMetric,
  AdminOrganization,
  AdminSubscription,
  AuditLogEntry,
  Coupon,
  NfcOrder,
  NfcOrderStatus,
  Payment,
  PlatformReportSummary,
  PlatformSettings,
  SupportTicket,
  SupportTicketReply,
  TemplateCategoryRecord,
  TemplateDefinition,
  User,
  UserStatus,
} from "@/types";

export interface AdminListQuery {
  search?: string;
  limit?: number;
  cursor?: string;
}

export interface AdminService {
  getMetrics(): Promise<AdminMetric[]>;
  getReports(query?: { range?: "30d" | "90d" | "12m" }): Promise<PlatformReportSummary>;
  getPlatformSettings(): Promise<PlatformSettings>;
  updatePlatformSettings(
    input: Omit<PlatformSettings, "updatedAt">,
  ): Promise<ServiceResult<PlatformSettings>>;
  listUsers(query?: AdminListQuery): Promise<User[]>;
  updateUserStatus(id: string, status: UserStatus): Promise<ServiceResult<User>>;
  listOrganizations(query?: AdminListQuery): Promise<AdminOrganization[]>;
  updateOrganizationStatus(
    id: string,
    status: AdminOrganization["status"],
  ): Promise<ServiceResult<AdminOrganization>>;
  listCards(query?: AdminListQuery): Promise<AdminCard[]>;
  updateCard(id: string, patch: Partial<AdminCard>): Promise<ServiceResult<AdminCard>>;
  listTemplates(query?: AdminListQuery): Promise<TemplateDefinition[]>;
  createTemplate(
    input: Omit<TemplateDefinition, "createdAt" | "popularity">,
  ): Promise<ServiceResult<TemplateDefinition>>;
  updateTemplate(id: string, patch: Partial<TemplateDefinition>): Promise<ServiceResult<TemplateDefinition>>;
  listCategories(): Promise<TemplateCategoryRecord[]>;
  saveCategory(
    input: Partial<TemplateCategoryRecord> & { name: string; slug: string },
  ): Promise<ServiceResult<TemplateCategoryRecord>>;
  listSubscriptions(query?: AdminListQuery): Promise<AdminSubscription[]>;
  listPayments(query?: AdminListQuery): Promise<Payment[]>;
  refundPayment(id: string): Promise<ServiceResult<Payment>>;
  listNfcOrders(query?: AdminListQuery): Promise<NfcOrder[]>;
  updateNfcOrderStatus(id: string, status: NfcOrderStatus): Promise<ServiceResult<NfcOrder>>;
  listCoupons(query?: AdminListQuery): Promise<Coupon[]>;
  createCoupon(input: Omit<Coupon, "id" | "redemptions">): Promise<ServiceResult<Coupon>>;
  toggleCoupon(id: string): Promise<ServiceResult<Coupon>>;
  listSupportTickets(query?: AdminListQuery): Promise<SupportTicket[]>;
  updateTicketStatus(id: string, status: SupportTicket["status"]): Promise<ServiceResult<SupportTicket>>;
  replyToSupportTicket(
    id: string,
    input: { message: string },
  ): Promise<ServiceResult<SupportTicketReply>>;
  listAuditLogs(query?: AdminListQuery): Promise<AuditLogEntry[]>;
}
