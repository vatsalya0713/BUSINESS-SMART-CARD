import type { PaginatedResult, ServiceResult } from "@/services/errors";
import type {
  EnquiryInput,
  Lead,
  LeadFollowupStatus,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PreferredContactMethod,
  SavedContact,
} from "@/types";

export interface LeadQuery {
  ownerId?: string;
  organizationId?: string;
  cardId?: string | "all";
  status?: LeadStatus | "all";
  priority?: LeadPriority | "all";
  source?: LeadSource | "all";
  assignedMemberId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "newest" | "oldest" | "priority" | "next_followup";
  onlyPendingFollowups?: boolean;
  search?: string;
  limit?: number;
  cursor?: string;
}

export interface CreateManualLeadInput {
  cardId: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  preferredContactMethod?: PreferredContactMethod;
  source?: LeadSource;
  priority?: LeadPriority;
}

export interface ScheduleFollowupInput {
  scheduledAt: string;
  notes?: string;
  assignedMemberId?: string;
}

export interface ConvertLeadResult {
  lead: Lead;
  contact: SavedContact;
}

export interface CsvExportPayload {
  csv: string;
  filename: string;
  count: number;
}

export interface LeadService {
  list(query?: LeadQuery): Promise<Lead[]>;
  listPaginated(query?: LeadQuery): Promise<PaginatedResult<Lead>>;
  getById(id: string): Promise<Lead | null>;
  createManual(input: CreateManualLeadInput): Promise<ServiceResult<Lead>>;
  updateStatus(
    id: string,
    status: LeadStatus,
    options?: { lostReason?: string },
  ): Promise<ServiceResult<Lead>>;
  updatePriority(id: string, priority: LeadPriority): Promise<ServiceResult<Lead>>;
  /** Author identity is always derived from authenticated session context, never client input. */
  addNote(id: string, input: { body: string } | string): Promise<ServiceResult<Lead>>;
  assign(id: string, memberId: string | null): Promise<ServiceResult<Lead>>;
  scheduleFollowup(id: string, input: ScheduleFollowupInput): Promise<ServiceResult<Lead>>;
  updateFollowupStatus(
    leadId: string,
    followupId: string,
    status: LeadFollowupStatus,
  ): Promise<ServiceResult<Lead>>;
  convertToContact(
    id: string,
    options?: { existingContactId?: string; forceCreateNew?: boolean },
  ): Promise<ServiceResult<ConvertLeadResult>>;
  exportCsv(query?: LeadQuery): Promise<ServiceResult<CsvExportPayload>>;
  delete(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible alias for `delete`. */
  remove(id: string): Promise<ServiceResult<null>>;
}

export interface EnquiryService {
  submit(input: EnquiryInput): Promise<ServiceResult<Pick<Lead, "id" | "createdAt">>>;
}
