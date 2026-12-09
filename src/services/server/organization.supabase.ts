import "server-only";

import { cookies } from "next/headers";

import { slugify } from "@/lib/format";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createOrganizationSchema, updateOrganizationSchema } from "@/lib/validations";
import type { OrganizationService } from "@/services/contracts/organization.contract";
import { errResult, okResult } from "@/services/errors";
import type { Organization, OrganizationMembership } from "@/types";

import { ACTIVE_ORG_COOKIE_NAME, supabaseServerSessionService } from "./session.supabase";

export const supabaseServerOrganizationService = {
  async listForCurrentUser(): Promise<OrganizationMembership[]> {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    return ctx?.memberships ?? [];
  },

  async getById(id: string): Promise<Organization | null> {
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("organizations")
      .select("id, name, slug, logo_url, industry, size, website, brand_color, seats_limit, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;

    const { data: depts } = await supabase
      .from("departments")
      .select("name")
      .eq("organization_id", data.id);

    const { count } = await supabase
      .from("organization_memberships")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", data.id)
      .eq("status", "active");

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      logoUrl: data.logo_url ?? undefined,
      industry: data.industry,
      size: data.size,
      website: data.website ?? undefined,
      brandColor: data.brand_color,
      departments: (depts ?? []).map((d) => d.name),
      seatsUsed: count ?? 1,
      seatsTotal: data.seats_limit,
      createdAt: data.created_at,
    };
  },

  async create(input) {
    const parsed = createOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid organization data.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in to create an organization.");

    const slug = parsed.data.slug ?? (slugify(parsed.data.name) || `org-${Date.now()}`);
    const { data: orgId, error } = await supabase.rpc("create_organization_with_owner", {
      org_name: parsed.data.name,
      org_slug: slug,
      org_brand_color: parsed.data.brandColor,
      org_logo_url: parsed.data.logoUrl ?? null,
    });

    if (error || !orgId) {
      const code = error?.code === "23505" ? "SLUG_ALREADY_EXISTS" : "VALIDATION_ERROR";
      return errResult(code, "Unable to create organization with that name/slug.");
    }

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE_NAME, orgId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });

    const org = await this.getById(orgId);
    if (!org) return errResult("INTERNAL_ERROR", "Organization created but failed to reload.");
    return okResult(org);
  },

  async update(id, patch) {
    const parsed = updateOrganizationSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid update payload.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Authentication required.");

    const { error } = await supabase
      .from("organizations")
      .update({
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.brandColor !== undefined ? { brand_color: parsed.data.brandColor } : {}),
        ...(parsed.data.logoUrl !== undefined ? { logo_url: parsed.data.logoUrl ?? null } : {}),
      })
      .eq("id", id);

    if (error) {
      return errResult("FORBIDDEN", "Only organization owners or admins can update organization settings.");
    }

    const updated = await this.getById(id);
    if (!updated) return errResult("NOT_FOUND", "Organization not found.");
    return okResult(updated);
  },

  async switchActiveOrganization(id: string) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to switch organizations.");

    const hasMembership = ctx.memberships.some(
      (m) => m.organizationId === id && m.status === "active",
    );
    if (!hasMembership) {
      return errResult("FORBIDDEN", "You do not belong to the requested organization.");
    }

    const org = await this.getById(id);
    if (!org) return errResult("NOT_FOUND", "Organization not found.");

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE_NAME, id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return okResult(org);
  },
} satisfies OrganizationService;
