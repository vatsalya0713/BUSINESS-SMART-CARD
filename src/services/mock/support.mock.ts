import {
  createSupportTicketSchema,
  replySupportTicketSchema,
  submitPublicContactSchema,
} from "@/lib/validations";
import { MOCK_SUPPORT_TICKETS } from "@/mocks/admin";
import { errResult, okResult } from "@/services/errors";
import type { SupportTicket, SupportTicketReply } from "@/types";

import type { SupportService } from "../contracts/support.contract";
import { getMockDemoUser } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

let supportTicketStore: SupportTicket[] = clone(MOCK_SUPPORT_TICKETS);
const supportReplyStore: SupportTicketReply[] = [];

export const mockSupportService = {
  async submitPublicContact(input) {
    const parsed = submitPublicContactSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid contact request.");
    }
    await delay(250);
    return okResult({ referenceId: `req_demo_${Date.now()}` });
  },

  async createTicket(input) {
    const parsed = createSupportTicketSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid support ticket.");
    }
    const user = getMockDemoUser();
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: `tkt_${Date.now()}`,
      subject: parsed.data.subject,
      customer: user.name,
      priority: parsed.data.priority,
      status: "open",
      createdAt: now,
      updatedAt: now,
    };
    supportTicketStore = [ticket, ...supportTicketStore];
    return okResult(clone(ticket));
  },

  async listTickets(query = {}) {
    const filtered = supportTicketStore.filter(
      (t) => !query.status || query.status === "all" || t.status === query.status,
    );
    return clone(query.limit ? filtered.slice(0, query.limit) : filtered);
  },

  async replyToTicket(id, input) {
    const parsed = replySupportTicketSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Reply cannot be empty.");
    }
    const idx = supportTicketStore.findIndex((t) => t.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Support ticket not found.");
    const reply: SupportTicketReply = {
      id: `rep_${Date.now()}`,
      ticketId: id,
      authorName: getMockDemoUser().name,
      message: parsed.data.message,
      createdAt: new Date().toISOString(),
    };
    supportReplyStore.push(reply);
    supportTicketStore[idx] = { ...supportTicketStore[idx], status: "pending", updatedAt: reply.createdAt };
    return okResult(clone(reply));
  },
} satisfies SupportService;
