import "server-only";

import { buildSections } from "@/config/card-defaults";
import {
  designDocumentToThemeOverrides,
  sanitizeDesignForReusableTemplate,
} from "@/lib/custom-studio/defaults";
import { slugify } from "@/lib/format";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/types";
import {
  applyCustomTemplateSchema,
  cardDesignDocumentSchema,
  saveCustomTemplateSchema,
  updateCustomTemplateSchema,
} from "@/lib/validations/custom-studio.schema";
import { getCardDesignAIStatus } from "@/services/ai/card-design-ai-provider";
import {
  CardDesignGenerationService,
  CardDesignVariationService,
} from "@/services/ai/card-design-generation-service";
import type {
  CustomStudioService,
  SaveCustomTemplateInput,
  UpdateCustomTemplateInput,
} from "@/services/contracts/custom-studio.contract";
import { errResult, okResult } from "@/services/errors";
import type { CustomCardTemplate, StudioCategory } from "@/types";

import { supabaseServerCardService } from "./card.supabase";
import { supabaseServerSessionService } from "./session.supabase";

type CustomTemplateRow = Database["public"]["Tables"]["custom_card_templates"]["Row"];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function rowToCustomTemplate(row: CustomTemplateRow): CustomCardTemplate {
  const parsed = cardDesignDocumentSchema.safeParse(row.design_config);
  if (!parsed.success) {
    throw new Error(`Invalid stored design_config on custom template ${row.id}`);
  }
  return {
    id: row.id,
    ownerType: row.owner_type,
    ownerUserId: row.owner_user_id ?? undefined,
    organizationId: row.organization_id ?? undefined,
    createdByUserId: row.created_by_user_id,
    name: row.name,
    description: row.description,
    category: row.category as StudioCategory,
    visibility: row.visibility,
    status: row.status,
    version: row.version,
    schemaVersion: row.schema_version,
    baseRendererKey: row.base_renderer_key,
    designConfig: parsed.data,
    previewStoragePath: row.preview_storage_path ?? undefined,
    sourcePrompt: row.source_prompt ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at ?? undefined,
  };
}

