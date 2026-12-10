import "server-only";

import { TEMPLATE_CATEGORIES, TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { hasAdminPermission, type AdminPermission } from "@/lib/platform-roles";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { parsePlanMetadata } from "@/lib/supabase/plan-metadata";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminService } from "@/services/contracts/admin.contract";
import { AppServiceError, errResult, okResult } from "@/services/errors";
import type {
  AdminCard,
  AdminMetric,
  AdminOrganization,
  PlanId,
  PlatformAdminRole,
  PlatformReportSummary,
  PlatformSettings,
  User,
} from "@/types";

async function requirePlatformAdmin(
  permission: AdminPermission = "admin:panel",
): Promise<{ userId: string; role: PlatformAdminRole }> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AppServiceError(
      "UNAUTHENTICATED",
      "Authentication is required for administrative access.",
    );
  }

  const { data: adminRow } = await supabase
    .from("platform_admins")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow) {
    throw new AppServiceError("FORBIDDEN", "Administrator privileges are required.");
  }

  const role: PlatformAdminRole = adminRow.role;
  if (!hasAdminPermission(role, permission)) {
    throw new AppServiceError(
      "FORBIDDEN",
      "Your administrator role does not permit this operation.",
    );
  }

  return { userId: user.id, role };
}

function handleAdminAuthError<T = never>(error: unknown) {
  if (error instanceof AppServiceError) {
    return errResult<T>(error.code, error.message);
  }
  return errResult<T>("FORBIDDEN", "Administrator access denied.");
}

/**
 * Privileged administrative operations backed by verified `platform_admins` role +
 * fine-grained `AdminPermission` enforcement and server-only `getSupabaseAdminClient()`.
 */
