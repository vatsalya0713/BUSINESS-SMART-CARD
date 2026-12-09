import { isValidEmail, normalisePhone } from "@/lib/safe-url";
import { DEMO_USER } from "@/mocks/users";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";

import type { EnquiryService, SessionService, TemplateService } from "../contracts";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mockTemplateService: TemplateService = {
  async list(query = {}) {
    const { search, category = "all", tier = "all", sort = "popular" } = query;
    const q = search?.trim().toLowerCase();
    const items = TEMPLATE_REGISTRY.filter((t) => t.status === "published")
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => tier === "all" || t.tier === tier)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.category.includes(q) ||
          t.preview.tags.some((tag) => tag.toLowerCase().includes(q)),
      );
    return [...items].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : sort === "newest" ? b.createdAt.localeCompare(a.createdAt) : b.popularity - a.popularity,
    );
  },
  async getBySlug(slug) {
    return TEMPLATE_REGISTRY.find((t) => t.slug === slug) ?? null;
  },
  async getById(id) {
    return TEMPLATE_REGISTRY.find((t) => t.id === id) ?? null;
  },
};

export const mockEnquiryService: EnquiryService = {
  async submit(input) {
    await delay(700);
    if (!input.name.trim() || !input.message.trim()) return { ok: false, error: "Name and message are required." };
    if (input.email && !isValidEmail(input.email)) return { ok: false, error: "Please enter a valid email address." };
    if (input.phone && !normalisePhone(input.phone)) return { ok: false, error: "Please enter a valid phone number." };
    // Phase 1: nothing is stored. Phase 2 will insert into the leads table.
    return { ok: true, data: { id: `lead_demo_${Date.now()}`, createdAt: new Date().toISOString() } };
  },
};

export const mockSessionService: SessionService = {
  async getCurrentUser() {
    return structuredClone(DEMO_USER);
  },
};
