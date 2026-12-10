import "server-only";

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { slugify } from "@/lib/format";
import { getSupabasePublicClient, getSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import {
  cardCreateSchema,
  cardDraftPatchSchema,
  cardListQuerySchema,
  slugSchema,
  validatePublishableDraft,
} from "@/lib/validations";
import type { CardDraftPatch, CardService } from "@/services/contracts/card.contract";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type {
  BusinessCard,
  CardDraft,
  CardPublicView,
  PublishedCardSnapshot,
  SlugResolution,
} from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface StoredCardPayload {
  profile: BusinessCard["profile"];
  business: BusinessCard["business"];
  contact: BusinessCard["contact"];
  socials: BusinessCard["socials"];
  sections: BusinessCard["sections"];
  services: BusinessCard["services"];
  products: BusinessCard["products"];
  gallery: BusinessCard["gallery"];
  portfolio: BusinessCard["portfolio"];
  testimonials: BusinessCard["testimonials"];
  hours: BusinessCard["hours"];
  theme: BusinessCard["theme"];
}

function emptyPayload(name = "User"): StoredCardPayload {
  return {
    profile: { fullName: name, designation: "", bio: "" },
    business: { companyName: "", category: "other" },
    contact: {},
    socials: [],
    sections: [{ id: "sec_about", type: "about", visible: true }],
    services: [],
    products: [],
    gallery: [],
    portfolio: [],
    testimonials: [],
    hours: [],
    theme: {},
  };
}

function coercePayload(json: Json | undefined, fallbackName = ""): StoredCardPayload {
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return emptyPayload(fallbackName);
  }
  const obj = json as Partial<StoredCardPayload>;
  const base = emptyPayload(fallbackName);
  return {
    profile: obj.profile ?? base.profile,
    business: obj.business ?? base.business,
    contact: obj.contact ?? base.contact,
    socials: obj.socials ?? base.socials,
    sections: obj.sections ?? base.sections,
    services: obj.services ?? base.services,
    products: obj.products ?? base.products,
    gallery: obj.gallery ?? base.gallery,
    portfolio: obj.portfolio ?? base.portfolio,
    testimonials: obj.testimonials ?? base.testimonials,
    hours: obj.hours ?? base.hours,
    theme: obj.theme ?? base.theme,
  };
}

function rowToBusinessCard(
  row: {
    id: string;
    slug: string;
    ownership_type: "individual" | "organization";
    owner_user_id: string | null;
    organization_id: string | null;
    assigned_member_id: string | null;
    name: string;
    template_id: string;
    template_version: string;
    status: BusinessCard["status"];
    visibility: BusinessCard["visibility"];
    account_type: BusinessCard["accountType"];
    created_at: string;
    updated_at: string;
    published_at: string | null;
  },
  draftRow?: { revision: number; content: Json } | null,
): BusinessCard {
  const payload = coercePayload(draftRow?.content, row.name);
  return {
    id: row.id,
    slug: row.slug,
    ownershipType: row.ownership_type,
    ownerId: row.owner_user_id ?? "",
    organizationId: row.organization_id ?? undefined,
    assignedMemberId: row.assigned_member_id ?? undefined,
    name: row.name,
    templateId: row.template_id,
    templateVersion: row.template_version,
    revision: draftRow?.revision ?? 1,
    status: row.status,
    visibility: row.visibility,
    accountType: row.account_type,
    ...payload,
    stats: { views: 0, scans: 0, leads: 0, saves: 0 },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? undefined,
  };
}

function isKnownPublishedTemplate(templateId: string): boolean {
  const found = TEMPLATE_REGISTRY.find((t) => t.id === templateId);
  return Boolean(found && found.status === "published");
}

