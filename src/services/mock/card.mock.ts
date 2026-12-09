import { getTemplateById } from "@/features/templates/registry";
import { DEMO_NOW, slugify } from "@/lib/format";
import { toCardPublicView } from "@/lib/public-card";
import { cardDraftPatchSchema, cardListQuerySchema, slugSchema } from "@/lib/validations";
import { MOCK_CARDS } from "@/mocks/cards";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type {
  BusinessCard,
  CardDraft,
  CardPublicView,
  MemberOffboardingInput,
  PublishedCardSnapshot,
  SlugResolution,
} from "@/types";

import type { CardService } from "../contracts/card.contract";
import { getMockDemoUser, isMockDemoSignedIn } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

function toDraft(card: BusinessCard, revision = card.revision ?? 1): CardDraft {
  const tpl = getTemplateById(card.templateId);
  return {
    cardId: card.id,
    revision,
    name: card.name,
    templateId: card.templateId,
    templateVersion: card.templateVersion ?? tpl?.version ?? "1.0.0",
    profile: clone(card.profile),
    business: clone(card.business),
    contact: clone(card.contact),
    socials: clone(card.socials),
    sections: clone(card.sections),
    services: clone(card.services),
    products: clone(card.products),
    gallery: clone(card.gallery),
    portfolio: clone(card.portfolio),
    testimonials: clone(card.testimonials),
    hours: clone(card.hours),
    theme: clone(card.theme),
    updatedAt: card.updatedAt,
  };
}

function toSnapshot(
  card: BusinessCard,
  draft: CardDraft,
  publishedAt: string,
  publishedBy: string,
  prevVersion = 0,
): PublishedCardSnapshot {
  return {
    id: `snap_${card.id}_v${prevVersion + 1}`,
    cardId: card.id,
    slug: card.slug,
    versionNumber: prevVersion + 1,
    templateId: draft.templateId,
    templateVersion: draft.templateVersion,
    visibility: card.visibility,
    accountType: card.accountType,
    name: draft.name,
    profile: clone(draft.profile),
    business: clone(draft.business),
    contact: clone(draft.contact),
    socials: clone(draft.socials),
    sections: clone(draft.sections),
    services: clone(draft.services),
    products: clone(draft.products),
    gallery: clone(draft.gallery),
    portfolio: clone(draft.portfolio),
    testimonials: clone(draft.testimonials),
    hours: clone(draft.hours),
    theme: clone(draft.theme),
    publishedAt,
    publishedBy,
  };
}

const seededCards: BusinessCard[] = clone(MOCK_CARDS).map((c) => {
  const tpl = getTemplateById(c.templateId);
  return {
    ...c,
    ownershipType: c.ownershipType ?? (c.organizationId ? "organization" : "individual"),
    templateVersion: c.templateVersion ?? tpl?.version ?? "1.0.0",
    revision: c.revision ?? 1,
  };
});

let store: BusinessCard[] = clone(seededCards);
const draftStore = new Map<string, CardDraft>();
const snapshotStore = new Map<string, PublishedCardSnapshot>();
/** Maps retired/previous slugs -> canonical cardId for 301-style resolution. */
const slugHistoryStore = new Map<string, string>();

for (const card of store) {
  const draft = toDraft(card, card.revision ?? 1);
  draftStore.set(card.id, draft);
  if (card.status === "published") {
    snapshotStore.set(
      card.id,
      toSnapshot(card, draft, card.publishedAt ?? DEMO_NOW.toISOString(), card.ownerId, 0),
    );
  }
}

function isPubliclyAccessible(card: Pick<BusinessCard, "status" | "visibility">): boolean {
  return card.status === "published" && (card.visibility === "public" || card.visibility === "unlisted");
}

