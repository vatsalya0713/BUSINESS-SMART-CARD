import { getPlan } from "@/config/plans";
import { DEMO_ORGANIZATION, DEMO_TEAM_ROLE, DEMO_USER } from "@/mocks/users";
import type { CurrentUserContext, Organization, OrganizationMembership, User } from "@/types";

import type { SessionService } from "../contracts/session.contract";

const clone = <T,>(v: T): T => structuredClone(v);

let signedIn = true;
let activeOrganizationId = DEMO_ORGANIZATION.id;

const defaultSecondOrg: Organization = {
  id: "org_studio_alpha",
  name: "Studio Alpha Labs",
  slug: "studio-alpha",
  industry: "Design & Technology",
  size: "11-50",
  brandColor: "#6366F1",
  seatsUsed: 4,
  seatsTotal: 10,
  departments: ["Design", "Engineering"],
  createdAt: "2026-06-01T10:00:00+05:30",
};

export const mockOrgRecordsStore: Organization[] = [
  clone(DEMO_ORGANIZATION),
  clone(defaultSecondOrg),
];

export const mockMembershipRecordsStore: OrganizationMembership[] = [
  {
    id: "mem_1",
    organizationId: DEMO_ORGANIZATION.id,
    organizationName: DEMO_ORGANIZATION.name,
    organizationSlug: DEMO_ORGANIZATION.slug,
    role: DEMO_TEAM_ROLE,
    departmentId: "dept_leadership",
    status: "active",
    joinedAt: "2025-11-10T10:00:00+05:30",
  },
  {
    id: "mem_2",
    organizationId: defaultSecondOrg.id,
    organizationName: defaultSecondOrg.name,
    organizationSlug: defaultSecondOrg.slug,
    role: "admin",
    departmentId: "dept_design",
    status: "active",
    joinedAt: "2026-06-01T10:00:00+05:30",
  },
];

let demoUserStore: User = clone(DEMO_USER);

/** Internal mock helpers used by auth/account/organization mock services. */
export function setMockDemoSignedIn(value: boolean) {
  signedIn = value;
}

export function isMockDemoSignedIn(): boolean {
  return signedIn;
}

export function getMockDemoUser(): User {
  return clone(demoUserStore);
}

export function patchMockDemoUser(patch: Partial<User>): User {
  demoUserStore = { ...demoUserStore, ...patch };
  return clone(demoUserStore);
}

export function getMockActiveOrganizationId(): string {
  return activeOrganizationId;
}

export function setMockActiveOrganizationId(id: string): boolean {
  const exists = mockOrgRecordsStore.some((o) => o.id === id);
  if (!exists) return false;
  activeOrganizationId = id;
  return true;
}

export const mockSessionService = {
  async getCurrentUser() {
    if (!signedIn) return null;
    return clone(demoUserStore);
  },

  async getCurrentContext(): Promise<CurrentUserContext | null> {
    if (!signedIn) return null;
    const activeMemberships = mockMembershipRecordsStore.filter((m) => m.status === "active");
    const activeMembership =
      activeMemberships.find((m) => m.organizationId === activeOrganizationId) ??
      activeMemberships[0] ??
      null;
    const activeOrganization = activeMembership
      ? mockOrgRecordsStore.find((o) => o.id === activeMembership.organizationId) ?? null
      : null;
    const plan = getPlan(demoUserStore.planId);

    return {
      user: clone(demoUserStore),
      memberships: clone(activeMemberships),
      activeOrganization: clone(activeOrganization),
      activeMembership: clone(activeMembership),
      activeTeamRole: activeMembership?.role ?? null,
      platformRole: demoUserStore.role,
      entitlements: clone(plan.entitlements),
    };
  },
} satisfies SessionService;
