import type { ServiceResult } from "@/services/errors";
import type {
  Department,
  MemberOffboardingInput,
  MemberOffboardingResult,
  Organization,
  TeamInvitation,
  TeamMember,
  TeamRole,
} from "@/types";

export interface TeamQuery {
  search?: string;
  role?: TeamRole | "all";
  department?: string;
}

export interface InviteMemberInput {
  email: string;
  name?: string;
  role: TeamRole;
  department: string;
}

export interface BulkImportMemberRow {
  email: string;
  name: string;
  role: TeamRole;
  department: string;
}

export interface UpdateMemberInput {
  role?: TeamRole;
  department?: string;
  cardStatus?: TeamMember["cardStatus"];
}

export interface TeamService {
  list(organizationId: string, query?: TeamQuery): Promise<TeamMember[]>;
  invite(organizationId: string, input: InviteMemberInput): Promise<ServiceResult<TeamInvitation>>;
  acceptInvitation(token: string): Promise<ServiceResult<TeamMember>>;
  updateMember(
    organizationId: string,
    memberId: string,
    patch: UpdateMemberInput,
  ): Promise<ServiceResult<TeamMember>>;
  removeMember(organizationId: string, memberId: string): Promise<ServiceResult<null>>;
  offboardMember(
    organizationId: string,
    memberId: string,
    input: MemberOffboardingInput,
  ): Promise<ServiceResult<MemberOffboardingResult>>;
  listDepartments(organizationId: string): Promise<Department[]>;
  createDepartment(organizationId: string, name: string): Promise<ServiceResult<Department>>;
  updateDepartment(
    organizationId: string,
    departmentId: string,
    name: string,
  ): Promise<ServiceResult<Department>>;
  deleteDepartment(organizationId: string, departmentId: string): Promise<ServiceResult<null>>;
  bulkImportMembers(
    organizationId: string,
    rows: BulkImportMemberRow[],
  ): Promise<ServiceResult<{ imported: number; invitations: TeamInvitation[] }>>;

  /** Compatibility convenience methods scoped to the active organization. */
  getOrganization(): Promise<Organization>;
  updateOrganization(patch: Partial<Organization>): Promise<ServiceResult<Organization>>;
  listMembers(): Promise<TeamMember[]>;
  addMember(input: {
    name: string;
    email: string;
    role: TeamRole;
    department: string;
    designation: string;
  }): Promise<ServiceResult<TeamMember>>;
  updateMemberRole(id: string, role: TeamRole): Promise<ServiceResult<TeamMember>>;
  listInvitations(): Promise<TeamInvitation[]>;
  sendInvitation(input: {
    email: string;
    role: TeamRole;
    department: string;
  }): Promise<ServiceResult<TeamInvitation>>;
  revokeInvitation(id: string): Promise<ServiceResult<TeamInvitation>>;
  resendInvitation(id: string): Promise<ServiceResult<TeamInvitation>>;
}
