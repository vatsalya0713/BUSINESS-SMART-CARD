import "server-only";

import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  departmentInputSchema,
  inviteMemberSchema,
  offboardMemberSchema,
  updateMemberSchema,
} from "@/lib/validations";
import type { TeamService } from "@/services/contracts/team.contract";
import { errResult, okResult } from "@/services/errors";
import type {
  Department,
  MemberCardStatus,
  MemberOffboardingResult,
  Organization,
  TeamInvitation,
  TeamMember,
  TeamRole,
} from "@/types";

import { supabaseServerOrganizationService } from "./organization.supabase";
import { supabaseServerSessionService } from "./session.supabase";

async function getActiveOrgOrNull(): Promise<Organization | null> {
  const ctx = await supabaseServerSessionService.getCurrentContext();
  return ctx?.activeOrganization ?? null;
}

export const supabaseServerTeamService = {
  async list(organizationId: string, query = {}): Promise<TeamMember[]> {
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("organization_memberships")
      .select("id, user_id, role, status, joined_at")
      .eq("organization_id", organizationId);

    if (error || !data) return [];

    const roleFilter = (query as { role?: TeamRole | "all" }).role;
    const searchQ = (query as { search?: string }).search?.trim().toLowerCase();

    return data
      .filter((row) => !roleFilter || roleFilter === "all" || row.role === roleFilter)
      .map((row): TeamMember => {
        const cardStatus: MemberCardStatus =
          row.status === "active"
            ? "active"
            : row.status === "suspended"
              ? "disabled"
              : "pending";
        return {
          id: row.id,
          name: `Member ${row.user_id.slice(0, 6)}`,
          email: "",
          role: row.role as TeamRole,
          department: "General",
          designation: "Team Member",
          cardStatus,
          joinedAt: row.joined_at,
        };
      })
      .filter((m) => !searchQ || m.name.toLowerCase().includes(searchQ) || m.role.includes(searchQ));
  },

  async invite(organizationId, input) {
    const parsed = inviteMemberSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid invitation input.");
    }
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const membership = ctx.memberships.find((m) => m.organizationId === organizationId);
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return errResult("FORBIDDEN", "Only organization owners or admins can invite members.");
    }

    const now = new Date();
    const inv: TeamInvitation = {
      id: `inv_${Date.now()}`,
      email: parsed.data.email,
      role: parsed.data.role,
      department: parsed.data.department,
      invitedBy: ctx.user.name,
      status: "pending",
      sentAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 7 * 86400_000).toISOString(),
    };
    return okResult(inv);
  },

  async acceptInvitation() {
    return errResult("VALIDATION_ERROR", "Invitation acceptance requires an invitation email token.");
  },

  async updateMember(organizationId, memberId, patch) {
    const parsed = updateMemberSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid member update.");
    }
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const callerMembership = ctx.memberships.find((m) => m.organizationId === organizationId);
    if (!callerMembership || !["owner", "admin"].includes(callerMembership.role)) {
      return errResult("FORBIDDEN", "Only organization owners or admins can update members.");
    }

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("organization_memberships")
      .update({
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      })
      .eq("id", memberId)
      .eq("organization_id", organizationId)
      .select("id, user_id, role, status, joined_at")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", error?.message ?? "Unable to update member role.");
    }

    return okResult({
      id: data.id,
      name: `Member ${data.user_id.slice(0, 6)}`,
      email: "",
      role: data.role as TeamRole,
      department: parsed.data.department ?? "General",
      designation: "Team Member",
      cardStatus: "active",
      joinedAt: data.joined_at,
    });
  },

  async removeMember(organizationId, memberId) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const callerMembership = ctx.memberships.find((m) => m.organizationId === organizationId);
    if (!callerMembership || !["owner", "admin"].includes(callerMembership.role)) {
      return errResult("FORBIDDEN", "Only owners or admins can remove members.");
    }

    const supabase = await getSupabaseServerClient();
    const { error } = await supabase
      .from("organization_memberships")
      .delete()
      .eq("id", memberId)
      .eq("organization_id", organizationId);

    if (error) {
      return errResult("FORBIDDEN", "Cannot remove owner or unauthorized membership.");
    }
    return okResult(null);
  },

  async offboardMember(organizationId, memberId, input) {
    const parsed = offboardMemberSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid offboarding options.");
    }
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const callerMembership = ctx.memberships.find((m) => m.organizationId === organizationId);
    if (!callerMembership || !["owner", "admin"].includes(callerMembership.role)) {
      return errResult("FORBIDDEN", "Only owners or admins can offboard team members.");
    }

    const supabase = await getSupabaseServerClient();
    const { data: affectedCards } = await supabase
      .from("business_cards")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("assigned_member_id", memberId);

    const affectedIds = (affectedCards ?? []).map((c) => c.id);

    if (affectedIds.length > 0) {
      if (parsed.data.cardDisposition === "reassign" && parsed.data.reassignToMemberId) {
        await supabase
          .from("business_cards")
          .update({ assigned_member_id: parsed.data.reassignToMemberId })
          .in("id", affectedIds);
      } else {
        await supabase
          .from("business_cards")
          .update({
            status: parsed.data.cardDisposition === "archive" ? "archived" : "unpublished",
            assigned_member_id: null,
          })
          .in("id", affectedIds);
      }
    }

    const removeRes = await this.removeMember(organizationId, memberId);
    if (!removeRes.ok) {
      return errResult(removeRes.errorCode ?? "FORBIDDEN", removeRes.error ?? "Unable to remove membership.");
    }

    const result: MemberOffboardingResult = {
      removedMemberId: memberId,
      affectedCardIds: affectedIds,
      disposition: parsed.data.cardDisposition,
      createdPersonalCopies: 0,
    };
    return okResult(result);
  },

  async listDepartments(organizationId: string): Promise<Department[]> {
    const supabase = await getSupabaseServerClient();
    const { data } = await supabase
      .from("departments")
      .select("id, organization_id, name")
      .eq("organization_id", organizationId);
    return (data ?? []).map((d) => ({
      id: d.id,
      organizationId: d.organization_id,
      name: d.name,
    }));
  },

  async createDepartment(organizationId, name) {
    const parsed = departmentInputSchema.safeParse({ name });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid department name.");
    }
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("departments")
      .insert({ organization_id: organizationId, name: parsed.data.name })
      .select("id, organization_id, name")
      .single();

    if (error || !data) {
      return errResult("FORBIDDEN", "Only managers, admins, or owners can create departments.");
    }
    return okResult({ id: data.id, organizationId: data.organization_id, name: data.name });
  },

  async updateDepartment(organizationId, departmentId, name) {
    const parsed = departmentInputSchema.safeParse({ name });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid department name.");
    }
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("departments")
      .update({ name: parsed.data.name })
      .eq("id", departmentId)
      .eq("organization_id", organizationId)
      .select("id, organization_id, name")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", "Unable to rename department.");
    }
    return okResult({ id: data.id, organizationId: data.organization_id, name: data.name });
  },

  async deleteDepartment(organizationId, departmentId) {
    const supabase = await getSupabaseServerClient();
    const { error } = await supabase
      .from("departments")
      .delete()
      .eq("id", departmentId)
      .eq("organization_id", organizationId);
    if (error) return errResult("FORBIDDEN", "Unable to delete department.");
    return okResult(null);
  },

  async bulkImportMembers(organizationId, rows) {
    const imported: TeamInvitation[] = [];
    for (const r of rows) {
      const res = await this.invite(organizationId, r);
      if (res.ok && res.data) imported.push(res.data);
    }
    return okResult({ imported: imported.length, invitations: imported });
  },

  async getOrganization() {
    const org = await getActiveOrgOrNull();
    if (!org) {
      return {
        id: "none",
        name: "Personal Workspace",
        slug: "personal",
        industry: "Individual",
        size: "1",
        brandColor: "#2563EB",
        departments: [],
        seatsUsed: 1,
        seatsTotal: 1,
        createdAt: new Date().toISOString(),
      };
    }
    return org;
  },

  async updateOrganization(patch) {
    const org = await getActiveOrgOrNull();
    if (!org) return errResult("NOT_FOUND", "No active organization selected.");
    return supabaseServerOrganizationService.update(org.id, patch);
  },

  async listMembers() {
    const org = await getActiveOrgOrNull();
    if (!org) return [];
    return this.list(org.id);
  },

  async addMember(input) {
    const org = await getActiveOrgOrNull();
    if (!org) return errResult("FORBIDDEN", "Create an organization workspace first.");
    const inv = await this.invite(org.id, {
      email: input.email,
      name: input.name,
      role: input.role,
      department: input.department,
    });
    if (!inv.ok) return errResult(inv.errorCode ?? "FORBIDDEN", inv.error ?? "Invite failed.");
    return okResult({
      id: inv.data!.id,
      name: input.name,
      email: input.email,
      role: input.role,
      department: input.department,
      designation: input.designation,
      cardStatus: "pending",
      joinedAt: inv.data!.sentAt,
    });
  },

  async updateMemberRole(id, role) {
    const org = await getActiveOrgOrNull();
    if (!org) return errResult("FORBIDDEN", "No active organization selected.");
    return this.updateMember(org.id, id, { role });
  },

  async listInvitations() {
    return [];
  },

  async sendInvitation(input) {
    const org = await getActiveOrgOrNull();
    if (!org) return errResult("FORBIDDEN", "Create an organization workspace first.");
    return this.invite(org.id, input);
  },

  async revokeInvitation() {
    return errResult("NOT_FOUND", "Invitation persistence awaits Phase 3 email workflows.");
  },

  async resendInvitation() {
    return errResult("NOT_FOUND", "Invitation resending awaits Phase 3 email workflows.");
  },
} satisfies TeamService;