export const supabaseServerAdminService: AdminService = {
  async getMetrics(): Promise<AdminMetric[]> {
    await requirePlatformAdmin("admin:metrics:read");
    const admin = getSupabaseAdminClient();
    const [{ count: totalUsers }, { count: totalOrgs }, { count: totalCards }, { count: publishedCards }] =
      await Promise.all([
        admin.from("profiles").select("id", { count: "exact", head: true }),
        admin.from("organizations").select("id", { count: "exact", head: true }),
        admin.from("business_cards").select("id", { count: "exact", head: true }),
        admin
          .from("business_cards")
          .select("id", { count: "exact", head: true })
          .eq("status", "published"),
      ]);

    return [
      { key: "total_users", label: "Registered Users", value: totalUsers ?? 0, change: 0, format: "number" },
      { key: "organizations", label: "Organizations", value: totalOrgs ?? 0, change: 0, format: "number" },
      { key: "total_cards", label: "Total Cards", value: totalCards ?? 0, change: 0, format: "number" },
      { key: "published_cards", label: "Published Cards", value: publishedCards ?? 0, change: 0, format: "number" },
    ];
  },

  async getReports(query?: { range?: "30d" | "90d" | "12m" }): Promise<PlatformReportSummary> {
    void query;
    await requirePlatformAdmin("admin:reports:read");
    const admin = getSupabaseAdminClient();
    const [{ count: totalUsers }, { count: totalCards }] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("business_cards").select("id", { count: "exact", head: true }),
    ]);

    const usersCount = totalUsers ?? 0;
    const cardsCount = totalCards ?? 0;

    return {
      mrrTrend: [],
      signupsByCategory: [],
      totalUsers: usersCount,
      totalCards: cardsCount,
      conversionRate: usersCount > 0 ? Number(((cardsCount / usersCount) * 100).toFixed(1)) : 0,
      generatedAt: new Date().toISOString(),
    };
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    await requirePlatformAdmin("admin:settings:read");
    return {
      platformName: "Business Smart Card",
      supportEmail: "support@businesssmartcard.in",
      aiAssistantEnabled: false,
      nfcCatalogEnabled: false,
      maintenanceMode: false,
      updatedAt: new Date().toISOString(),
    };
  },

  async updatePlatformSettings() {
    try {
      await requirePlatformAdmin("admin:settings:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Platform settings persistence is not yet connected in Supabase mode.",
    );
  },

  async listUsers(query): Promise<User[]> {
    await requirePlatformAdmin("admin:users:read");
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, email, avatar_url, account_status, country, language, created_at")
      .order("created_at", { ascending: false })
      .limit(query?.limit ?? 100);

    if (error || !data) return [];

    const planByUserId = new Map<string, PlanId>();
    if (typeof admin.auth?.admin?.listUsers === "function") {
      try {
        const { data: authUsersData } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: Math.min(Math.max(query?.limit ?? 100, 1), 1000),
        });
        for (const authUser of authUsersData?.users ?? []) {
          planByUserId.set(authUser.id, parsePlanMetadata(authUser.app_metadata).planId);
        }
      } catch {
        // Ignore auth metadata lookup failure and fall back cleanly to "free".
      }
    }

    const search = query?.search?.trim().toLowerCase();
    return data
      .map((p): User => ({
        id: p.id,
        name: p.full_name,
        email: p.email,
        avatarUrl: p.avatar_url ?? undefined,
        role: "user",
        accountType: "individual",
        status: p.account_status,
        planId: planByUserId.get(p.id) ?? "free",
        country: p.country,
        language: p.language,
        createdAt: p.created_at,
        lastActiveAt: p.created_at,
      }))
      .filter(
        (u) =>
          !search ||
          u.name.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search),
      );
  },

  async updateUserStatus(id, status) {
    try {
      await requirePlatformAdmin("admin:users:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .update({ account_status: status } as unknown as Record<string, never>)
      .eq("id", id)
      .select("id, full_name, email, avatar_url, account_status, country, language, created_at")
      .maybeSingle();

    if (error || !data) return errResult("NOT_FOUND", "User profile not found.");

    let planId: PlanId = "free";
    if (typeof admin.auth?.admin?.getUserById === "function") {
      try {
        const { data: authRes } = await admin.auth.admin.getUserById(id);
        planId = parsePlanMetadata(authRes?.user?.app_metadata).planId;
      } catch {
        planId = "free";
      }
    }

    return okResult({
      id: data.id,
      name: data.full_name,
      email: data.email,
      avatarUrl: data.avatar_url ?? undefined,
      role: "user",
      accountType: "individual",
      status: data.account_status,
      planId,
      country: data.country,
      language: data.language,
      createdAt: data.created_at,
      lastActiveAt: data.created_at,
    });
  },

  async listOrganizations(query): Promise<AdminOrganization[]> {
    await requirePlatformAdmin("admin:organizations:read");
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("organizations")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(query?.limit ?? 100);

    if (error || !data) return [];
    const search = query?.search?.trim().toLowerCase();
    return data
      .map((o): AdminOrganization => ({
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
      }))
      .filter(
        (org) =>
          !search ||
          org.name.toLowerCase().includes(search) ||
          org.slug.toLowerCase().includes(search),
      );
  },

  async updateOrganizationStatus(id, status) {
    try {
      await requirePlatformAdmin("admin:organizations:write");
    } catch (e) {
      return handleAdminAuthError(e);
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

  async listCards(query): Promise<AdminCard[]> {
    await requirePlatformAdmin("admin:cards:read");
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("business_cards")
      .select("id, slug, name, template_id, status, visibility, owner_user_id, organization_id, created_at")
      .order("created_at", { ascending: false })
      .limit(query?.limit ?? 100);

    if (error || !data) return [];
    const search = query?.search?.trim().toLowerCase();
    return data
      .map((c): AdminCard => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        ownerName: c.owner_user_id ?? c.organization_id ?? "organization",
        templateId: c.template_id,
        status: c.status,
        views: 0,
        flagged: false,
        createdAt: c.created_at,
      }))
      .filter(
        (card) =>
          !search ||
          card.name.toLowerCase().includes(search) ||
          card.slug.toLowerCase().includes(search),
      );
  },

  async updateCard() {
    try {
      await requirePlatformAdmin("admin:cards:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Admin card moderation flags are not yet enabled in Supabase mode.",
    );
  },

  async listTemplates(q) {
    await requirePlatformAdmin("admin:templates:manage");
    const search = q?.search?.trim().toLowerCase();
    return TEMPLATE_REGISTRY.filter(
      (t) =>
        !search ||
        t.name.toLowerCase().includes(search) ||
        t.category.toLowerCase().includes(search),
    );
  },

  async createTemplate() {
    try {
      await requirePlatformAdmin("admin:templates:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Database-backed template creation awaits Phase 3 template persistence.",
    );
  },

  async updateTemplate() {
    try {
      await requirePlatformAdmin("admin:templates:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Database-backed template editing awaits Phase 3 template persistence.",
    );
  },

  async listCategories() {
    await requirePlatformAdmin("admin:categories:manage");
    return TEMPLATE_CATEGORIES.map((c) => ({
      id: `cat_${c.value}`,
      slug: c.value,
      name: c.label,
      description: `${c.label} business card templates`,
      templateCount: TEMPLATE_REGISTRY.filter((t) => t.category === c.value).length,
      active: true,
    }));
  },

  async saveCategory() {
    try {
      await requirePlatformAdmin("admin:categories:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Database-backed category editing awaits Phase 3 template persistence.",
    );
  },

  async listSubscriptions() {
    await requirePlatformAdmin("admin:billing:read");
    return [];
  },

  async listPayments() {
    await requirePlatformAdmin("admin:billing:read");
    return [];
  },

  async refundPayment() {
    try {
      await requirePlatformAdmin("admin:billing:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Payment gateway refunds are not connected in Phase 2B.",
    );
  },

  async listNfcOrders() {
    await requirePlatformAdmin("admin:nfc:manage");
    return [];
  },

  async updateNfcOrderStatus() {
    try {
      await requirePlatformAdmin("admin:nfc:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "NFC fulfillment management is not connected in Phase 2B.",
    );
  },

  async listCoupons() {
    await requirePlatformAdmin("admin:coupons:manage");
    return [];
  },

  async createCoupon() {
    try {
      await requirePlatformAdmin("admin:coupons:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Coupon management awaits Phase 3 billing persistence.",
    );
  },

  async toggleCoupon() {
    try {
      await requirePlatformAdmin("admin:coupons:manage");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Coupon toggling awaits Phase 3 billing persistence.",
    );
  },

  async listSupportTickets() {
    await requirePlatformAdmin("admin:support:read");
    return [];
  },

  async updateTicketStatus() {
    try {
      await requirePlatformAdmin("admin:support:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Support ticket persistence awaits Phase 3 ticketing workflows.",
    );
  },

  async replyToSupportTicket() {
    try {
      await requirePlatformAdmin("admin:support:write");
    } catch (e) {
      return handleAdminAuthError(e);
    }
    return errResult(
      "NOT_IMPLEMENTED",
      "Support ticket replies await Phase 3 ticketing workflows.",
    );
  },

  async listAuditLogs(q) {
    void q;
    await requirePlatformAdmin("admin:audit:read");
    return [];
  },
};
