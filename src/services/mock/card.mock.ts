import type { BusinessCard } from "@/types";
import { MOCK_CARDS } from "@/mocks/cards";
import { DEMO_NOW, slugify } from "@/lib/format";

import type { CardService } from "../contracts";

/**
 * In-memory card service (Phase 1).
 * Mutations live only for the lifetime of the current JS process / browser tab.
 * They are NOT persisted and reset on reload or server restart.
 */
let store: BusinessCard[] = structuredClone(MOCK_CARDS);

const clone = <T,>(v: T): T => structuredClone(v);
const now = () => new Date().toISOString();

export const mockCardService: CardService = {
  async list({ ownerId, search, status = "all" }) {
    const q = search?.trim().toLowerCase();
    return clone(
      store
        .filter((c) => c.ownerId === ownerId)
        .filter((c) => status === "all" || c.status === status)
        .filter(
          (c) =>
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.profile.fullName.toLowerCase().includes(q) ||
            c.business.companyName.toLowerCase().includes(q),
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  },

  async getById(id) {
    const card = store.find((c) => c.id === id);
    return card ? clone(card) : null;
  },

  async getPublishedBySlug(slug) {
    const card = store.find((c) => c.slug === slug && c.status === "published" && c.visibility !== "private");
    return card ? clone(card) : null;
  },

  async listPublishedSlugs() {
    return store.filter((c) => c.status === "published" && c.visibility === "public").map((c) => c.slug);
  },

  async create(input) {
    const id = `card_${Math.random().toString(36).slice(2, 10)}`;
    const card: BusinessCard = {
      ...input,
      id,
      slug: input.slug || slugify(input.profile.fullName) || id,
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: now(),
      updatedAt: now(),
    };
    store = [card, ...store];
    return { ok: true, data: clone(card) };
  },

  async update(id, patch) {
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return { ok: false, error: "Card not found" };
    store[idx] = { ...store[idx], ...patch, id, updatedAt: now() };
    return { ok: true, data: clone(store[idx]) };
  },

  async duplicate(id) {
    const src = store.find((c) => c.id === id);
    if (!src) return { ok: false, error: "Card not found" };
    const copy: BusinessCard = {
      ...clone(src),
      id: `card_${Math.random().toString(36).slice(2, 10)}`,
      slug: `${src.slug}-copy`,
      name: `${src.name} (Copy)`,
      status: "draft",
      publishedAt: undefined,
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: now(),
      updatedAt: now(),
    };
    store = [copy, ...store];
    return { ok: true, data: clone(copy) };
  },

  async setStatus(id, status) {
    return this.update(id, { status, ...(status === "published" ? { publishedAt: DEMO_NOW.toISOString() } : {}) });
  },

  async remove(id) {
    store = store.filter((c) => c.id !== id);
    return { ok: true, data: null };
  },

  async isSlugAvailable(slug) {
    return !store.some((c) => c.slug === slug);
  },
};
