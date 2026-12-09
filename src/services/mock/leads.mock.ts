import {
  createContactSchema,
  enquiryInputSchema,
  leadNoteInputSchema,
  updateContactSchema,
} from "@/lib/validations";
import { MOCK_CONTACTS, MOCK_LEADS } from "@/mocks/leads";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type { Lead, SavedContact } from "@/types";

import type { EnquiryService, LeadService } from "../contracts/lead.contract";
import type { ContactService } from "../contracts/contact.contract";
import { getMockDemoUser, isMockDemoSignedIn } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

let leadsStore: Lead[] = clone(MOCK_LEADS);
let contactsStore: SavedContact[] = clone(MOCK_CONTACTS);

function filterLeads(query: Parameters<LeadService["list"]>[0] = {}): Lead[] {
  const { search, status = "all", source = "all", cardId = "all" } = query;
  const q = search?.trim().toLowerCase();
  return leadsStore
    .filter((l) => status === "all" || l.status === status)
    .filter((l) => source === "all" || l.source === source)
    .filter((l) => cardId === "all" || l.cardId === cardId)
    .filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        (l.email?.toLowerCase().includes(q) ?? false) ||
        (l.company?.toLowerCase().includes(q) ?? false) ||
        l.message.toLowerCase().includes(q),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function filterContacts(query: Parameters<ContactService["list"]>[0] = {}): SavedContact[] {
  const { search, source = "all", tag = "all" } = query;
  const q = search?.trim().toLowerCase();
  return contactsStore
    .filter((c) => source === "all" || c.source === source)
    .filter((c) => tag === "all" || c.tags.includes(tag))
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.company?.toLowerCase().includes(q) ?? false) ||
        (c.email?.toLowerCase().includes(q) ?? false),
    )
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export const mockLeadService = {
  async list(query = {}) {
    return clone(filterLeads(query));
  },

  async listPaginated(query = {}): Promise<PaginatedResult<Lead>> {
    const filtered = filterLeads(query);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const offset = query.cursor ? Math.max(0, Number.parseInt(query.cursor, 10) || 0) : 0;
    const items = clone(filtered.slice(offset, offset + limit));
    const nextOffset = offset + items.length;
    return {
      items,
      nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
      hasMore: nextOffset < filtered.length,
      total: filtered.length,
    };
  },

  async getById(id) {
    return clone(leadsStore.find((l) => l.id === id) ?? null);
  },

  async updateStatus(id, status) {
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    leadsStore[idx] = { ...leadsStore[idx], status };
    return okResult(clone(leadsStore[idx]));
  },

  async addNote(id, input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to add internal lead notes.");
    }
    const rawBody = typeof input === "string" ? input : input.body;
    const parsed = leadNoteInputSchema.safeParse({ body: rawBody });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Note cannot be empty.");
    }
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");

    const authorUser = getMockDemoUser();
    const note = {
      id: `ln_${Date.now()}`,
      body: parsed.data.body,
      author: authorUser.name,
      createdAt: new Date().toISOString(),
    };
    leadsStore[idx] = { ...leadsStore[idx], notes: [note, ...leadsStore[idx].notes] };
    return okResult(clone(leadsStore[idx]));
  },

  async assign(id, userId) {
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    if (!userId.trim()) return errResult("VALIDATION_ERROR", "Assignee is required.");
    leadsStore[idx] = {
      ...leadsStore[idx],
      notes: [
        {
          id: `ln_${Date.now()}`,
          body: `Assigned to team member (${userId})`,
          author: getMockDemoUser().name,
          createdAt: new Date().toISOString(),
        },
        ...leadsStore[idx].notes,
      ],
    };
    return okResult(clone(leadsStore[idx]));
  },

  async delete(id) {
    const exists = leadsStore.some((l) => l.id === id);
    if (!exists) return errResult("NOT_FOUND", "Lead not found.");
    leadsStore = leadsStore.filter((l) => l.id !== id);
    return okResult(null);
  },

  async remove(id) {
    return this.delete(id);
  },
} satisfies LeadService;

export const mockEnquiryService = {
  async submit(input) {
    await delay(250);
    const parsed = enquiryInputSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid enquiry details.");
    }
    return okResult({ id: `lead_demo_${Date.now()}`, createdAt: new Date().toISOString() });
  },
} satisfies EnquiryService;

export const mockContactService = {
  async list(query = {}) {
    return clone(filterContacts(query));
  },

  async listPaginated(query = {}): Promise<PaginatedResult<SavedContact>> {
    const filtered = filterContacts(query);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const offset = query.cursor ? Math.max(0, Number.parseInt(query.cursor, 10) || 0) : 0;
    const items = clone(filtered.slice(offset, offset + limit));
    const nextOffset = offset + items.length;
    return {
      items,
      nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
      hasMore: nextOffset < filtered.length,
      total: filtered.length,
    };
  },

  async getById(id) {
    return clone(contactsStore.find((c) => c.id === id) ?? null);
  },

  async create(input) {
    const parsed = createContactSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid contact fields.");
    }
    const item: SavedContact = {
      ...parsed.data,
      id: `ct_${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    contactsStore = [item, ...contactsStore];
    return okResult(clone(item));
  },

  async update(id, patch) {
    const parsed = updateContactSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid contact update.");
    }
    const idx = contactsStore.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Contact not found.");
    contactsStore[idx] = { ...contactsStore[idx], ...parsed.data };
    return okResult(clone(contactsStore[idx]));
  },

  async delete(id) {
    const exists = contactsStore.some((c) => c.id === id);
    if (!exists) return errResult("NOT_FOUND", "Contact not found.");
    contactsStore = contactsStore.filter((c) => c.id !== id);
    return okResult(null);
  },

  async remove(id) {
    return this.delete(id);
  },
} satisfies ContactService;
