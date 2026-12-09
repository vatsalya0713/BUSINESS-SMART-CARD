import {
  bulkImportMembersSchema,
  departmentInputSchema,
  inviteMemberSchema,
  offboardMemberSchema,
  updateMemberSchema,
} from "@/lib/validations";
import { MOCK_INVITATIONS, MOCK_TEAM_MEMBERS } from "@/mocks/team";
import { errResult, okResult } from "@/services/errors";
import type {
  Department,
  MemberOffboardingResult,
  TeamInvitation,
  TeamMember,
} from "@/types";

import type { TeamService } from "../contracts/team.contract";
import { applyMemberCardDisposition } from "./card.mock";
import {
  getMockActiveOrganizationId,
  getMockDemoUser,
  mockMembershipRecordsStore,
  mockOrgRecordsStore,
} from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

let memberStore: (TeamMember & { organizationId: string })[] = clone(MOCK_TEAM_MEMBERS).map((m) => ({
  ...m,
  organizationId: "org_acmecorp",
}));

let invitationStore: (TeamInvitation & { organizationId: string; token: string })[] = clone(
  MOCK_INVITATIONS,
).map((inv, idx) => ({
  ...inv,
  organizationId: "org_acmecorp",
  token: `tok_${inv.id}_${idx + 1}`,
}));

let departmentStore: Department[] = (mockOrgRecordsStore[0]?.departments ?? []).map((name, idx) => ({
  id: `dept_${idx + 1}`,
  organizationId: mockOrgRecordsStore[0].id,
  name,
  memberCount: memberStore.filter((m) => m.department === name).length,
}));

function findOrg(organizationId: string) {
  return mockOrgRecordsStore.find((o) => o.id === organizationId);
}

