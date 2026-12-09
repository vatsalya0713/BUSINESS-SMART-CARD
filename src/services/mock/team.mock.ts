import type { Organization, TeamInvitation, TeamMember } from "@/types";
import { MOCK_INVITATIONS, MOCK_TEAM_MEMBERS } from "@/mocks/team";
import { DEMO_ORGANIZATION } from "@/mocks/users";

import type { TeamService } from "../contracts";

const clone = <T,>(v: T): T => structuredClone(v);

let orgStore: Organization = clone(DEMO_ORGANIZATION);
let memberStore: TeamMember[] = clone(MOCK_TEAM_MEMBERS);
let invitationStore: TeamInvitation[] = clone(MOCK_INVITATIONS);

export const mockTeamService: TeamService = {
  async getOrganization() {
    return clone(orgStore);
  },
  async updateOrganization(patch) {
    orgStore = { ...orgStore, ...patch };
    return { ok: true, data: clone(orgStore) };
  },
  async listMembers() {
    return clone(memberStore);
  },
  async addMember(input) {
    const member: TeamMember = {
      id: `tm_${Date.now()}`,
      name: input.name,
      email: input.email,
      role: input.role,
      department: input.department,
      designation: input.designation,
      cardStatus: "pending",
      joinedAt: new Date().toISOString(),
    };
    memberStore = [member, ...memberStore];
    orgStore = { ...orgStore, seatsUsed: memberStore.length };
    return { ok: true, data: clone(member) };
  },
  async updateMemberRole(id, role) {
    const idx = memberStore.findIndex((m) => m.id === id);
    if (idx === -1) return { ok: false, error: "Member not found" };
    memberStore[idx] = { ...memberStore[idx], role };
    return { ok: true, data: clone(memberStore[idx]) };
  },
  async removeMember(id) {
    memberStore = memberStore.filter((m) => m.id !== id);
    orgStore = { ...orgStore, seatsUsed: memberStore.length };
    return { ok: true, data: null };
  },
  async listInvitations() {
    return clone(invitationStore);
  },
  async sendInvitation(input) {
    const sent = new Date();
    const expires = new Date(sent.getTime() + 7 * 86400_000);
    const inv: TeamInvitation = {
      id: `inv_${Date.now()}`,
      email: input.email,
      role: input.role,
      department: input.department,
      invitedBy: "Aditi Sharma",
      status: "pending",
      sentAt: sent.toISOString(),
      expiresAt: expires.toISOString(),
    };
    invitationStore = [inv, ...invitationStore];
    return { ok: true, data: clone(inv) };
  },
  async revokeInvitation(id) {
    const idx = invitationStore.findIndex((i) => i.id === id);
    if (idx === -1) return { ok: false, error: "Invitation not found" };
    invitationStore[idx] = { ...invitationStore[idx], status: "revoked" };
    return { ok: true, data: clone(invitationStore[idx]) };
  },
  async resendInvitation(id) {
    const idx = invitationStore.findIndex((i) => i.id === id);
    if (idx === -1) return { ok: false, error: "Invitation not found" };
    invitationStore[idx] = { ...invitationStore[idx], status: "pending", sentAt: new Date().toISOString() };
    return { ok: true, data: clone(invitationStore[idx]) };
  },
};
