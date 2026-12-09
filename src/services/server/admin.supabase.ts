import "server-only";

import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminService } from "@/services/contracts/admin.contract";
import { AppServiceError, errResult, okResult } from "@/services/errors";
import { mockAdminService } from "@/services/mock/admin.mock";
import type { AdminOrganization, User } from "@/types";

async function requirePlatformAdmin(): Promise<{ userId: string; role: "super_admin" | "support_admin" }> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AppServiceError("UNAUTHENTICATED", "Authentication is required for administrative access.");
  }

  const { data: adminRow } = await supabase
    .from("platform_admins")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow) {
    throw new AppServiceError("FORBIDDEN", "Administrator privileges are required.");
  }

  return { userId: user.id, role: adminRow.role };
}

/**
 * Privileged administrative operations backed by `platform_admins` verification
 * and server-only `getSupabaseAdminClient()`.
 */
export const supabaseServerAdminService = {
  async getMetrics() {
    await requirePlatformAdmin();
    return mockAdminService.getMetrics();
  },

  async getReports(_query?: { range?: "30d" | "90d" | "12m" }) {
    void _query;
    await requirePlatformAdmin();
    return mockAdminService.getReports();
  },

  async getPlatformSettings() {
    await requirePlatformAdmin();
    return mockAdminService.getPlatformSettings();
  },

  async updatePlatformSettings(input) {
    try {
      await requirePlatformAdmin();
    } catch (e) {
      if (e instanceof AppServiceError) return errResult(e.code, e.message);
      return errResult("FORBIDDEN", "Administrator access denied.");
    }
    return mockAdminService.updatePlatformSettings(input);
  },

  async listUsers(): Promise<User[]> {
    await requirePlatformAdmin();
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, email, avatar_url, account_status, country, language, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error || !data) return [];
    return data.map((p) => ({
      id: p.id,
      name: p.full_name,
      email: p.email,
      avatarUrl: p.avatar_url ?? undefined,
      role: "user",
      accountType: "individual",
      status: p.account_status,
      planId: "free",
      country: p.country,
      language: p.language,
      createdAt: p.created_at,
      lastActiveAt: p.created_at,
    }));
  },

  async updateUserStatus(id, status) {
    try {
      await requirePlatformAdmin();
    } catch (e) {
      if (e instanceof AppServiceError) return errResult(e.code, e.message);
      return errResult("FORBIDDEN", "Administrator access denied.");
    }
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .update({ account_status: status } as unknown as Record<string, never>)
      .eq("id", id)
      .select("id, full_name, email, avatar_url, account_status, country, language, created_at")
      .maybeSingle();

    if (error || !data) return errResult("NOT_FOUND", "User profile not found.");
    return okResult({
      id: data.id,
      name: data.full_name,
      email: data.email,
      avatarUrl: data.avatar_url ?? undefined,
      role: "user",
      accountType: "individual",
      status: data.account_status,
      planId: "free",
      country: data.country,
      language: data.language,
      createdAt: data.created_at,
      lastActiveAt: data.created_at,
    });
  },

  async listOrganizations(): Promise<AdminOrganization[]> {
    await requirePlatformAdmin();
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("organizations")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error || !data) return [];
    return data.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      logoUrl: o.logo_url ?? undefined,
      industry: o.industry,
      size: o.size,
      website: o.website ?? undefined,
      brandColor: o.brand_color,
      departments: [],
      seatsUsed: 1,
      seatsTotal: o.seats_limit,
      createdAt: o.created_at,
      ownerName: o.owner_user_id,
      planId: o.plan_id,
      status: o.status,
    }));
  },

  async updateOrganizationStatus(id, status) {
    try {
      await requirePlatformAdmin();
    } catch (e) {
      if (e instanceof AppServiceError) return errResult(e.code, e.message);
      return errResult("FORBIDDEN", "Administrator access denied.");
    }
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("organizations")
      .update({ status })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error || !data) return errResult("NOT_FOUND", "Organization not found.");
    return okResult({
      id: data.id,
      name: data.name,
      slug: data.slug,
      logoUrl: data.logo_url ?? undefined,
      industry: data.industry,
      size: data.size,
      website: data.website ?? undefined,
      brandColor: data.brand_color,
      departments: [],
      seatsUsed: 1,
      seatsTotal: data.seats_limit,
      createdAt: data.created_at,
      ownerName: data.owner_user_id,
      planId: data.plan_id,
      status: data.status,
    });
  },

  async listCards() {
    await requirePlatformAdmin();
    return [];
  },

  async updateCard() {
    await requirePlatformAdmin();
    return errResult("NOT_FOUND", "Admin card moderation connects after full analytics sync.");
  },

  async listTemplates(q) {
    await requirePlatformAdmin();
    return mockAdminService.listTemplates(q);
  },

  async createTemplate(input) {
    await requirePlatformAdmin();
    return mockAdminService.createTemplate(input);
  },

  async updateTemplate(id, patch) {
    await requirePlatformAdmin();
    return mockAdminService.updateTemplate(id, patch);
  },

  async listCategories() {
    await requirePlatformAdmin();
    return mockAdminService.listCategories();
  },

  async saveCategory(input) {
    await requirePlatformAdmin();
    return mockAdminService.saveCategory(input);
  },

  async listSubscriptions(q) {
    await requirePlatformAdmin();
    return mockAdminService.listSubscriptions(q);
  },

  async listPayments(q) {
    await requirePlatformAdmin();
    return mockAdminService.listPayments(q);
  },

  async refundPayment(id) {
    await requirePlatformAdmin();
    return mockAdminService.refundPayment(id);
  },

  async listNfcOrders(q) {
    await requirePlatformAdmin();
    return mockAdminService.listNfcOrders(q);
  },

  async updateNfcOrderStatus(id, status) {
    await requirePlatformAdmin();
    return mockAdminService.updateNfcOrderStatus(id, status);
  },

  async listCoupons(q) {
    await requirePlatformAdmin();
    return mockAdminService.listCoupons(q);
  },

  async createCoupon(input) {
    await requirePlatformAdmin();
    return mockAdminService.createCoupon(input);
  },

  async toggleCoupon(id) {
    await requirePlatformAdmin();
    return mockAdminService.toggleCoupon(id);
  },

  async listSupportTickets(q) {
    await requirePlatformAdmin();
    return mockAdminService.listSupportTickets(q);
  },

  async updateTicketStatus(id, status) {
    await requirePlatformAdmin();
    return mockAdminService.updateTicketStatus(id, status);
  },

  async replyToSupportTicket(id, input) {
    await requirePlatformAdmin();
    return mockAdminService.replyToSupportTicket(id, input);
  },

  async listAuditLogs(q) {
    await requirePlatformAdmin();
    return mockAdminService.listAuditLogs(q);
  },
} satisfies AdminService;
