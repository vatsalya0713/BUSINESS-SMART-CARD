import { buildCsvString } from "@/lib/csv";
import {
  createContactSchema,
  createManualLeadSchema,
  enquiryInputSchema,
  leadNoteInputSchema,
  leadPrioritySchema,
  leadStatusSchema,
  scheduleFollowupSchema,
  updateContactSchema,
} from "@/lib/validations";
import { MOCK_CONTACTS, MOCK_LEADS } from "@/mocks/leads";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type {
  Lead,
  LeadActivity,
  LeadFollowup,
  LeadPriority,
  SavedContact,
} from "@/types";

import type { ContactService } from "../contracts/contact.contract";
import type { EnquiryService, LeadService } from "../contracts/lead.contract";
import { getMockDemoUser, isMockDemoSignedIn } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PRIORITY_WEIGHT: Record<LeadPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

let leadsStore: Lead[] = clone(MOCK_LEADS);
let contactsStore: SavedContact[] = clone(MOCK_CONTACTS);

function normEmail(email?: string): string {
  return (email ?? "").trim().toLowerCase();
}

function normPhone(phone?: string): string {
  return (phone ?? "").replace(/[^0-9+]/g, "");
}

function appendActivity(
  lead: Lead,
  activityType: LeadActivity["activityType"],
  description: string,
): LeadActivity[] {
  const actor = getMockDemoUser();
  const entry: LeadActivity = {
    id: `la_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    leadId: lead.id,
    activityType,
    description,
    performedBy: actor.id,
    performedByName: actor.name,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...(lead.activities ?? [])];
}

function filterLeads(query: Parameters<LeadService["list"]>[0] = {}): Lead[] {
  const {
    search,
    status = "all",
    priority = "all",
    source = "all",
    cardId = "all",
    assignedMemberId,
    dateFrom,
    dateTo,
    onlyPendingFollowups,
    sortBy = "newest",
  } = query;
  const q = search?.trim().toLowerCase();
  const filtered = leadsStore
    .filter((l) => status === "all" || l.status === status)
    .filter((l) => priority === "all" || l.priority === priority)
    .filter((l) => source === "all" || l.source === source)
    .filter((l) => cardId === "all" || l.cardId === cardId)
    .filter((l) => !assignedMemberId || l.assignedMemberId === assignedMemberId)
    .filter((l) => !dateFrom || l.createdAt >= dateFrom)
    .filter((l) => !dateTo || l.createdAt <= `${dateTo}T23:59:59.999Z`)
    .filter((l) => !onlyPendingFollowups || Boolean(l.nextFollowUpAt))
    .filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        (l.email?.toLowerCase().includes(q) ?? false) ||
        (l.phone?.toLowerCase().includes(q) ?? false) ||
        (l.company?.toLowerCase().includes(q) ?? false) ||
        (l.subject?.toLowerCase().includes(q) ?? false) ||
        l.message.toLowerCase().includes(q),
    );

  return filtered.sort((a, b) => {
    if (sortBy === "oldest") return a.createdAt.localeCompare(b.createdAt);
    if (sortBy === "priority") {
      return (PRIORITY_WEIGHT[b.priority] ?? 2) - (PRIORITY_WEIGHT[a.priority] ?? 2);
    }
    if (sortBy === "next_followup") {
      if (!a.nextFollowUpAt && !b.nextFollowUpAt) return b.createdAt.localeCompare(a.createdAt);
      if (!a.nextFollowUpAt) return 1;
      if (!b.nextFollowUpAt) return -1;
      return a.nextFollowUpAt.localeCompare(b.nextFollowUpAt);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function filterContacts(query: Parameters<ContactService["list"]>[0] = {}): SavedContact[] {
  const { search, source = "all", tag = "all", cardId } = query;
  const q = search?.trim().toLowerCase();
  return contactsStore
    .filter((c) => source === "all" || c.source === source)
    .filter((c) => tag === "all" || c.tags.includes(tag))
    .filter((c) => !cardId || c.cardId === cardId)
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.company?.toLowerCase().includes(q) ?? false) ||
        (c.email?.toLowerCase().includes(q) ?? false) ||
        (c.phone?.toLowerCase().includes(q) ?? false),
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

  async createManual(input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to add leads.");
    }
    const parsed = createManualLeadSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid lead fields.");
    }
    const now = new Date().toISOString();
    const id = `lead_${Date.now()}`;
    const created: Lead = {
      id,
      cardId: parsed.data.cardId,
      name: parsed.data.name,
      email: parsed.data.email || undefined,
      phone: parsed.data.phone || undefined,
      company: parsed.data.company || undefined,
      subject: parsed.data.subject || undefined,
      message: parsed.data.message,
      preferredContactMethod: parsed.data.preferredContactMethod,
      consentGiven: true,
      source: parsed.data.source,
      status: "new",
      priority: parsed.data.priority,
      notes: [],
      activities: [
        {
          id: `la_${Date.now()}`,
          leadId: id,
          activityType: "lead_created",
          description: "Lead created manually",
          performedBy: getMockDemoUser().id,
          performedByName: getMockDemoUser().name,
          createdAt: now,
        },
      ],
      followups: [],
      createdAt: now,
      updatedAt: now,
    };
    leadsStore = [created, ...leadsStore];
    return okResult(clone(created));
  },

  async updateStatus(id, status, options) {
    const parsed = leadStatusSchema.safeParse(status);
    if (!parsed.success) return errResult("VALIDATION_ERROR", "Invalid lead status.");
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];
    const now = new Date().toISOString();
    const activityType = status === "lost" ? "marked_lost" : "status_changed";
    const desc =
      status === "lost" && options?.lostReason
        ? `Marked lost (${options.lostReason})`
        : `Status changed from ${existing.status} to ${status}`;
    leadsStore[idx] = {
      ...existing,
      status,
      lostReason: status === "lost" ? options?.lostReason ?? existing.lostReason : existing.lostReason,
      convertedAt: status === "converted" ? now : existing.convertedAt,
      activities: appendActivity(existing, activityType, desc),
      updatedAt: now,
    };
    return okResult(clone(leadsStore[idx]));
  },

  async updatePriority(id, priority) {
    const parsed = leadPrioritySchema.safeParse(priority);
    if (!parsed.success) return errResult("VALIDATION_ERROR", "Invalid lead priority.");
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];
    leadsStore[idx] = {
      ...existing,
      priority,
      activities: appendActivity(existing, "priority_changed", `Priority updated to ${priority}`),
      updatedAt: new Date().toISOString(),
    };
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
    const existing = leadsStore[idx];
    const note = {
      id: `ln_${Date.now()}`,
      body: parsed.data.body,
      author: authorUser.name,
      createdAt: new Date().toISOString(),
    };
    leadsStore[idx] = {
      ...existing,
      notes: [note, ...existing.notes],
      activities: appendActivity(existing, "note_added", `Added note: "${parsed.data.body.slice(0, 60)}"`),
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(leadsStore[idx]));
  },

  async assign(id, memberId) {
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];
    leadsStore[idx] = {
      ...existing,
      assignedMemberId: memberId ?? undefined,
      assignedMemberName: memberId ? `Team Member (${memberId})` : undefined,
      activities: appendActivity(
        existing,
        "assigned",
        memberId ? `Assigned lead to member (${memberId})` : "Cleared lead assignment",
      ),
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(leadsStore[idx]));
  },

  async scheduleFollowup(id, input) {
    const parsed = scheduleFollowupSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid follow-up date.");
    }
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];
    const now = new Date().toISOString();
    const nextItem: LeadFollowup = {
      id: `fu_${Date.now()}`,
      leadId: id,
      assignedMemberId: parsed.data.assignedMemberId,
      scheduledAt: parsed.data.scheduledAt,
      status: "pending",
      notes: parsed.data.notes,
      createdAt: now,
    };
    const followups = [nextItem, ...(existing.followups ?? [])];
    const nextPending = followups
      .filter((f) => f.status === "pending")
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0]?.scheduledAt;
    leadsStore[idx] = {
      ...existing,
      followups,
      nextFollowUpAt: nextPending,
      activities: appendActivity(existing, "followup_scheduled", `Follow-up scheduled for ${parsed.data.scheduledAt}`),
      updatedAt: now,
    };
    return okResult(clone(leadsStore[idx]));
  },

  async updateFollowupStatus(leadId, followupId, status) {
    const idx = leadsStore.findIndex((l) => l.id === leadId);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];
    const followups = (existing.followups ?? []).map((f) =>
      f.id === followupId ? { ...f, status, updatedAt: new Date().toISOString() } : f,
    );
    const nextPending = followups
      .filter((f) => f.status === "pending")
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0]?.scheduledAt;
    leadsStore[idx] = {
      ...existing,
      followups,
      nextFollowUpAt: nextPending,
      activities:
        status === "completed"
          ? appendActivity(existing, "followup_completed", "Completed scheduled follow-up")
          : existing.activities,
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(leadsStore[idx]));
  },

  async convertToContact(id, options) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to convert leads.");
    }
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Lead not found.");
    const existing = leadsStore[idx];

    let linkedContact: SavedContact | undefined;
    if (options?.existingContactId) {
      linkedContact = contactsStore.find((c) => c.id === options.existingContactId);
      if (!linkedContact) return errResult("NOT_FOUND", "Selected existing contact not found.");
    } else {
      const duplicates = await mockContactService.findDuplicates({
        email: existing.email,
        phone: existing.phone,
      });
      if (duplicates.length > 0 && !options?.forceCreateNew) {
        return errResult(
          "CONFLICT",
          "Matching contact found by normalized email or phone. Link existing contact or create a separate contact.",
        );
      }
      const createdContact: SavedContact = {
        id: `ct_${Date.now()}`,
        name: existing.name,
        company: existing.company,
        email: existing.email,
        phone: existing.phone,
        tags: ["Converted Lead"],
        source: "lead",
        cardId: existing.cardId,
        notes: existing.subject ?? existing.message,
        savedAt: new Date().toISOString(),
      };
      contactsStore = [createdContact, ...contactsStore];
      linkedContact = createdContact;
    }

    const now = new Date().toISOString();
    leadsStore[idx] = {
      ...existing,
      status: "converted",
      contactId: linkedContact.id,
      convertedAt: now,
      activities: appendActivity(
        existing,
        "converted_to_contact",
        `Converted lead to contact (${linkedContact.name})`,
      ),
      updatedAt: now,
    };
    return okResult({ lead: clone(leadsStore[idx]), contact: clone(linkedContact) });
  },

  async exportCsv(query = {}) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to export leads.");
    }
    const rows = filterLeads(query);
    const csv = buildCsvString([
      ["Name", "Company", "Email", "Phone", "Status", "Priority", "Source", "Subject", "Next Follow-up", "Created At"],
      ...rows.map((l) => [
        l.name,
        l.company ?? "",
        l.email ?? "",
        l.phone ?? "",
        l.status,
        l.priority,
        l.source,
        l.subject ?? "",
        l.nextFollowUpAt ?? "",
        l.createdAt,
      ]),
    ]);
    return okResult({ csv, filename: "leads-export.csv", count: rows.length });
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
    await delay(200);
    if (input.websiteHoneypot?.trim()) {
      return errResult("VALIDATION_ERROR", "Spam protection triggered.");
    }
    const parsed = enquiryInputSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid enquiry details.");
    }
    if (parsed.data.consent === false) {
      return errResult("VALIDATION_ERROR", "Consent is required before submitting an enquiry.");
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

  async findDuplicates({ email, phone, excludeId }) {
    const targetEmail = normEmail(email);
    const targetPhone = normPhone(phone);
    if (!targetEmail && !targetPhone) return [];
    return clone(
      contactsStore.filter((c) => {
        if (excludeId && c.id === excludeId) return false;
        const emailMatch = Boolean(targetEmail && normEmail(c.email) === targetEmail);
        const phoneMatch = Boolean(targetPhone && targetPhone.length >= 6 && normPhone(c.phone) === targetPhone);
        return emailMatch || phoneMatch;
      }),
    );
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
    contactsStore[idx] = { ...contactsStore[idx], ...parsed.data, updatedAt: new Date().toISOString() };
    return okResult(clone(contactsStore[idx]));
  },

  async exportCsv(query = {}) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to export contacts.");
    }
    const rows = filterContacts(query);
    const csv = buildCsvString([
      ["Name", "Designation", "Company", "Email", "Phone", "City", "Tags", "Source", "Saved At"],
      ...rows.map((c) => [
        c.name,
        c.designation ?? "",
        c.company ?? "",
        c.email ?? "",
        c.phone ?? "",
        c.city ?? "",
        c.tags.join("; "),
        c.source,
        c.savedAt,
      ]),
    ]);
    return okResult({ csv, filename: "contacts-export.csv", count: rows.length });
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
