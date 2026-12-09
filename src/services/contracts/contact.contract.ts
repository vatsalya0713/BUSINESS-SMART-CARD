import type { PaginatedResult, ServiceResult } from "@/services/errors";
import type { SavedContact } from "@/types";

export interface ContactQuery {
  ownerId?: string;
  organizationId?: string;
  search?: string;
  source?: SavedContact["source"] | "all";
  tag?: string | "all";
  limit?: number;
  cursor?: string;
}

export type CreateContactInput = Omit<SavedContact, "id" | "savedAt">;
export type UpdateContactInput = Partial<CreateContactInput>;

export interface ContactService {
  list(query?: ContactQuery): Promise<SavedContact[]>;
  listPaginated(query?: ContactQuery): Promise<PaginatedResult<SavedContact>>;
  getById(id: string): Promise<SavedContact | null>;
  create(input: CreateContactInput): Promise<ServiceResult<SavedContact>>;
  update(id: string, patch: UpdateContactInput): Promise<ServiceResult<SavedContact>>;
  delete(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible alias for `delete`. */
  remove(id: string): Promise<ServiceResult<null>>;
}
