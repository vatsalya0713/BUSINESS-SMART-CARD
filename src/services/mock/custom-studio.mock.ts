import { buildSections } from "@/config/card-defaults";
import {
  createBlankDesignDocument,
  designDocumentToThemeOverrides,
  sanitizeDesignForReusableTemplate,
} from "@/lib/custom-studio/defaults";
import { slugify } from "@/lib/format";
import {
  applyCustomTemplateSchema,
  cardDesignDocumentSchema,
  saveCustomTemplateSchema,
  updateCustomTemplateSchema,
} from "@/lib/validations/custom-studio.schema";
import type {
  CustomStudioService,
  SaveCustomTemplateInput,
  UpdateCustomTemplateInput,
} from "@/services/contracts/custom-studio.contract";
import { errResult, okResult } from "@/services/errors";
import type { CustomCardTemplate } from "@/types";

import { DEMO_USER_ID } from "@/mocks/cards";
import { DEMO_ORGANIZATION } from "@/mocks/users";

import { mockCardService } from "./card.mock";
import { mockSessionService } from "./session.mock";

const MOCK_STORAGE_KEY = "bsc_mock_custom_templates_v1";

const seedDesign = createBlankDesignDocument({
  designName: "Obsidian Atelier Executive",
  category: "luxury",
  surfaceMode: "obsidian",
});

const seedOrgDesign = createBlankDesignDocument({
  designName: "Northstar Corporate Navy",
  category: "corporate",
  surfaceMode: "navy",
});

const INITIAL_MOCK_CUSTOM_TEMPLATES: CustomCardTemplate[] = [
  {
    id: "ctpl_obsidian_01",
    ownerType: "individual",
    ownerUserId: DEMO_USER_ID,
    createdByUserId: DEMO_USER_ID,
    name: "Obsidian Atelier Executive",
    description: "Matte-black & champagne-gold declarative executive template.",
    category: "luxury",
    visibility: "private",
    status: "active",
    version: 1,
    schemaVersion: 1,
    baseRendererKey: seedDesign.baseTemplateId,
    designConfig: seedDesign,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-08T14:30:00.000Z",
  },
  {
    id: "ctpl_northstar_org_01",
    ownerType: "organization",
    organizationId: DEMO_ORGANIZATION.id,
    createdByUserId: DEMO_USER_ID,
    name: "Northstar Corporate Navy",
    description: "Shared organization template with silver bevel and corporate crest.",
    category: "corporate",
    visibility: "organization",
    status: "active",
    version: 1,
    schemaVersion: 1,
    baseRendererKey: seedOrgDesign.baseTemplateId,
    designConfig: seedOrgDesign,
    createdAt: "2026-12-02T10:00:00.000Z",
    updatedAt: "2026-12-07T16:15:00.000Z",
  },
];

let customTemplatesStore: CustomCardTemplate[] = structuredClone(INITIAL_MOCK_CUSTOM_TEMPLATES);

function syncFromBrowserStorage(): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as CustomCardTemplate[];
    if (Array.isArray(parsed)) {
      customTemplatesStore = parsed;
    }
  } catch {
    // Ignore corrupt local demo state
  }
}

function writeToBrowserStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(customTemplatesStore));
  } catch {
    // Ignore storage quota errors in mock demo mode
  }
}

