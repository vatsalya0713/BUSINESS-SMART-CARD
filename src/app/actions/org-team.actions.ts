"use server";

import type { CreateOrganizationInput } from "@/services/contracts/organization.contract";
import type {
  BulkImportMemberRow,
  InviteMemberInput,
  TeamQuery,
  UpdateMemberInput,
} from "@/services/contracts/team.contract";
import { getServerServices } from "@/services/server";
import type { MemberOffboardingInput, Organization } from "@/types";

export async function listUserOrganizationsAction() {
  return getServerServices().organizations.listForCurrentUser();
}

export async function getOrganizationByIdAction(id: string) {
  return getServerServices().organizations.getById(id);
}

export async function createOrganizationAction(input: CreateOrganizationInput) {
  return getServerServices().organizations.create(input);
}

export async function updateOrganizationAction(id: string, patch: Partial<Organization>) {
  return getServerServices().organizations.update(id, patch);
}

export async function switchActiveOrganizationAction(id: string) {
  return getServerServices().organizations.switchActiveOrganization(id);
}

export async function listTeamMembersAction(organizationId: string, query?: TeamQuery) {
  return getServerServices().team.list(organizationId, query);
}

export async function inviteTeamMemberAction(organizationId: string, input: InviteMemberInput) {
  return getServerServices().team.invite(organizationId, input);
}

export async function updateTeamMemberAction(
  organizationId: string,
  memberId: string,
  patch: UpdateMemberInput,
) {
  return getServerServices().team.updateMember(organizationId, memberId, patch);
}

export async function removeTeamMemberAction(organizationId: string, memberId: string) {
  return getServerServices().team.removeMember(organizationId, memberId);
}

export async function offboardTeamMemberAction(
  organizationId: string,
  memberId: string,
  input: MemberOffboardingInput,
) {
  return getServerServices().team.offboardMember(organizationId, memberId, input);
}

export async function listDepartmentsAction(organizationId: string) {
  return getServerServices().team.listDepartments(organizationId);
}

export async function createDepartmentAction(organizationId: string, name: string) {
  return getServerServices().team.createDepartment(organizationId, name);
}

export async function updateDepartmentAction(organizationId: string, departmentId: string, name: string) {
  return getServerServices().team.updateDepartment(organizationId, departmentId, name);
}

export async function deleteDepartmentAction(organizationId: string, departmentId: string) {
  return getServerServices().team.deleteDepartment(organizationId, departmentId);
}

export async function bulkImportMembersAction(organizationId: string, rows: BulkImportMemberRow[]) {
  return getServerServices().team.bulkImportMembers(organizationId, rows);
}
