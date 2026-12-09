import type { PaginatedResult, ServiceResult } from "@/services/errors";
import type { EnquiryInput, Lead, LeadSource, LeadStatus } from "@/types";

export interface LeadQuery {
  ownerId?: string;
  organizationId?: string;
  cardId?: string | "all";
  status?: LeadStatus | "all";
  source?: LeadSource | "all";
  search?: string;
  limit?: number;
  cursor?: string;
}

export interface LeadService {
  list(query?: LeadQuery): Promise<Lead[]>;
  listPaginated(query?: LeadQuery): Promise<PaginatedResult<Lead>>;
  getById(id: string): Promise<Lead | null>;
  updateStatus(id: string, status: LeadStatus): Promise<ServiceResult<Lead>>;
  /** Author identity is always derived from authenticated session context, never client input. */
  addNote(id: string, input: { body: string } | string): Promise<ServiceResult<Lead>>;
  assign(id: string, userId: string): Promise<ServiceResult<Lead>>;
  delete(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible alias for `delete`. */
  remove(id: string): Promise<ServiceResult<null>>;
}

export interface EnquiryService {
  submit(input: EnquiryInput): Promise<ServiceResult<Pick<Lead, "id" | "createdAt">>>;
}