export const mockCustomStudioService: CustomStudioService = {
  async getAIStatus() {
    return {
      configured: false,
      provider: "none",
      model: null,
      message:
        "AI provider is evaluated on the server. Add OPENAI_API_KEY or GEMINI_API_KEY on the server to enable prompt generation, or build templates manually via Start from Blank.",
    };
  },

  async generateDesign() {
    return errResult(
      "NOT_IMPLEMENTED",
      "Real AI generation requires a configured server-side AI key (OPENAI_API_KEY or GEMINI_API_KEY). Use 'Start from Blank' to create and save custom templates right away.",
    );
  },

  async createVariation() {
    return errResult(
      "NOT_IMPLEMENTED",
      "AI variation requires a configured server-side AI key (OPENAI_API_KEY or GEMINI_API_KEY).",
    );
  },

  async validateDesign(design) {
    const parsed = cardDesignDocumentSchema.safeParse(design);
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid custom card design structure.",
      );
    }
    return okResult(parsed.data);
  },

  async listMyTemplates(query = {}) {
    syncFromBrowserStorage();
    const ctx = await mockSessionService.getCurrentContext();
    const uid = ctx?.user.id ?? DEMO_USER_ID;
    const orgIds = new Set((ctx?.memberships ?? []).map((m) => m.organizationId));
    const q = query.search?.trim().toLowerCase();

    return customTemplatesStore
      .filter((t) =>
        t.ownerType === "individual"
          ? t.ownerUserId === uid
          : Boolean(t.organizationId && orgIds.has(t.organizationId)),
      )
      .filter((t) => !query.ownerType || query.ownerType === "all" || t.ownerType === query.ownerType)
      .filter((t) => !query.organizationId || t.organizationId === query.organizationId)
      .filter((t) => !query.category || query.category === "all" || t.category === query.category)
      .filter((t) => !query.status || query.status === "all" || t.status === query.status)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((t) => structuredClone(t));
  },

  async getCustomTemplate(id) {
    const list = await this.listMyTemplates({ status: "all" });
    return list.find((t) => t.id === id) ?? null;
  },

  async saveCustomTemplate(input: SaveCustomTemplateInput) {
    const parsed = saveCustomTemplateSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid template details.");
    }
    const ctx = await mockSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to save custom templates.");

    if (parsed.data.ownerType === "organization") {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === parsed.data.organizationId && m.status === "active",
      );
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Insufficient organization permissions to save organization templates.");
      }
    }

    const sanitizedDesign = sanitizeDesignForReusableTemplate(
      parsed.data.designConfig,
      Boolean(parsed.data.includeSampleContent),
    );
    const now = new Date().toISOString();
    const record: CustomCardTemplate = {
      id: `ctpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerType: parsed.data.ownerType,
      ownerUserId: parsed.data.ownerType === "individual" ? ctx.user.id : undefined,
      organizationId: parsed.data.ownerType === "organization" ? parsed.data.organizationId : undefined,
      createdByUserId: ctx.user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      category: parsed.data.category,
      visibility: parsed.data.visibility,
      status: "active",
      version: 1,
      schemaVersion: sanitizedDesign.schemaVersion,
      baseRendererKey: sanitizedDesign.baseTemplateId,
      designConfig: sanitizedDesign,
      sourcePrompt: parsed.data.sourcePrompt,
      createdAt: now,
      updatedAt: now,
    };

    syncFromBrowserStorage();
    customTemplatesStore.unshift(structuredClone(record));
    writeToBrowserStorage();
    return okResult(structuredClone(record));
  },

  async updateCustomTemplate(id: string, patch: UpdateCustomTemplateInput) {
    const parsed = updateCustomTemplateSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid template update.");
    }
    syncFromBrowserStorage();
    const existing = customTemplatesStore.find((t) => t.id === id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found.");

    const now = new Date().toISOString();
    const next: CustomCardTemplate = {
      ...existing,
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.category ? { category: parsed.data.category } : {}),
      ...(parsed.data.designConfig
        ? {
            designConfig: parsed.data.designConfig,
            baseRendererKey: parsed.data.designConfig.baseTemplateId,
            version: existing.version + 1,
          }
        : {}),
      ...(parsed.data.status
        ? {
            status: parsed.data.status,
            archivedAt: parsed.data.status === "archived" ? now : undefined,
          }
        : {}),
      updatedAt: now,
    };

    customTemplatesStore = customTemplatesStore.map((t) => (t.id === id ? next : t));
    writeToBrowserStorage();
    return okResult(structuredClone(next));
  },

  async duplicateCustomTemplate(id: string) {
    const existing = await this.getCustomTemplate(id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found.");

    const now = new Date().toISOString();
    const copy: CustomCardTemplate = {
      ...structuredClone(existing),
      id: `ctpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${existing.name} (Copy)`,
      version: 1,
      status: "active",
      archivedAt: undefined,
      createdAt: now,
      updatedAt: now,
    };
    customTemplatesStore.unshift(copy);
    writeToBrowserStorage();
    return okResult(structuredClone(copy));
  },

  async archiveCustomTemplate(id: string) {
    return this.updateCustomTemplate(id, { status: "archived" });
  },

  async deleteCustomTemplate(id: string) {
    syncFromBrowserStorage();
    const existing = await this.getCustomTemplate(id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found.");
    customTemplatesStore = customTemplatesStore.filter((t) => t.id !== id);
    writeToBrowserStorage();
    return okResult(null);
  },

  async applyTemplateToNewCard(input) {
    const parsed = applyCustomTemplateSchema.safeParse({
      ...input,
      slug: slugify(input.slug),
    });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid card application details.");
    }
    const template = await this.getCustomTemplate(parsed.data.customTemplateId);
    if (!template) {
      return errResult("NOT_FOUND", "Custom template not found or not accessible.");
    }
    const ctx = await mockSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to apply templates.");

    const ownershipType = parsed.data.ownershipType ?? "individual";
    const clonedDesign = structuredClone(template.designConfig);
    const theme = designDocumentToThemeOverrides(clonedDesign, template.id);

    return mockCardService.create({
      slug: parsed.data.slug,
      name: parsed.data.cardName,
      ownershipType,
      ownerId: ctx.user.id,
      organizationId: ownershipType === "organization" ? parsed.data.organizationId : undefined,
      templateId: template.baseRendererKey || clonedDesign.baseTemplateId,
      templateVersion: "1.0.0",
      status: "draft",
      visibility: "public",
      accountType: ownershipType,
      profile: {
        fullName: parsed.data.fullName,
        designation: parsed.data.designation ?? "",
        bio: template.description || "Created from Custom Card Studio.",
      },
      business: {
        companyName: parsed.data.companyName ?? "",
        category: "consultant",
      },
      contact: {
        phone: parsed.data.phone,
        whatsapp: parsed.data.phone,
        email: parsed.data.email,
        website: parsed.data.website,
        address: parsed.data.address,
      },
      socials: [],
      sections: buildSections(["about", "contact", "social", "services", "enquiry"]),
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme,
    });
  },
};
