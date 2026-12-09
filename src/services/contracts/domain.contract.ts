import type { ServiceResult } from "@/services/errors";
import type { DomainRecord } from "@/types";

export interface DomainQuery {
  ownerId?: string;
  organizationId?: string;
  search?: string;
}

export interface AddDomainInput {
  domain: string;
  cardId?: string;
  organizationId?: string;
}

export interface DomainService {
  list(query?: DomainQuery): Promise<DomainRecord[]>;
  add(input: AddDomainInput): Promise<ServiceResult<DomainRecord>>;
  verifyDns(id: string): Promise<ServiceResult<DomainRecord>>;
  remove(id: string): Promise<ServiceResult<null>>;
  linkCard(id: string, cardId: string | null): Promise<ServiceResult<DomainRecord>>;
}
