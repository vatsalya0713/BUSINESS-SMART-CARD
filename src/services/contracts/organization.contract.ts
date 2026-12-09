import type { ServiceResult } from "@/services/errors";
import type { Organization, OrganizationMembership } from "@/types";

export interface CreateOrganizationInput {
  name: string;
  slug?: string;
  brandColor?: string;
  logoUrl?: string;
}

export interface OrganizationService {
  listForCurrentUser(): Promise<OrganizationMembership[]>;
  getById(id: string): Promise<Organization | null>;
  create(input: CreateOrganizationInput): Promise<ServiceResult<Organization>>;
  update(id: string, patch: Partial<Organization>): Promise<ServiceResult<Organization>>;
  switchActiveOrganization(id: string): Promise<ServiceResult<Organization>>;
}