export const mockTeamService = {
  async list(organizationId, query = {}) {
    const q = query.search?.trim().toLowerCase();
    return clone(
      memberStore
        .filter((m) => m.organizationId === organizationId)
        .filter((m) => !query.role || query.role === "all" || m.role === query.role)
        .filter((m) => !query.department || query.department === "all" || m.department === query.department)
        .filter((m) => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)),
    );
  },

  async invite(organizationId, input) {
    if (!findOrg(organizationId)) return errResult("NOT_FOUND", "Organization not found.");
    const parsed = inviteMemberSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid invitation payload.");
    }
    const sent = new Date();
    const expires = new Date(sent.getTime() + 7 * 86400_000);
    const inviter = getMockDemoUser();
    const inv: TeamInvitation & { organizationId: string; token: string } = {
      id: `inv_${Date.now()}`,
      organizationId,
      token: `tok_${Date.now()}`,
      email: parsed.data.email,
      role: parsed.data.role,
      department: parsed.data.department,
      invitedBy: inviter.name,
      status: "pending",
      sentAt: sent.toISOString(),
      expiresAt: expires.toISOString(),
    };
    invitationStore = [inv, ...invitationStore];
    return okResult(clone(inv));
  },

  async acceptInvitation(token) {
    const idx = invitationStore.findIndex((i) => i.token === token || i.id === token);
    if (idx === -1) return errResult("NOT_FOUND", "Invitation token is invalid or expired.");
    const inv = invitationStore[idx];
    if (inv.status !== "pending") {
      return errResult("CONFLICT", `Invitation is already ${inv.status}.`);
    }
    invitationStore[idx] = { ...inv, status: "accepted" };
    const newMember: TeamMember & { organizationId: string } = {
      id: `tm_${Date.now()}`,
      organizationId: inv.organizationId,
      name: inv.email.split("@")[0] ?? "Team Member",
      email: inv.email,
      role: inv.role,
      department: inv.department,
      designation: "Team Member",
      cardStatus: "pending",
      joinedAt: new Date().toISOString(),
    };
    memberStore = [newMember, ...memberStore];
    const org = findOrg(inv.organizationId);
    if (org) {
      org.seatsUsed = memberStore.filter((m) => m.organizationId === inv.organizationId).length;
    }
    return okResult(clone(newMember));
  },

  async updateMember(organizationId, memberId, patch) {
    const parsed = updateMemberSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid member update.");
    }
    const idx = memberStore.findIndex((m) => m.organizationId === organizationId && m.id === memberId);
    if (idx === -1) return errResult("NOT_FOUND", "Team member not found.");
    memberStore[idx] = { ...memberStore[idx], ...parsed.data };
    return okResult(clone(memberStore[idx]));
  },

  async removeMember(organizationId, memberId) {
    const target = memberStore.find((m) => m.organizationId === organizationId && m.id === memberId);
    if (!target) return errResult("NOT_FOUND", "Team member not found.");
    if (target.role === "owner") {
      return errResult("FORBIDDEN", "Organization owner cannot be removed without transferring ownership.");
    }
    applyMemberCardDisposition(organizationId, memberId, target.email, {
      cardDisposition: "unpublish",
    });
    memberStore = memberStore.filter((m) => !(m.organizationId === organizationId && m.id === memberId));
    for (let i = mockMembershipRecordsStore.length - 1; i >= 0; i--) {
      if (
        mockMembershipRecordsStore[i].organizationId === organizationId &&
        mockMembershipRecordsStore[i].id === memberId
      ) {
        mockMembershipRecordsStore.splice(i, 1);
      }
    }
    const org = findOrg(organizationId);
    if (org) {
      org.seatsUsed = memberStore.filter((m) => m.organizationId === organizationId).length;
    }
    return okResult(null);
  },

  async offboardMember(organizationId, memberId, input) {
    const parsed = offboardMemberSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid offboarding options.");
    }
    const target = memberStore.find((m) => m.organizationId === organizationId && m.id === memberId);
    if (!target) return errResult("NOT_FOUND", "Team member not found.");
    if (target.role === "owner") {
      return errResult("FORBIDDEN", "Cannot offboard organization owner directly.");
    }

    const disposition = applyMemberCardDisposition(
      organizationId,
      memberId,
      target.email,
      parsed.data,
    );

    memberStore = memberStore.filter((m) => !(m.organizationId === organizationId && m.id === memberId));
    const org = findOrg(organizationId);
    if (org) {
      org.seatsUsed = memberStore.filter((m) => m.organizationId === organizationId).length;
    }

    const result: MemberOffboardingResult = {
      removedMemberId: memberId,
      affectedCardIds: disposition.affectedCardIds,
      disposition: parsed.data.cardDisposition,
      createdPersonalCopies: disposition.createdPersonalCopies,
    };
    return okResult(result);
  },

  async listDepartments(organizationId) {
    return clone(departmentStore.filter((d) => d.organizationId === organizationId));
  },

  async createDepartment(organizationId, name) {
    const parsed = departmentInputSchema.safeParse({ name });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid department name.");
    }
    const org = findOrg(organizationId);
    if (!org) return errResult("NOT_FOUND", "Organization not found.");
    if (departmentStore.some((d) => d.organizationId === organizationId && d.name.toLowerCase() === parsed.data.name.toLowerCase())) {
      return errResult("CONFLICT", "Department already exists.");
    }
    const dept: Department = {
      id: `dept_${Date.now()}`,
      organizationId,
      name: parsed.data.name,
      memberCount: 0,
    };
    departmentStore = [...departmentStore, dept];
    org.departments = [...org.departments, parsed.data.name];
    return okResult(clone(dept));
  },

  async updateDepartment(organizationId, departmentId, name) {
    const parsed = departmentInputSchema.safeParse({ name });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid department name.");
    }
    const idx = departmentStore.findIndex((d) => d.organizationId === organizationId && d.id === departmentId);
    if (idx === -1) return errResult("NOT_FOUND", "Department not found.");
    const prevName = departmentStore[idx].name;
    departmentStore[idx] = { ...departmentStore[idx], name: parsed.data.name };
    const org = findOrg(organizationId);
    if (org) {
      org.departments = org.departments.map((d) => (d === prevName ? parsed.data.name : d));
    }
    return okResult(clone(departmentStore[idx]));
  },

  async deleteDepartment(organizationId, departmentId) {
    const dept = departmentStore.find((d) => d.organizationId === organizationId && d.id === departmentId);
    if (!dept) return errResult("NOT_FOUND", "Department not found.");
    departmentStore = departmentStore.filter((d) => !(d.organizationId === organizationId && d.id === departmentId));
    const org = findOrg(organizationId);
    if (org) {
      org.departments = org.departments.filter((d) => d !== dept.name);
    }
    return okResult(null);
  },

  async bulkImportMembers(organizationId, rows) {
    const parsed = bulkImportMembersSchema.safeParse({ rows });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid CSV import batch.");
    }
    const created: TeamInvitation[] = [];
    for (const row of parsed.data.rows) {
      const res = await this.invite(organizationId, row);
      if (res.ok && res.data) created.push(res.data);
    }
    return okResult({ imported: created.length, invitations: created });
  },

  async getOrganization() {
    const orgId = getMockActiveOrganizationId();
    return clone(findOrg(orgId) ?? mockOrgRecordsStore[0]);
  },

  async updateOrganization(patch) {
    const orgId = getMockActiveOrganizationId();
    const org = findOrg(orgId) ?? mockOrgRecordsStore[0];
    Object.assign(org, patch);
    return okResult(clone(org));
  },

  async listMembers() {
    return this.list(getMockActiveOrganizationId());
  },

  async addMember(input) {
    const orgId = getMockActiveOrganizationId();
    const member: TeamMember & { organizationId: string } = {
      id: `tm_${Date.now()}`,
      organizationId: orgId,
      name: input.name,
      email: input.email,
      role: input.role,
      department: input.department,
      designation: input.designation,
      cardStatus: "pending",
      joinedAt: new Date().toISOString(),
    };
    memberStore = [member, ...memberStore];
    const org = findOrg(orgId);
    if (org) org.seatsUsed = memberStore.filter((m) => m.organizationId === orgId).length;
    return okResult(clone(member));
  },

  async updateMemberRole(id, role) {
    return this.updateMember(getMockActiveOrganizationId(), id, { role });
  },

  async listInvitations() {
    const orgId = getMockActiveOrganizationId();
    return clone(invitationStore.filter((i) => i.organizationId === orgId));
  },

  async sendInvitation(input) {
    return this.invite(getMockActiveOrganizationId(), input);
  },

  async revokeInvitation(id) {
    const idx = invitationStore.findIndex((i) => i.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Invitation not found.");
    invitationStore[idx] = { ...invitationStore[idx], status: "revoked" };
    return okResult(clone(invitationStore[idx]));
  },

  async resendInvitation(id) {
    const idx = invitationStore.findIndex((i) => i.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Invitation not found.");
    invitationStore[idx] = {
      ...invitationStore[idx],
      status: "pending",
      sentAt: new Date().toISOString(),
    };
    return okResult(clone(invitationStore[idx]));
  },
} satisfies TeamService;
