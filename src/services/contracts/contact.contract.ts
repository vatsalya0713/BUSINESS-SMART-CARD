import type { PaginatedResult, ServiceResult } from "@/services/errors";
import type { SavedContact } from "@/types";

import type { CsvExportPayload } from "./lead.contract";

export interface ContactQuery {
  ownerId?: string;
  organizationId?: string;
  cardId?: string;
  search?: string;
  source?: SavedContact["source"] | "all";
  tag?: string | "all";
  limit?: number;
  cursor?: string;
}

export type CreateContactInput = Omit<SavedContact, "id" | "savedAt" | "updatedAt">;
export type UpdateContactInput = Partial<CreateContactInput>;

export interface ContactService {
  list(query?: ContactQuery): Promise<SavedContact[]>;
  listPaginated(query?: ContactQuery): Promise<PaginatedResult<SavedContact>>;
  getById(id: string): Promise<SavedContact | null>;
  findDuplicates(input: {
    email?: string;
    phone?: string;
    organizationId?: string;
    excludeId?: string;
  }): Promise<SavedContact[]>;
  create(input: CreateContactInput): Promise<ServiceResult<SavedContact>>;
  update(id: string, patch: UpdateContactInput): Promise<ServiceResult<SavedContact>>;
  exportCsv(query?: ContactQuery): Promise<ServiceResult<CsvExportPayload>>;
  delete(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible alias for `delete`. */
  remove(id: string): Promise<ServiceResult<null>>;
}
