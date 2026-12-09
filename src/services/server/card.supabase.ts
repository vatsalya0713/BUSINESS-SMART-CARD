import "server-only";

import { slugify } from "@/lib/format";
import { getSupabasePublicClient, getSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { cardDraftPatchSchema, slugSchema } from "@/lib/validations";
import type { CardService } from "@/services/contracts/card.contract";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import { mockCardService } from "@/services/mock/card.mock";
import type {
  BusinessCard,
  CardDraft,
  CardPublicView,
  PublishedCardSnapshot,
  SlugResolution,
} from "@/types";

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

export const supabaseServerCardService = {
  async list(query = {}): Promise<BusinessCard[]> {
    const supabase = await getSupabaseServerClient();
    const q = supabase
      .from("business_cards")
      .select("*")
      .order("updated_at", { ascending: false });

    const { organizationId, status, visibility } = query;
    if (organizationId) q.eq("organization_id", organizationId);
    if (status && status !== "all") q.eq("status", status);
    if (visibility) q.eq("visibility", visibility);

    const { data, error } = await q;
    if (error || !data) return [];

    const cardIds = data.map((c) => c.id);
    const { data: drafts } = cardIds.length
      ? await supabase.from("card_drafts").select("card_id, revision, content").in("card_id", cardIds)
      : { data: [] };

    const draftById = new Map((drafts ?? []).map((d) => [d.card_id, d]));
    return data.map((row) => rowToBusinessCard(row, draftById.get(row.id)));
  },

  async listPaginated(query = {}): Promise<PaginatedResult<BusinessCard>> {
    const items = await this.list(query);
    return { items, nextCursor: null, hasMore: false, total: items.length };
  },

  async getById(id: string): Promise<BusinessCard | null> {
    const supabase = await getSupabaseServerClient();
    const [{ data: card }, { data: draft }] = await Promise.all([
      supabase.from("business_cards").select("*").eq("id", id).maybeSingle(),
      supabase.from("card_drafts").select("revision, content").eq("card_id", id).maybeSingle(),
    ]);
    if (!card) return null;
    return rowToBusinessCard(card, draft);
  },

  async getDraft(cardId: string): Promise<CardDraft | null> {
    const supabase = await getSupabaseServerClient();
    const [{ data: card }, { data: draft }] = await Promise.all([
      supabase.from("business_cards").select("name, template_id, template_version, updated_at").eq("id", cardId).maybeSingle(),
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
    const supabase = await getSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in to create a business card.");

    const slugCheck = slugSchema.safeParse(slugify(input.slug));
    if (!slugCheck.success) {
      return errResult("VALIDATION_ERROR", slugCheck.error.issues[0]?.message ?? "Invalid card slug.");
    }

    const ownershipType = input.ownershipType ?? (input.organizationId ? "organization" : "individual");
    if (ownershipType === "organization" && !input.organizationId) {
      return errResult("VALIDATION_ERROR", "Organization ID is required for organization-owned cards.");
    }

    const insertRow = {
      slug: slugCheck.data,
      ownership_type: ownershipType,
      owner_user_id: ownershipType === "individual" ? user.id : null,
      organization_id: ownershipType === "organization" ? input.organizationId ?? null : null,
      assigned_member_id: ownershipType === "organization" ? input.assignedMemberId ?? null : null,
      name: input.name,
      template_id: input.templateId,
      template_version: input.templateVersion ?? "1.0.0",
      status: "draft" as const,
      visibility: input.visibility,
      account_type: ownershipType,
    };

    const { data: created, error } = await supabase
      .from("business_cards")
      .insert(insertRow)
      .select("*")
      .single();

    if (error || !created) {
      return errResult(
        error?.code === "23505" ? "SLUG_ALREADY_EXISTS" : "FORBIDDEN",
        error?.code === "23505" ? "That profile URL is already claimed." : "Unable to create card.",
      );
    }

    const payload: StoredCardPayload = {
      profile: input.profile,
      business: input.business,
      contact: input.contact,
      socials: input.socials,
      sections: input.sections,
      services: input.services,
      products: input.products,
      gallery: input.gallery,
      portfolio: input.portfolio,
      testimonials: input.testimonials,
      hours: input.hours,
      theme: input.theme,
    };

    await supabase.from("card_drafts").insert({
      card_id: created.id,
      revision: 1,
      template_id: created.template_id,
      template_version: created.template_version,
      content: payload as unknown as Json,
    });

    if (input.status === "published") {
      await this.publish(created.id, 1);
    }

    const loaded = await this.getById(created.id);
    if (!loaded) return errResult("INTERNAL_ERROR", "Card created but could not be reloaded.");
    return okResult(loaded);
  },

  async saveDraft(id: string, patch: Parameters<CardService["saveDraft"]>[1], expectedRevision?: number) {
    const parsed = cardDraftPatchSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid draft update.");
    }
    const supabase = await getSupabaseServerClient();
    const existing = await this.getDraft(id);
    if (!existing) return errResult("NOT_FOUND", "Card draft not found.");

    if (expectedRevision !== undefined && existing.revision !== expectedRevision) {
      return errResult("CONFLICT", "Another update modified this draft. Reload before saving.");
    }

    const nextPayload: StoredCardPayload = {
      profile: patch.profile ? { ...existing.profile, ...patch.profile } : existing.profile,
      business: patch.business ? { ...existing.business, ...patch.business } : existing.business,
      contact: patch.contact ? { ...existing.contact, ...patch.contact } : existing.contact,
      socials: patch.socials ?? existing.socials,
      sections: patch.sections ?? existing.sections,
      services: patch.services ?? existing.services,
      products: patch.products ?? existing.products,
      gallery: patch.gallery ?? existing.gallery,
      portfolio: patch.portfolio ?? existing.portfolio,
      testimonials: patch.testimonials ?? existing.testimonials,
      hours: patch.hours ?? existing.hours,
      theme: patch.theme ? { ...existing.theme, ...patch.theme } : existing.theme,
    };

    const nextRevision = existing.revision + 1;
    const { data: updatedDraft, error } = await supabase
      .from("card_drafts")
      .update({
        revision: nextRevision,
        template_id: patch.templateId ?? existing.templateId,
        template_version: patch.templateVersion ?? existing.templateVersion,
        content: nextPayload as unknown as Json,
      })
      .eq("card_id", id)
      .eq("revision", existing.revision)
      .select("*")
      .maybeSingle();

    if (error || !updatedDraft) {
      return errResult("CONFLICT", "Draft save conflict or permission denied.");
    }

    if (patch.name || patch.templateId || patch.visibility) {
      await supabase
        .from("business_cards")
        .update({
          ...(patch.name ? { name: patch.name } : {}),
          ...(patch.templateId ? { template_id: patch.templateId } : {}),
          ...(patch.visibility ? { visibility: patch.visibility } : {}),
        })
        .eq("id", id);
    }

    const reloaded = await this.getDraft(id);
    if (!reloaded) return errResult("INTERNAL_ERROR", "Draft updated cleanly.");
    return okResult(reloaded);
  },

  async update(id: string, patch: Partial<BusinessCard>, options?: { expectedRevision?: number }) {
    const draftRes = await this.saveDraft(id, patch, options?.expectedRevision);
    if (!draftRes.ok) {
      return errResult(draftRes.errorCode ?? "INTERNAL_ERROR", draftRes.error ?? "Update failed.");
    }
    if (patch.status === "published") {
      const pubRes = await this.publish(id);
      if (!pubRes.ok) return errResult(pubRes.errorCode ?? "FORBIDDEN", pubRes.error ?? "Publish failed.");
    }
    const card = await this.getById(id);
    if (!card) return errResult("NOT_FOUND", "Card not found.");
    return okResult(card);
  },

  async publish(id: string, expectedRevision?: number) {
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
      .update({ status: "published", published_at: snap.published_at })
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
    const supabase = await getSupabaseServerClient();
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
    const supabase = await getSupabaseServerClient();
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
    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.from("business_cards").delete().eq("id", id);
    if (error) return errResult("FORBIDDEN", "Only authorized owners or admins can delete cards.");
    return okResult(null);
  },

  async remove(id: string) {
    return this.delete(id);
  },

  async duplicate() {
    return errResult("VALIDATION_ERROR", "Use card creation wizard to clone or create new cards.");
  },

  async setStatus(id, status) {
    if (status === "published") {
      const pub = await this.publish(id);
      if (!pub.ok) return errResult(pub.errorCode ?? "FORBIDDEN", pub.error ?? "Publish failed.");
      const card = await this.getById(id);
      return card ? okResult(card) : errResult("NOT_FOUND", "Card not found.");
    }
    if (status === "unpublished") return this.unpublish(id);
    if (status === "archived") return this.archive(id);
    return errResult("VALIDATION_ERROR", "Unsupported status transition.");
  },

  async isSlugAvailable(slug: string, excludeCardId?: string) {
    const supabase = await getSupabaseServerClient();
    const { data } = await supabase
      .from("public_published_cards")
      .select("card_id")
      .eq("slug", slug.trim().toLowerCase())
      .maybeSingle();
    if (!data) return true;
    return Boolean(excludeCardId && data.card_id === excludeCardId);
  },

  async resolveSlug(slug: string): Promise<SlugResolution> {
    const normalized = slug.trim().toLowerCase();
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
    return mockCardService.listSamplePreviewCards();
  },
} satisfies CardService;