function applyListFilters(query: Parameters<CardService["list"]>[0] = {}): BusinessCard[] {
  const { ownerId, organizationId, scope = "all_accessible", status = "all", visibility, search } = query;
  const q = search?.trim().toLowerCase();

  return store
    .filter((c) => {
      if (scope === "personal") return !c.organizationId && (!ownerId || c.ownerId === ownerId);
      if (scope === "organization") {
        return organizationId ? c.organizationId === organizationId : Boolean(c.organizationId);
      }
      if (organizationId) return c.organizationId === organizationId;
      if (ownerId) return c.ownerId === ownerId;
      return true;
    })
    .filter((c) => status === "all" || c.status === status)
    .filter((c) => !visibility || c.visibility === visibility)
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.profile.fullName.toLowerCase().includes(q) ||
        c.business.companyName.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Helper used by mockTeamService during employee offboarding:
 * enforces that org-owned cards never transfer ownership silently.
 */
export function applyMemberCardDisposition(
  organizationId: string,
  memberId: string,
  departingUserEmail: string,
  input: MemberOffboardingInput,
): { affectedCardIds: string[]; createdPersonalCopies: number } {
  const affected = store.filter(
    (c) =>
      c.organizationId === organizationId &&
      (c.assignedMemberId === memberId || c.contact.email?.toLowerCase() === departingUserEmail.toLowerCase()),
  );

  let createdPersonalCopies = 0;
  const now = new Date().toISOString();

  for (const card of affected) {
    if (input.cardDisposition === "reassign" && input.reassignToMemberId) {
      card.assignedMemberId = input.reassignToMemberId;
      card.updatedAt = now;
    } else if (input.cardDisposition === "archive") {
      card.status = "archived";
      card.updatedAt = now;
    } else {
      card.status = "unpublished";
      card.updatedAt = now;
    }

    if (input.createPersonalCopyForDepartingUser) {
      const copyId = `card_copy_${Date.now()}_${createdPersonalCopies + 1}`;
      const copySlug = `${card.slug}-personal-${createdPersonalCopies + 1}`;
      const personalCopy: BusinessCard = {
        ...clone(card),
        id: copyId,
        slug: copySlug,
        ownershipType: "individual",
        organizationId: undefined,
        assignedMemberId: undefined,
        accountType: "individual",
        status: "draft",
        visibility: "private",
        revision: 1,
        publishedAt: undefined,
        createdAt: now,
        updatedAt: now,
        stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      };
      store = [personalCopy, ...store];
      draftStore.set(copyId, toDraft(personalCopy, 1));
      createdPersonalCopies++;
    }
  }

  return {
    affectedCardIds: affected.map((c) => c.id),
    createdPersonalCopies,
  };
}

export const mockCardService = {
  async list(query = {}) {
    return clone(applyListFilters(query));
  },

  async listPaginated(query = {}): Promise<PaginatedResult<BusinessCard>> {
    const parsed = cardListQuerySchema.safeParse(query);
    if (!parsed.success) {
      return { items: [], nextCursor: null, hasMore: false, total: 0 };
    }
    const filtered = applyListFilters(query);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const offset = query.cursor ? Math.max(0, Number.parseInt(query.cursor, 10) || 0) : 0;
    const slice = filtered.slice(offset, offset + limit);
    const nextOffset = offset + slice.length;
    return {
      items: clone(slice),
      nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
      hasMore: nextOffset < filtered.length,
      total: filtered.length,
    };
  },

  async getById(id) {
    const found = store.find((c) => c.id === id) ?? null;
    return clone(found);
  },

  async getDraft(cardId) {
    const draft = draftStore.get(cardId);
    if (draft) return clone(draft);
    const card = store.find((c) => c.id === cardId);
    if (!card) return null;
    const created = toDraft(card, card.revision ?? 1);
    draftStore.set(cardId, created);
    return clone(created);
  },

  async create(input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to create a card.");
    }
    const sessionUser = getMockDemoUser();
    const slugCheck = slugSchema.safeParse(slugify(input.slug));
    if (!slugCheck.success) {
      return errResult("VALIDATION_ERROR", slugCheck.error.issues[0]?.message ?? "Invalid card slug.");
    }
    const cleanSlug = slugCheck.data;
    const slugBusy =
      store.some((c) => c.slug === cleanSlug) || slugHistoryStore.has(cleanSlug);
    if (slugBusy) {
      return errResult("SLUG_ALREADY_EXISTS", "That profile URL is already claimed.");
    }

    const now = new Date().toISOString();
    const tpl = getTemplateById(input.templateId);
    const ownershipType = input.ownershipType ?? (input.organizationId ? "organization" : "individual");

    const card: BusinessCard = {
      ...clone(input),
      id: `card_${Date.now()}`,
      slug: cleanSlug,
      ownerId: sessionUser.id,
      ownershipType,
      templateVersion: input.templateVersion ?? tpl?.version ?? "1.0.0",
      revision: 1,
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: now,
      updatedAt: now,
      ...(input.status === "published" ? { publishedAt: now } : {}),
    };

    store = [card, ...store];
    const draft = toDraft(card, 1);
    draftStore.set(card.id, draft);
    if (card.status === "published") {
      snapshotStore.set(card.id, toSnapshot(card, draft, now, sessionUser.id, 0));
    }
    return okResult(clone(card));
  },

  async saveDraft(id: string, patch: Parameters<CardService["saveDraft"]>[1], expectedRevision?: number) {
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");

    const currentCard = store[idx];
    const currentDraft = draftStore.get(id) ?? toDraft(currentCard, currentCard.revision ?? 1);

    if (expectedRevision !== undefined && currentDraft.revision !== expectedRevision) {
      return errResult(
        "CONFLICT",
        "Another session updated this draft. Reload the latest version before saving.",
      );
    }

    const parsed = cardDraftPatchSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid draft fields.");
    }

    if (patch.slug && patch.slug !== currentCard.slug) {
      const available = await this.isSlugAvailable(patch.slug, id);
      if (!available) {
        return errResult("SLUG_ALREADY_EXISTS", "That profile URL is already in use.");
      }
      slugHistoryStore.set(currentCard.slug, currentCard.id);
    }

    const now = new Date().toISOString();
    const nextRevision = currentDraft.revision + 1;
    const nextDraft: CardDraft = {
      ...currentDraft,
      name: patch.name ?? currentDraft.name,
      templateId: patch.templateId ?? currentDraft.templateId,
      templateVersion:
        patch.templateVersion ??
        (patch.templateId ? getTemplateById(patch.templateId)?.version : undefined) ??
        currentDraft.templateVersion,
      profile: patch.profile ? { ...currentDraft.profile, ...patch.profile } : currentDraft.profile,
      business: patch.business ? { ...currentDraft.business, ...patch.business } : currentDraft.business,
      contact: patch.contact ? { ...currentDraft.contact, ...patch.contact } : currentDraft.contact,
      socials: patch.socials ?? currentDraft.socials,
      sections: patch.sections ?? currentDraft.sections,
      services: patch.services ?? currentDraft.services,
      products: patch.products ?? currentDraft.products,
      gallery: patch.gallery ?? currentDraft.gallery,
      portfolio: patch.portfolio ?? currentDraft.portfolio,
      testimonials: patch.testimonials ?? currentDraft.testimonials,
      hours: patch.hours ?? currentDraft.hours,
      theme: patch.theme ? { ...currentDraft.theme, ...patch.theme } : currentDraft.theme,
      revision: nextRevision,
      updatedAt: now,
    };

    draftStore.set(id, nextDraft);
    store[idx] = {
      ...currentCard,
      ...(patch.slug ? { slug: patch.slug } : {}),
      ...(patch.visibility ? { visibility: patch.visibility } : {}),
      name: nextDraft.name,
      templateId: nextDraft.templateId,
      templateVersion: nextDraft.templateVersion,
      profile: clone(nextDraft.profile),
      business: clone(nextDraft.business),
      contact: clone(nextDraft.contact),
      socials: clone(nextDraft.socials),
      sections: clone(nextDraft.sections),
      services: clone(nextDraft.services),
      products: clone(nextDraft.products),
      gallery: clone(nextDraft.gallery),
      portfolio: clone(nextDraft.portfolio),
      testimonials: clone(nextDraft.testimonials),
      hours: clone(nextDraft.hours),
      theme: clone(nextDraft.theme),
      revision: nextRevision,
      updatedAt: now,
    };

    return okResult(clone(nextDraft));
  },

  async update(id: string, patch: Partial<BusinessCard>, options?: { expectedRevision?: number }) {
    const draftRes = await this.saveDraft(id, patch, options?.expectedRevision);
    if (!draftRes.ok) {
      return errResult(draftRes.errorCode ?? "INTERNAL_ERROR", draftRes.error ?? "Update failed.");
    }
    const idx = store.findIndex((c) => c.id === id);
    if (patch.status) {
      if (patch.status === "published") {
        const pubRes = await this.publish(id);
        if (!pubRes.ok) {
          return errResult(pubRes.errorCode ?? "INTERNAL_ERROR", pubRes.error ?? "Publish failed.");
        }
      } else {
        store[idx] = { ...store[idx], status: patch.status };
      }
    }
    return okResult(clone(store[idx]));
  },

  async publish(id: string, expectedRevision?: number) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to publish this card.");
    }
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");

    const card = store[idx];
    const draft = draftStore.get(id) ?? toDraft(card, card.revision ?? 1);
    if (expectedRevision !== undefined && draft.revision !== expectedRevision) {
      return errResult(
        "CONFLICT",
        "Draft changed since you opened this card. Refresh before publishing.",
      );
    }

    const now = new Date().toISOString();
    const actor = getMockDemoUser();
    const prevSnap = snapshotStore.get(id);
    const snapshot = toSnapshot(card, draft, now, actor.id, prevSnap?.versionNumber ?? 0);
    snapshotStore.set(id, snapshot);

    store[idx] = {
      ...card,
      status: "published",
      publishedAt: now,
      updatedAt: now,
    };
    return okResult(clone(snapshot));
  },

  async unpublish(id) {
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");
    store[idx] = { ...store[idx], status: "unpublished", updatedAt: new Date().toISOString() };
    return okResult(clone(store[idx]));
  },

  async archive(id) {
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");
    store[idx] = { ...store[idx], status: "archived", updatedAt: new Date().toISOString() };
    return okResult(clone(store[idx]));
  },

  async delete(id) {
    const exists = store.some((c) => c.id === id);
    if (!exists) return errResult("NOT_FOUND", "Card not found.");
    store = store.filter((c) => c.id !== id);
    draftStore.delete(id);
    snapshotStore.delete(id);
    return okResult(null);
  },

  async remove(id) {
    return this.delete(id);
  },

  async duplicate(id) {
    const source = store.find((c) => c.id === id);
    if (!source) return errResult("NOT_FOUND", "Card not found.");
    const now = new Date().toISOString();
    const slug = `${source.slug}-copy-${Math.floor(Math.random() * 900 + 100)}`;
    const actor = getMockDemoUser();
    const copy: BusinessCard = {
      ...clone(source),
      id: `card_${Date.now()}`,
      slug,
      ownerId: source.organizationId ? source.ownerId : actor.id,
      name: `${source.name} (Copy)`,
      status: "draft",
      revision: 1,
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: now,
      updatedAt: now,
      publishedAt: undefined,
    };
    store = [copy, ...store];
    draftStore.set(copy.id, toDraft(copy, 1));
    return okResult(clone(copy));
  },

  async setStatus(id, status) {
    if (status === "published") {
      const pub = await this.publish(id);
      if (!pub.ok) return errResult(pub.errorCode ?? "INTERNAL_ERROR", pub.error ?? "Failed to publish.");
      const card = store.find((c) => c.id === id);
      return card ? okResult(clone(card)) : errResult("NOT_FOUND", "Card not found.");
    }
    if (status === "unpublished") return this.unpublish(id);
    if (status === "archived") return this.archive(id);
    const idx = store.findIndex((c) => c.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Card not found.");
    store[idx] = { ...store[idx], status, updatedAt: new Date().toISOString() };
    return okResult(clone(store[idx]));
  },

  async isSlugAvailable(slug: string, excludeCardId?: string) {
    const normalized = slug.trim().toLowerCase();
    const activeConflict = store.some(
      (c) => c.slug.toLowerCase() === normalized && c.id !== excludeCardId,
    );
    if (activeConflict) return false;
    const retiredCardId = slugHistoryStore.get(normalized);
    return !retiredCardId || retiredCardId === excludeCardId;
  },

  async resolveSlug(slug): Promise<SlugResolution> {
    const normalized = slug.trim().toLowerCase();
    const directCard = store.find((c) => c.slug.toLowerCase() === normalized);
    if (directCard) {
      if (!isPubliclyAccessible(directCard)) {
        return { status: "not_found", canonicalSlug: normalized };
      }
      const snap = snapshotStore.get(directCard.id);
      return {
        status: "active",
        cardId: directCard.id,
        canonicalSlug: directCard.slug,
        card: toCardPublicView(directCard, snap),
      };
    }

    const oldCardId = slugHistoryStore.get(normalized);
    if (oldCardId) {
      const target = store.find((c) => c.id === oldCardId);
      if (target && isPubliclyAccessible(target)) {
        const snap = snapshotStore.get(target.id);
        return {
          status: "redirect",
          cardId: target.id,
          canonicalSlug: target.slug,
          card: toCardPublicView(target, snap),
        };
      }
    }

    return { status: "not_found", canonicalSlug: normalized };
  },

  async getPublishedBySlug(slug): Promise<CardPublicView | null> {
    const resolution = await this.resolveSlug(slug);
    if (resolution.status === "not_found" || !resolution.card) return null;
    return resolution.card;
  },

  async getPublishedCardForOwnerPreview(cardId): Promise<PublishedCardSnapshot | null> {
    const snap = snapshotStore.get(cardId);
    if (!snap) return null;
    return clone(snap);
  },

  async listPublishedSlugs() {
    return store.filter(isPubliclyAccessible).map((c) => c.slug);
  },

  async listSamplePreviewCards(): Promise<CardPublicView[]> {
    return store
      .filter((c) => c.visibility === "public" || c.visibility === "unlisted")
      .map((c) => toCardPublicView(c, snapshotStore.get(c.id)));
  },
} satisfies CardService;