export const supabaseServerCustomStudioService: CustomStudioService = {
  async getAIStatus() {
    return getCardDesignAIStatus();
  },

  async generateDesign(input) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) {
      return errResult("UNAUTHENTICATED", "Sign in to generate custom designs with AI.");
    }
    const service = new CardDesignGenerationService();
    return service.generateDesign({
      userId: ctx.user.id,
      prompt: input.prompt,
      preferences: input.preferences,
    });
  },

  async createVariation(input) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) {
      return errResult("UNAUTHENTICATED", "Sign in to create AI design variations.");
    }
    const service = new CardDesignVariationService();
    return service.createVariation({
      userId: ctx.user.id,
      baseDesign: input.baseDesign,
      instruction: input.instruction,
    });
  },

  async validateDesign(design) {
    const parsed = cardDesignDocumentSchema.safeParse(design);
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid card design configuration.",
      );
    }
    return okResult(parsed.data);
  },

  async listMyTemplates(query = {}) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return [];

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("custom_card_templates")
      .select("*")
      .order("updated_at", { ascending: false });

    if (query.ownerType && query.ownerType !== "all") {
      dbQuery.eq("owner_type", query.ownerType);
    }
    if (query.organizationId && UUID_REGEX.test(query.organizationId)) {
      dbQuery.eq("organization_id", query.organizationId);
    }
    if (query.category && query.category !== "all") {
      dbQuery.eq("category", query.category);
    }
    if (query.status && query.status !== "all") {
      dbQuery.eq("status", query.status);
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];

    const search = query.search?.trim().toLowerCase();
    const results: CustomCardTemplate[] = [];
    for (const row of data) {
      try {
        const mapped = rowToCustomTemplate(row);
        if (
          search &&
          !mapped.name.toLowerCase().includes(search) &&
          !mapped.description.toLowerCase().includes(search) &&
          !mapped.category.toLowerCase().includes(search)
        ) {
          continue;
        }
        results.push(mapped);
      } catch {
        // Skip malformed stored row safely without crashing user gallery
      }
    }
    return results;
  },

  async getCustomTemplate(id: string) {
    if (!UUID_REGEX.test(id)) return null;
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return null;

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("custom_card_templates")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    try {
      return rowToCustomTemplate(data);
    } catch {
      return null;
    }
  },

  async saveCustomTemplate(input: SaveCustomTemplateInput) {
    const parsed = saveCustomTemplateSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid custom template.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to save custom templates.");

    if (parsed.data.ownerType === "organization") {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === parsed.data.organizationId && m.status === "active",
      );
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult(
          "FORBIDDEN",
          "You do not have permission to save templates in this organization.",
        );
      }
    }

    const cleanConfig = sanitizeDesignForReusableTemplate(
      parsed.data.designConfig,
      Boolean(parsed.data.includeSampleContent),
    );

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("custom_card_templates")
      .insert({
        owner_type: parsed.data.ownerType,
        owner_user_id: parsed.data.ownerType === "individual" ? ctx.user.id : null,
        organization_id: parsed.data.ownerType === "organization" ? parsed.data.organizationId ?? null : null,
        created_by_user_id: ctx.user.id,
        name: parsed.data.name,
        description: parsed.data.description,
        category: parsed.data.category,
        visibility: parsed.data.visibility,
        status: "active",
        version: 1,
        schema_version: cleanConfig.schemaVersion,
        base_renderer_key: cleanConfig.baseTemplateId,
        design_config: cleanConfig as unknown as Json,
        source_prompt: parsed.data.sourcePrompt ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return errResult(
        "FORBIDDEN",
        "Unable to save custom template. Ensure migration 0010 is applied and you have required permissions.",
      );
    }

    return okResult(rowToCustomTemplate(data));
  },

  async updateCustomTemplate(id: string, patch: UpdateCustomTemplateInput) {
    if (!UUID_REGEX.test(id)) return errResult("VALIDATION_ERROR", "Invalid template ID.");
    const parsed = updateCustomTemplateSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid update payload.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to update custom templates.");

    const existing = await this.getCustomTemplate(id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found or access denied.");

    if (existing.ownerType === "organization" && existing.organizationId) {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === existing.organizationId && m.status === "active",
      );
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Insufficient permissions to edit this organization template.");
      }
    }

    const now = new Date().toISOString();
    const updatePayload: Database["public"]["Tables"]["custom_card_templates"]["Update"] = {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.designConfig !== undefined
        ? {
            design_config: parsed.data.designConfig as unknown as Json,
            base_renderer_key: parsed.data.designConfig.baseTemplateId,
            version: existing.version + 1,
          }
        : {}),
      ...(parsed.data.status !== undefined
        ? {
            status: parsed.data.status,
            archived_at: parsed.data.status === "archived" ? now : null,
          }
        : {}),
      updated_at: now,
    };

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("custom_card_templates")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return errResult("FORBIDDEN", "Unable to update custom template.");
    }

    return okResult(rowToCustomTemplate(data));
  },

  async duplicateCustomTemplate(id: string) {
    const existing = await this.getCustomTemplate(id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found or access denied.");

    return this.saveCustomTemplate({
      name: `${existing.name} (Copy)`,
      description: existing.description,
      category: existing.category,
      ownerType: existing.ownerType,
      organizationId: existing.organizationId,
      visibility: existing.visibility,
      includeSampleContent: true,
      sourcePrompt: existing.sourcePrompt,
      designConfig: existing.designConfig,
    });
  },

  async archiveCustomTemplate(id: string) {
    return this.updateCustomTemplate(id, { status: "archived" });
  },

  async deleteCustomTemplate(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("VALIDATION_ERROR", "Invalid template ID.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to delete custom templates.");

    const existing = await this.getCustomTemplate(id);
    if (!existing) return errResult("NOT_FOUND", "Custom template not found.");

    if (existing.ownerType === "organization" && existing.organizationId) {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === existing.organizationId && m.status === "active",
      );
      if (!mem || !["owner", "admin"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Only organization owners and admins can delete organization templates.");
      }
    }

    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.from("custom_card_templates").delete().eq("id", id);
    if (error) return errResult("FORBIDDEN", "Unable to delete custom template.");
    return okResult(null);
  },

  async applyTemplateToNewCard(input) {
    const parsed = applyCustomTemplateSchema.safeParse({
      ...input,
      slug: slugify(input.slug),
    });
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid details for creating card from template.",
      );
    }

    const template = await this.getCustomTemplate(parsed.data.customTemplateId);
    if (!template) {
      return errResult("NOT_FOUND", "Saved custom template was not found or is not accessible.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to create a card.");

    const ownershipType = parsed.data.ownershipType ?? "individual";
    const clonedDesign = structuredClone(template.designConfig);
    const theme = designDocumentToThemeOverrides(clonedDesign, template.id);

    return supabaseServerCardService.create({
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
        bio: template.description || "Digital identity crafted in AI Custom Card Studio.",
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
