"use server";

import { revalidatePath } from "next/cache";

import type { CardCreateInput, CardDraftPatch, CardListQuery, CardUpdateOptions } from "@/services/contracts/card.contract";
import { getServerServices } from "@/services/server";
import type { BusinessCard, CardStatus } from "@/types";

function revalidateCardViews(slug?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/cards");
  if (slug) {
    revalidatePath(`/v/${slug}`);
  }
}

export async function listCardsAction(query?: CardListQuery) {
  return getServerServices().cards.list(query);
}

export async function listCardsPaginatedAction(query?: CardListQuery) {
  return getServerServices().cards.listPaginated(query);
}

export async function getCardByIdAction(id: string) {
  return getServerServices().cards.getById(id);
}

export async function getCardDraftAction(cardId: string) {
  return getServerServices().cards.getDraft(cardId);
}

export async function createCardAction(input: CardCreateInput) {
  const res = await getServerServices().cards.create(input);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
  }
  return res;
}

export async function updateCardAction(
  id: string,
  patch: Partial<BusinessCard>,
  options?: CardUpdateOptions,
) {
  const res = await getServerServices().cards.update(id, patch, options);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
    revalidatePath(`/dashboard/cards/${id}/edit`);
    revalidatePath(`/dashboard/cards/${id}/advanced-editor`);
  }
  return res;
}

export async function saveCardDraftAction(
  id: string,
  patch: CardDraftPatch,
  expectedRevision?: number,
) {
  const res = await getServerServices().cards.saveDraft(id, patch, expectedRevision);
  if (res.ok) {
    revalidatePath(`/dashboard/cards/${id}/edit`);
    revalidatePath(`/dashboard/cards/${id}/advanced-editor`);
    if (patch.slug) {
      revalidateCardViews(patch.slug);
    }
  }
  return res;
}

export async function publishCardAction(id: string, expectedRevision?: number) {
  const res = await getServerServices().cards.publish(id, expectedRevision);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
    revalidatePath(`/dashboard/cards/${id}/edit`);
    revalidatePath(`/dashboard/cards/${id}/advanced-editor`);
  }
  return res;
}

export async function unpublishCardAction(id: string) {
  const res = await getServerServices().cards.unpublish(id);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
    revalidatePath(`/dashboard/cards/${id}/edit`);
  }
  return res;
}

export async function archiveCardAction(id: string) {
  const res = await getServerServices().cards.archive(id);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
    revalidatePath(`/dashboard/cards/${id}/edit`);
  }
  return res;
}

export async function deleteCardAction(id: string) {
  const res = await getServerServices().cards.delete(id);
  if (res.ok) {
    revalidateCardViews();
  }
  return res;
}

export async function duplicateCardAction(id: string) {
  const res = await getServerServices().cards.duplicate(id);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
  }
  return res;
}

export async function setCardStatusAction(id: string, status: CardStatus) {
  const res = await getServerServices().cards.setStatus(id, status);
  if (res.ok && res.data) {
    revalidateCardViews(res.data.slug);
    revalidatePath(`/dashboard/cards/${id}/edit`);
  }
  return res;
}

export async function isSlugAvailableAction(slug: string, excludeCardId?: string) {
  return getServerServices().cards.isSlugAvailable(slug, excludeCardId);
}

export async function resolveSlugAction(slug: string) {
  return getServerServices().cards.resolveSlug(slug);
}

export async function getPublishedCardBySlugAction(slug: string) {
  return getServerServices().cards.getPublishedBySlug(slug);
}

export async function getPublishedCardForOwnerPreviewAction(cardId: string) {
  return getServerServices().cards.getPublishedCardForOwnerPreview(cardId);
}

export async function listPublishedSlugsAction() {
  return getServerServices().cards.listPublishedSlugs();
}

export async function listSamplePreviewCardsAction() {
  return getServerServices().cards.listSamplePreviewCards();
}
