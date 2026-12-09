import type { ServiceResult } from "@/services/errors";
import type { SupportTicket, SupportTicketReply } from "@/types";

export interface PublicContactInput {
  name: string;
  email: string;
  phone?: string;
  topic: "sales" | "nfc" | "support" | "partnership";
  message: string;
}

export interface CreateTicketInput {
  subject: string;
  priority: SupportTicket["priority"];
  message: string;
}

export interface TicketQuery {
  status?: SupportTicket["status"] | "all";
  limit?: number;
}

export interface SupportService {
  submitPublicContact(input: PublicContactInput): Promise<ServiceResult<{ referenceId: string }>>;
  createTicket(input: CreateTicketInput): Promise<ServiceResult<SupportTicket>>;
  listTickets(query?: TicketQuery): Promise<SupportTicket[]>;
  replyToTicket(id: string, input: { message: string }): Promise<ServiceResult<SupportTicketReply>>;
}
