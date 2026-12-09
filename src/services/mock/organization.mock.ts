import { slugify } from "@/lib/format";
import { createOrganizationSchema, updateOrganizationSchema } from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";
import type { Organization, OrganizationMembership } from "@/types";

import type { OrganizationService } from "../contracts/organization.contract";
import {
  mockMembershipRecordsStore,
  mockOrgRecordsStore,
  setMockActiveOrganizationId,
} from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

export const mockOrganizationService = {
  async listForCurrentUser(): Promise<OrganizationMembership[]> {
    return clone(mockMembershipRecordsStore.filter((m) => m.status === "active"));
  },

  async getById(id) {
    const org = mockOrgRecordsStore.find((o) => o.id === id) ?? null;
    return clone(org);
  },

  async create(input) {
    const parsed = createOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid organization data.");
    }
    const slug = parsed.data.slug ?? (slugify(parsed.data.name) || `org-${Date.now()}`);
    if (mockOrgRecordsStore.some((o) => o.slug === slug)) {
      return errResult("SLUG_ALREADY_EXISTS", "An organization with this slug already exists.");
    }
    const org: Organization = {
      id: `org_${Date.now()}`,
      name: parsed.data.name,
      slug,
      industry: "Business Services",
      size: "1-10",
      brandColor: parsed.data.brandColor,
      logoUrl: parsed.data.logoUrl,
      seatsUsed: 1,
      seatsTotal: 10,
      departments: ["Leadership", "Sales"],
      createdAt: new Date().toISOString(),
    };
    mockOrgRecordsStore.unshift(org);
    mockMembershipRecordsStore.unshift({
      id: `mem_${Date.now()}`,
      organizationId: org.id,
      organizationName: org.name,
      organizationSlug: org.slug,
      role: "owner",
      departmentId: "dept_leadership",
      status: "active",
      joinedAt: new Date().toISOString(),
    });
    setMockActiveOrganizationId(org.id);
    return okResult(clone(org));
  },

  async update(id, patch) {
    const parsed = updateOrganizationSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid organization update.");
    }
    const idx = mockOrgRecordsStore.findIndex((o) => o.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Organization not found.");
    mockOrgRecordsStore[idx] = { ...mockOrgRecordsStore[idx], ...parsed.data };
    if (parsed.data.name) {
      for (const mem of mockMembershipRecordsStore) {
        if (mem.organizationId === id) {
          mem.organizationName = parsed.data.name;
        }
      }
    }
    return okResult(clone(mockOrgRecordsStore[idx]));
  },

  async switchActiveOrganization(id) {
    const org = mockOrgRecordsStore.find((o) => o.id === id);
    if (!org) return errResult("NOT_FOUND", "Organization not found.");
    const isMember = mockMembershipRecordsStore.some(
      (m) => m.organizationId === id && m.status === "active",
    );
    if (!isMember) return errResult("FORBIDDEN", "You do not have active membership in this organization.");
    setMockActiveOrganizationId(id);
    return okResult(clone(org));
  },
} satisfies OrganizationService;
