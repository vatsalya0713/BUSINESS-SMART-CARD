import type { Lead, SavedContact } from "@/types";
import { MOCK_CONTACTS, MOCK_LEADS } from "@/mocks/leads";

import type { ContactService, LeadService } from "../contracts";

const clone = <T,>(v: T): T => structuredClone(v);

let leadsStore: Lead[] = clone(MOCK_LEADS);
let contactsStore: SavedContact[] = clone(MOCK_CONTACTS);

export const mockLeadService: LeadService = {
  async list(query = {}) {
    const { search, status = "all", source = "all", cardId = "all" } = query;
    const q = search?.trim().toLowerCase();
    return clone(
      leadsStore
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
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async updateStatus(id, status) {
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return { ok: false, error: "Lead not found" };
    leadsStore[idx] = { ...leadsStore[idx], status };
    return { ok: true, data: clone(leadsStore[idx]) };
  },

  async addNote(id, body, author = "Aditi Sharma") {
    const idx = leadsStore.findIndex((l) => l.id === id);
    if (idx === -1) return { ok: false, error: "Lead not found" };
    const note = {
      id: `ln_${Date.now()}`,
      body: body.trim(),
      author,
      createdAt: new Date().toISOString(),
    };
    leadsStore[idx] = { ...leadsStore[idx], notes: [note, ...leadsStore[idx].notes] };
    return { ok: true, data: clone(leadsStore[idx]) };
  },

  async remove(id) {
    leadsStore = leadsStore.filter((l) => l.id !== id);
    return { ok: true, data: null };
  },
};

export const mockContactService: ContactService = {
  async list(query = {}) {
    const { search, source = "all", tag = "all" } = query;
    const q = search?.trim().toLowerCase();
    return clone(
      contactsStore
        .filter((c) => source === "all" || c.source === source)
        .filter((c) => tag === "all" || c.tags.includes(tag))
        .filter(
          (c) =>
            !q ||
            c.name.toLowerCase().includes(q) ||
            (c.company?.toLowerCase().includes(q) ?? false) ||
            (c.email?.toLowerCase().includes(q) ?? false),
        )
        .sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    );
  },

  async create(input) {
    const item: SavedContact = {
      ...input,
      id: `ct_${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    contactsStore = [item, ...contactsStore];
    return { ok: true, data: clone(item) };
  },

  async remove(id) {
    contactsStore = contactsStore.filter((c) => c.id !== id);
    return { ok: true, data: null };
  },
};