function pickDraftPatch(patch: Partial<BusinessCard>): CardDraftPatch {
  return {
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
    ...(patch.templateId !== undefined ? { templateId: patch.templateId } : {}),
    ...(patch.templateVersion !== undefined ? { templateVersion: patch.templateVersion } : {}),
    ...(patch.visibility !== undefined ? { visibility: patch.visibility } : {}),
    ...(patch.profile !== undefined ? { profile: patch.profile } : {}),
    ...(patch.business !== undefined ? { business: patch.business } : {}),
    ...(patch.contact !== undefined ? { contact: patch.contact } : {}),
    ...(patch.sections !== undefined ? { sections: patch.sections } : {}),
    ...(patch.socials !== undefined ? { socials: patch.socials } : {}),
    ...(patch.services !== undefined ? { services: patch.services } : {}),
    ...(patch.products !== undefined ? { products: patch.products } : {}),
    ...(patch.gallery !== undefined ? { gallery: patch.gallery } : {}),
    ...(patch.portfolio !== undefined ? { portfolio: patch.portfolio } : {}),
    ...(patch.testimonials !== undefined ? { testimonials: patch.testimonials } : {}),
    ...(patch.hours !== undefined ? { hours: patch.hours } : {}),
    ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
  };
}

export const supabaseServerCardService = {
  async list(query = {}): Promise<BusinessCard[]> {
    const parsedQuery = cardListQuerySchema.safeParse(query);
    const qInput = parsedQuery.success ? parsedQuery.data : {};

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("business_cards")
      .select("*")
      .order("updated_at", { ascending: false });

    if (qInput.scope === "personal") {
      dbQuery.eq("ownership_type", "individual");
    } else if (qInput.scope === "organization") {
      dbQuery.eq("ownership_type", "organization");
    }
    if (qInput.organizationId && UUID_REGEX.test(qInput.organizationId)) {
      dbQuery.eq("organization_id", qInput.organizationId);
    }
    if (qInput.status && qInput.status !== "all") {
      dbQuery.eq("status", qInput.status);
    }
    if (qInput.visibility) {
      dbQuery.eq("visibility", qInput.visibility);
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];

    const cardIds = data.map((c) => c.id);
    const { data: drafts } = cardIds.length
      ? await supabase.from("card_drafts").select("card_id, revision, content").in("card_id", cardIds)
      : { data: [] };

    const draftById = new Map((drafts ?? []).map((d) => [d.card_id, d]));
    let cards = data.map((row) => rowToBusinessCard(row, draftById.get(row.id)));

    const search = qInput.search?.trim().toLowerCase();
    if (search) {
      cards = cards.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.slug.toLowerCase().includes(search) ||
          c.profile.fullName.toLowerCase().includes(search) ||
          c.business.companyName.toLowerCase().includes(search),
      );
    }

    return cards;
  },

  async listPaginated(query = {}): Promise<PaginatedResult<BusinessCard>> {
    const limit = Math.min(100, Math.max(1, query.limit ?? 24));
    const offset = query.cursor && /^\d+$/.test(query.cursor) ? Number.parseInt(query.cursor, 10) : 0;

    const all = await this.list(query);
    const slice = all.slice(offset, offset + limit);
    const hasMore = offset + limit < all.length;

    return {
      items: slice,
      nextCursor: hasMore ? String(offset + limit) : null,
      hasMore,
      total: all.length,
    };
  },

  async getById(id: string): Promise<BusinessCard | null> {
    if (!UUID_REGEX.test(id)) return null;
    const supabase = await getSupabaseServerClient();
    const [{ data: card }, { data: draft }] = await Promise.all([
      supabase.from("business_cards").select("*").eq("id", id).maybeSingle(),
      supabase.from("card_drafts").select("revision, content").eq("card_id", id).maybeSingle(),
    ]);
    if (!card) return null;
    return rowToBusinessCard(card, draft);
  },

  async getDraft(cardId: string): Promise<CardDraft | null> {
    if (!UUID_REGEX.test(cardId)) return null;
    const supabase = await getSupabaseServerClient();
    const [{ data: card }, { data: draft }] = await Promise.all([
      supabase
        .from("business_cards")
        .select("name, template_id, template_version, updated_at")
        .eq("id", cardId)
        .maybeSingle(),
      supabase.from("card_drafts").select("*").eq("card_id", cardId).maybeSingle(),
    ]);
    if (!card || !draft) return null;
    const payload = coercePayload(draft.content, card.name);
    return {
      cardId,
      revision: draft.revision,
      name: card.name,
      templateId: draft.template_id,
      templateVersion: draft.template_version,
      ...payload,
      updatedAt: draft.updated_at,
    };
  },

  async create(input) {
    const normalizedInput = {
      ...input,
      slug: slugify(input.slug),
    };
    const parsed = cardCreateSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid card details.");
    }

    if (!isKnownPublishedTemplate(parsed.data.templateId)) {
      return errResult("VALIDATION_ERROR", "Selected template is unavailable or invalid.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to create a business card.");

    const ownershipType =
      parsed.data.ownershipType ?? (parsed.data.organizationId ? "organization" : "individual");

    if (ownershipType === "organization") {
      if (!parsed.data.organizationId || !UUID_REGEX.test(parsed.data.organizationId)) {
        return errResult("VALIDATION_ERROR", "Select a valid organization for organization cards.");
      }
      const orgMem = ctx.memberships.find(
        (m) => m.organizationId === parsed.data.organizationId && m.status === "active",
      );
      if (!orgMem || !["owner", "admin", "manager", "editor"].includes(orgMem.role)) {
        return errResult("FORBIDDEN", "Insufficient organization permissions to create cards.");
      }
      if (parsed.data.assignedMemberId && !UUID_REGEX.test(parsed.data.assignedMemberId)) {
        return errResult("VALIDATION_ERROR", "Invalid assigned organization member.");
      }
    } else if (ctx.entitlements.cards !== "unlimited") {
      const existingPersonal = await this.list({ scope: "personal" });
      const activeCount = existingPersonal.filter((c) => c.status !== "archived").length;
      if (activeCount >= ctx.entitlements.cards) {
        return errResult(
          "QUOTA_EXCEEDED",
          `Your current plan allows up to ${ctx.entitlements.cards} active personal card(s).`,
        );
      }
    }

    const tpl = TEMPLATE_REGISTRY.find((t) => t.id === parsed.data.templateId);
    const resolvedVersion = parsed.data.templateVersion ?? tpl?.version ?? "1.0.0";

    const payload: StoredCardPayload = {
      profile: parsed.data.profile,
      business: parsed.data.business,
      contact: parsed.data.contact,
      socials: input.socials ?? [],
      sections: input.sections ?? [{ id: "sec_about", type: "about", visible: true }],
      services: input.services ?? [],
      products: input.products ?? [],
      gallery: input.gallery ?? [],
      portfolio: input.portfolio ?? [],
      testimonials: input.testimonials ?? [],
      hours: input.hours ?? [],
      theme: parsed.data.theme,
    };

    const supabase = await getSupabaseServerClient();
    let createdCardId: string | null = null;

    // Prefer atomic creation RPC from migration 0008
    const { data: rpcCardId, error: rpcErr } = await supabase.rpc("create_card_with_draft", {
      p_slug: parsed.data.slug,
      p_ownership_type: ownershipType,
      p_organization_id: ownershipType === "organization" ? parsed.data.organizationId ?? null : null,
      p_assigned_member_id: ownershipType === "organization" ? parsed.data.assignedMemberId ?? null : null,
      p_name: parsed.data.name,
      p_template_id: parsed.data.templateId,
      p_template_version: resolvedVersion,
      p_visibility: parsed.data.visibility,
      p_content: payload as unknown as Json,
    });

    if (!rpcErr && rpcCardId) {
      createdCardId = rpcCardId;
    } else if (rpcErr?.code === "42883" || rpcErr?.message?.includes("does not exist")) {
      // Fallback ONLY when migration 0008 is not yet pushed on hosted Postgres
      const { data: created, error: insErr } = await supabase
        .from("business_cards")
        .insert({
          slug: parsed.data.slug,
          ownership_type: ownershipType,
          owner_user_id: ownershipType === "individual" ? ctx.user.id : null,
          organization_id: ownershipType === "organization" ? parsed.data.organizationId ?? null : null,
          assigned_member_id: ownershipType === "organization" ? parsed.data.assignedMemberId ?? null : null,
          name: parsed.data.name,
          template_id: parsed.data.templateId,
          template_version: resolvedVersion,
          status: "draft",
          visibility: parsed.data.visibility,
          account_type: ownershipType,
        })
        .select("id")
        .single();

      if (insErr || !created) {
        return errResult(
          insErr?.code === "23505" ? "SLUG_ALREADY_EXISTS" : "FORBIDDEN",
          insErr?.code === "23505" ? "That profile URL is already claimed." : "Unable to create card.",
        );
      }

      const { error: draftErr } = await supabase.from("card_drafts").insert({
        card_id: created.id,
        revision: 1,
        template_id: parsed.data.templateId,
        template_version: resolvedVersion,
        content: payload as unknown as Json,
      });

      if (draftErr) {
        await supabase.from("business_cards").delete().eq("id", created.id);
        return errResult("INTERNAL_ERROR", "Unable to initialize card draft cleanly.");
      }
      createdCardId = created.id;
    } else {
      if (rpcErr?.code === "23505") {
        return errResult("SLUG_ALREADY_EXISTS", "That profile URL is already claimed.");
      }
      if (rpcErr?.code === "23514") {
        return errResult("VALIDATION_ERROR", rpcErr.message || "Invalid card attributes.");
      }
      return errResult("FORBIDDEN", "Unable to create card.");
    }

    if (input.status === "published") {
      const pubRes = await this.publish(createdCardId, 1);
      if (!pubRes.ok) {
        return errResult(
          pubRes.errorCode ?? "VALIDATION_ERROR",
          pubRes.error ?? "Card draft saved, but could not be published.",
          pubRes.details,
        );
      }
    }

    const loaded = await this.getById(createdCardId);
    if (!loaded) return errResult("INTERNAL_ERROR", "Card created but could not be reloaded.");
    return okResult(loaded);
  },

  async saveDraft(id: string, patch: Parameters<CardService["saveDraft"]>[1], expectedRevision?: number) {
    if (!UUID_REGEX.test(id)) {
      return errResult("NOT_FOUND", "Card draft not found.");
    }
    const parsed = cardDraftPatchSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid draft update.");
    }

    if (parsed.data.templateId && !isKnownPublishedTemplate(parsed.data.templateId)) {
      return errResult("VALIDATION_ERROR", "Selected template is invalid or unavailable.");
    }

    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required to save changes.");

    const existing = await this.getDraft(id);
    if (!existing) return errResult("NOT_FOUND", "Card draft not found.");

    if (expectedRevision !== undefined && existing.revision !== expectedRevision) {
      return errResult("CONFLICT", "Another update modified this draft. Reload before saving.");
    }

    let nextSlugNormalized: string | undefined;
    if (parsed.data.slug !== undefined) {
      const normalized = slugify(parsed.data.slug);
      const slugCheck = slugSchema.safeParse(normalized);
      if (!slugCheck.success) {
        return errResult("VALIDATION_ERROR", slugCheck.error.issues[0]?.message ?? "Invalid card slug.");
      }
      nextSlugNormalized = slugCheck.data;
    }

    // Apply atomic slug rename FIRST so slug collisions fail cleanly without bumping draft revision
    if (nextSlugNormalized) {
      const { data: currentCard } = await supabase
        .from("business_cards")
        .select("slug")
        .eq("id", id)
        .maybeSingle();

      if (currentCard && currentCard.slug.toLowerCase() !== nextSlugNormalized) {
        const { error: slugErr } = await supabase.rpc("update_card_slug", {
          p_card_id: id,
          p_new_slug: nextSlugNormalized,
        });
        if (slugErr) {
          if (slugErr.code === "23505") {
            return errResult("SLUG_ALREADY_EXISTS", "That profile URL is already claimed.");
          }
          if (slugErr.code === "23514") {
            return errResult("VALIDATION_ERROR", "Invalid profile URL slug format.");
          }
          return errResult("FORBIDDEN", "Permission denied while updating profile URL.");
        }
      }
    }

    const nextPayload: StoredCardPayload = {
      profile: parsed.data.profile ? { ...existing.profile, ...parsed.data.profile } : existing.profile,
      business: parsed.data.business ? { ...existing.business, ...parsed.data.business } : existing.business,
      contact: parsed.data.contact ? { ...existing.contact, ...parsed.data.contact } : existing.contact,
      socials: parsed.data.socials ?? existing.socials,
      sections: parsed.data.sections ?? existing.sections,
      services: parsed.data.services ?? existing.services,
      products: parsed.data.products ?? existing.products,
      gallery: parsed.data.gallery ?? existing.gallery,
      portfolio: parsed.data.portfolio ?? existing.portfolio,
      testimonials: parsed.data.testimonials ?? existing.testimonials,
      hours: parsed.data.hours ?? existing.hours,
      theme: parsed.data.theme ? { ...existing.theme, ...parsed.data.theme } : existing.theme,
    };

    const nextTemplateId = parsed.data.templateId ?? existing.templateId;
    const nextTemplateVer =
      parsed.data.templateVersion ??
      TEMPLATE_REGISTRY.find((t) => t.id === nextTemplateId)?.version ??
      existing.templateVersion;

    const nextRevision = existing.revision + 1;
    const { data: updatedDraft, error } = await supabase
      .from("card_drafts")
      .update({
        revision: nextRevision,
        template_id: nextTemplateId,
        template_version: nextTemplateVer,
        content: nextPayload as unknown as Json,
      })
      .eq("card_id", id)
      .eq("revision", existing.revision)
      .select("*")
      .maybeSingle();

    if (error || !updatedDraft) {
      return errResult("CONFLICT", "Draft save conflict or permission denied.");
    }

    if (parsed.data.name || parsed.data.templateId || parsed.data.visibility) {
      await supabase
        .from("business_cards")
        .update({
          ...(parsed.data.name ? { name: parsed.data.name } : {}),
          ...(parsed.data.templateId
            ? { template_id: nextTemplateId, template_version: nextTemplateVer }
            : {}),
          ...(parsed.data.visibility ? { visibility: parsed.data.visibility } : {}),
        })
        .eq("id", id);
    }

    const reloaded = await this.getDraft(id);
    if (!reloaded) return errResult("INTERNAL_ERROR", "Draft updated, but failed to reload.");
    return okResult(reloaded);
  },

  async update(id: string, patch: Partial<BusinessCard>, options?: { expectedRevision?: number }) {
    const draftPatch = pickDraftPatch(patch);
    const draftRes = await this.saveDraft(id, draftPatch, options?.expectedRevision);
    if (!draftRes.ok) {
      return errResult(
        draftRes.errorCode ?? "INTERNAL_ERROR",
        draftRes.error ?? "Update failed.",
        draftRes.details,
      );
    }
    if (patch.status === "published") {
      const pubRes = await this.publish(id, draftRes.data?.revision);
      if (!pubRes.ok) {
        return errResult(
          pubRes.errorCode ?? "FORBIDDEN",
          pubRes.error ?? "Publish failed.",
          pubRes.details,
        );
      }
    } else if (patch.status === "unpublished") {
      return this.unpublish(id);
    } else if (patch.status === "archived") {
      return this.archive(id);
    }

    const card = await this.getById(id);
    if (!card) return errResult("NOT_FOUND", "Card not found.");
    return okResult(card);
  },

  async publish(id: string, expectedRevision?: number) {
    if (!UUID_REGEX.test(id)) {
      return errResult("NOT_FOUND", "Card not found.");
    }
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required to publish.");

    const [{ data: card }, draft] = await Promise.all([
      supabase.from("business_cards").select("*").eq("id", id).maybeSingle(),
      this.getDraft(id),
    ]);
    if (!card || !draft) return errResult("NOT_FOUND", "Card not found.");
    if (expectedRevision !== undefined && draft.revision !== expectedRevision) {
      return errResult("CONFLICT", "Draft changed since last load. Refresh before publishing.");
    }

    const validation = validatePublishableDraft({
      slug: card.slug,
      name: draft.name,
      templateId: draft.templateId,
      visibility: card.visibility,
      profile: draft.profile,
      business: draft.business,
      contact: draft.contact,
    });
    if (!validation.valid) {
      return errResult(
        "VALIDATION_ERROR",
        validation.message ?? "Complete required profile and contact details before publishing.",
        validation.details,
      );
    }

    // Prefer atomic publish RPC from migration 0008
    const { data: rpcSnaps, error: rpcErr } = await supabase.rpc("publish_card_snapshot", {
      p_card_id: id,
      p_expected_revision: expectedRevision ?? null,
    });

    if (!rpcErr && Array.isArray(rpcSnaps) && rpcSnaps[0]) {
      const snap = rpcSnaps[0];
      const payload = coercePayload(snap.content, card.name);
      return okResult({
        id: snap.id,
        cardId: snap.card_id,
        slug: snap.slug,
        versionNumber: snap.version_number,
        templateId: snap.template_id,
        templateVersion: snap.template_version,
        visibility: snap.visibility,
        accountType: card.account_type,
        name: card.name,
        ...payload,
        publishedAt: snap.published_at,
        publishedBy: snap.published_by ?? user.id,
      });
    }

    if (rpcErr && rpcErr.code !== "42883" && !rpcErr.message?.includes("does not exist")) {
      if (rpcErr.code === "40001") {
        return errResult("CONFLICT", "Draft changed since last load. Refresh before publishing.");
      }
      return errResult("FORBIDDEN", "Permission denied while creating published snapshot.");
    }

    // Pre-0008 fallback when migration 0008 RPC has not been applied yet
    const { data: latestSnap } = await supabase
      .from("card_published_snapshots")
      .select("version_number")
      .eq("card_id", id)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextVer = (latestSnap?.version_number ?? 0) + 1;
    const contentPayload: StoredCardPayload = {
      profile: draft.profile,
      business: draft.business,
      contact: draft.contact,
      socials: draft.socials,
      sections: draft.sections,
      services: draft.services,
      products: draft.products,
      gallery: draft.gallery,
      portfolio: draft.portfolio,
      testimonials: draft.testimonials,
      hours: draft.hours,
      theme: draft.theme,
    };

    const { data: snap, error } = await supabase
      .from("card_published_snapshots")
      .insert({
        card_id: id,
        slug: card.slug,
        version_number: nextVer,
        template_id: draft.templateId,
        template_version: draft.templateVersion,
        visibility: card.visibility,
        content: contentPayload as unknown as Json,
        published_by: user.id,
      })
      .select("*")
      .single();

    if (error || !snap) {
      return errResult("FORBIDDEN", "Permission denied while creating published snapshot.");
    }

    await supabase
      .from("business_cards")
      .update({
        status: "published",
        published_at: snap.published_at,
        template_id: draft.templateId,
        template_version: draft.templateVersion,
      })
      .eq("id", id);

    const snapshot: PublishedCardSnapshot = {
      id: snap.id,
      cardId: snap.card_id,
      slug: snap.slug,
      versionNumber: snap.version_number,
      templateId: snap.template_id,
      templateVersion: snap.template_version,
      visibility: snap.visibility,
      accountType: card.account_type,
      name: card.name,
      ...contentPayload,
      publishedAt: snap.published_at,
      publishedBy: snap.published_by ?? user.id,
    };
    return okResult(snapshot);
  },

  async unpublish(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Card not found.");
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");

    const { error } = await supabase
      .from("business_cards")
      .update({ status: "unpublished" })
      .eq("id", id);
    if (error) return errResult("FORBIDDEN", "Unable to unpublish card.");
    const card = await this.getById(id);
    if (!card) return errResult("NOT_FOUND", "Card not found.");
    return okResult(card);
  },

  async archive(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Card not found.");
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");

    const { error } = await supabase
      .from("business_cards")
      .update({ status: "archived" })
      .eq("id", id);
    if (error) return errResult("FORBIDDEN", "Unable to archive card.");
    const card = await this.getById(id);
    if (!card) return errResult("NOT_FOUND", "Card not found.");
    return okResult(card);
  },

  async delete(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Card not found.");
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");

    const { data, error } = await supabase
      .from("business_cards")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", "Only authorized owners or organization admins can delete cards.");
    }
    return okResult(null);
  },

  async remove(id: string) {
    return this.delete(id);
  },

  async duplicate(id: string) {
    const source = await this.getById(id);
    if (!source) return errResult("NOT_FOUND", "Card not found.");

    const baseSlug = slugify(`${source.slug}-copy`).slice(0, 50) || "card-copy";
    let candidateSlug = baseSlug;
    for (let i = 1; i <= 5; i++) {
      const available = await this.isSlugAvailable(candidateSlug);
      if (available) break;
      candidateSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    return this.create({
      slug: candidateSlug,
      ownershipType: source.ownershipType,
      ownerId: "",
      organizationId: source.organizationId,
      assignedMemberId: source.assignedMemberId,
      name: `${source.name} (Copy)`,
      templateId: source.templateId,
      templateVersion: source.templateVersion ?? "1.0.0",
      status: "draft",
      visibility: source.visibility,
      accountType: source.accountType,
      profile: source.profile,
      business: source.business,
      contact: source.contact,
      socials: source.socials,
      sections: source.sections,
      services: source.services,
      products: source.products,
      gallery: source.gallery,
      portfolio: source.portfolio,
      testimonials: source.testimonials,
      hours: source.hours,
      theme: source.theme,
    });
  },

  async setStatus(id, status) {
    if (status === "published") {
      const pub = await this.publish(id);
      if (!pub.ok) {
        return errResult(pub.errorCode ?? "FORBIDDEN", pub.error ?? "Publish failed.", pub.details);
      }
      const card = await this.getById(id);
      return card ? okResult(card) : errResult("NOT_FOUND", "Card not found.");
    }
    if (status === "unpublished") return this.unpublish(id);
    if (status === "archived") return this.archive(id);
    return errResult("VALIDATION_ERROR", "Unsupported status transition.");
  },

  async isSlugAvailable(slug: string, excludeCardId?: string) {
    const normalized = slugify(slug);
    const slugCheck = slugSchema.safeParse(normalized);
    if (!slugCheck.success) return false;

    const safeExclude = excludeCardId && UUID_REGEX.test(excludeCardId) ? excludeCardId : null;
    const supabase = await getSupabaseServerClient();
    const { data: available, error } = await supabase.rpc("check_slug_available", {
      p_slug: slugCheck.data,
      p_exclude_card_id: safeExclude,
    });
    if (!error && typeof available === "boolean") {
      return available;
    }

    const { data } = await supabase
      .from("public_published_cards")
      .select("card_id")
      .eq("slug", slugCheck.data)
      .maybeSingle();
    if (!data) return true;
    return Boolean(safeExclude && data.card_id === safeExclude);
  },

  async resolveSlug(slug: string): Promise<SlugResolution> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return { status: "not_found", canonicalSlug: "" };

    const supabase = getSupabasePublicClient();

    const { data: pub } = await supabase
      .from("public_published_cards")
      .select("*")
      .eq("slug", normalized)
      .maybeSingle();

    if (pub) {
      const payload = coercePayload(pub.content, pub.name);
      return {
        status: "active",
        cardId: pub.card_id,
        canonicalSlug: pub.slug,
        card: {
          id: pub.card_id,
          slug: pub.slug,
          name: pub.name,
          templateId: pub.template_id,
          templateVersion: pub.template_version,
          visibility: pub.visibility,
          accountType: pub.account_type,
          ...payload,
          publishedAt: pub.published_at,
        },
      };
    }

    const { data: history } = await supabase
      .from("card_slug_history")
      .select("card_id")
      .eq("slug", normalized)
      .maybeSingle();

    if (history?.card_id) {
      const { data: redirected } = await supabase
        .from("public_published_cards")
        .select("*")
        .eq("card_id", history.card_id)
        .maybeSingle();
      if (redirected) {
        const payload = coercePayload(redirected.content, redirected.name);
        return {
          status: "redirect",
          cardId: redirected.card_id,
          canonicalSlug: redirected.slug,
          card: {
            id: redirected.card_id,
            slug: redirected.slug,
            name: redirected.name,
            templateId: redirected.template_id,
            templateVersion: redirected.template_version,
            visibility: redirected.visibility,
            accountType: redirected.account_type,
            ...payload,
            publishedAt: redirected.published_at,
          },
        };
      }
    }

    return { status: "not_found", canonicalSlug: normalized };
  },

  async getPublishedBySlug(slug: string): Promise<CardPublicView | null> {
    const res = await this.resolveSlug(slug);
    return res.status === "not_found" ? null : res.card ?? null;
  },

  async getPublishedCardForOwnerPreview(cardId: string): Promise<PublishedCardSnapshot | null> {
    if (!UUID_REGEX.test(cardId)) return null;
    const supabase = await getSupabaseServerClient();
    const [{ data: card }, { data: snap }] = await Promise.all([
      supabase.from("business_cards").select("account_type, name").eq("id", cardId).maybeSingle(),
      supabase
        .from("card_published_snapshots")
        .select("*")
        .eq("card_id", cardId)
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (!card || !snap) return null;
    const payload = coercePayload(snap.content, card.name);
    return {
      id: snap.id,
      cardId: snap.card_id,
      slug: snap.slug,
      versionNumber: snap.version_number,
      templateId: snap.template_id,
      templateVersion: snap.template_version,
      visibility: snap.visibility,
      accountType: card.account_type,
      name: card.name,
      ...payload,
      publishedAt: snap.published_at,
      publishedBy: snap.published_by ?? "",
    };
  },

  async listPublishedSlugs(): Promise<string[]> {
    const supabase = getSupabasePublicClient();
    const { data } = await supabase.from("public_published_cards").select("slug");
    return (data ?? []).map((r) => r.slug);
  },

  async listSamplePreviewCards(): Promise<CardPublicView[]> {
    const supabase = getSupabasePublicClient();
    const { data } = await supabase
      .from("public_published_cards")
      .select("*")
      .eq("visibility", "public")
      .order("published_at", { ascending: false })
      .limit(5);

    return (data ?? []).map((pub) => ({
      id: pub.card_id,
      slug: pub.slug,
      name: pub.name,
      templateId: pub.template_id,
      templateVersion: pub.template_version,
      visibility: pub.visibility,
      accountType: pub.account_type,
      ...coercePayload(pub.content, pub.name),
      publishedAt: pub.published_at,
    }));
  },
} satisfies CardService;
