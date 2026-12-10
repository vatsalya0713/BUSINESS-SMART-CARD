import "server-only";

import { cookies } from "next/headers";

import { getPlan } from "@/config/plans";
import { parsePlanMetadata, resolveEffectivePlanId } from "@/lib/supabase/plan-metadata";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionService } from "@/services/contracts/session.contract";
import type {
  CurrentUserContext,
  Organization,
  OrganizationMembership,
  PlanId,
  TeamRole,
  User,
  UserRole,
} from "@/types";

export const ACTIVE_ORG_COOKIE_NAME = "bsc_active_org";

/**
 * Authoritative server-only session & tenant context resolver.
 * Identity is resolved exclusively from `supabase.auth.getUser()` and verified
 * against PostgreSQL RLS tables (`profiles`, `platform_admins`, `organization_memberships`).
 */
export const supabaseServerSessionService = {
  async getCurrentUser(): Promise<User | null> {
    const ctx = await this.getCurrentContext();
    return ctx?.user ?? null;
  },

  async getCurrentContext(): Promise<CurrentUserContext | null> {
    const supabase = await getSupabaseServerClient();
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return null;
    }

    const [profileRes, adminRes, membershipRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle(),
      supabase.from("platform_admins").select("role").eq("user_id", authUser.id).maybeSingle(),
      supabase
        .from("organization_memberships")
        .select(
          "id, organization_id, role, status, joined_at, organizations(id, name, slug, logo_url, industry, size, website, brand_color, plan_id, seats_limit, created_at)",
        )
        .eq("user_id", authUser.id)
        .eq("status", "active"),
    ]);

    const profile = profileRes.data;
    const rawAdminRole = adminRes.data?.role;
    const platformRole: UserRole =
      rawAdminRole === "super_admin"
        ? "super_admin"
        : rawAdminRole === "support_admin"
          ? "support_admin"
          : "user";

    const rawMemberships = membershipRes.data ?? [];
    const memberships: OrganizationMembership[] = [];
    const orgsById = new Map<string, Organization>();
    const orgPlanById = new Map<string, PlanId>();

    for (const row of rawMemberships) {
      const orgRaw = row.organizations as unknown as {
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        industry: string;
        size: string;
        website: string | null;
        brand_color: string;
        plan_id: "free" | "pro" | "business" | "enterprise";
        seats_limit: number;
        created_at: string;
      } | null;

      if (!orgRaw) continue;
      memberships.push({
        id: row.id,
        organizationId: row.organization_id,
        organizationName: orgRaw.name,
        organizationSlug: orgRaw.slug,
        role: row.role as TeamRole,
        status: row.status,
        joinedAt: row.joined_at,
      });
      orgsById.set(orgRaw.id, {
        id: orgRaw.id,
        name: orgRaw.name,
        slug: orgRaw.slug,
        logoUrl: orgRaw.logo_url ?? undefined,
        industry: orgRaw.industry,
        size: orgRaw.size,
        website: orgRaw.website ?? undefined,
        brandColor: orgRaw.brand_color,
        departments: [],
        seatsUsed: 1,
        seatsTotal: orgRaw.seats_limit,
        createdAt: orgRaw.created_at,
      });
      orgPlanById.set(orgRaw.id, orgRaw.plan_id);
    }

    // Never trust an untrusted active organization cookie unless it matches a verified membership.
    const cookieStore = await cookies();
    const requestedOrgId = cookieStore.get(ACTIVE_ORG_COOKIE_NAME)?.value;
    const activeMembership =
      memberships.find((m) => m.organizationId === requestedOrgId) ?? memberships[0] ?? null;
    const activeOrganization = activeMembership
      ? orgsById.get(activeMembership.organizationId) ?? null
      : null;

    const personalPlan = parsePlanMetadata(authUser.app_metadata);
    const activeOrgPlanId = activeMembership
      ? orgPlanById.get(activeMembership.organizationId) ?? null
      : null;
    const effectivePlanId = resolveEffectivePlanId(personalPlan.planId, activeOrgPlanId);

    const user: User = {
      id: authUser.id,
      name:
        profile?.full_name ||
        (typeof authUser.user_metadata?.full_name === "string"
          ? authUser.user_metadata.full_name
          : authUser.email?.split("@")[0] ?? "User"),
      email: profile?.email || authUser.email || "",
      avatarUrl: profile?.avatar_url ?? undefined,
      role: platformRole,
      accountType: activeOrganization ? "organization" : "individual",
      status: profile?.account_status ?? "active",
      planId: effectivePlanId,
      country: profile?.country ?? "IN",
      language: profile?.language ?? "en",
      createdAt: profile?.created_at ?? authUser.created_at,
      lastActiveAt: new Date().toISOString(),
    };

    const plan = getPlan(user.planId);

    return {
      user,
      memberships,
      activeOrganization,
      activeMembership,
      activeTeamRole: activeMembership?.role ?? null,
      platformRole,
      entitlements: structuredClone(plan.entitlements),
    };
  },
} satisfies SessionService;
