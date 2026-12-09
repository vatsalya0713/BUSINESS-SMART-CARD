"use server";

import type { CardCreateInput, CardDraftPatch, CardListQuery, CardUpdateOptions } from "@/services/contracts/card.contract";
import { getServerServices } from "@/services/server";
import type { BusinessCard, CardStatus } from "@/types";

export async function listCardsAction(query?: CardListQuery) {
  return getServerServices().cards.list(query);
}

export async function getCardByIdAction(id: string) {
  return getServerServices().cards.getById(id);
}

export async function createCardAction(input: CardCreateInput) {
  return getServerServices().cards.create(input);
}

export async function updateCardAction(
  id: string,
  patch: Partial<BusinessCard>,
  options?: CardUpdateOptions,
) {
  return getServerServices().cards.update(id, patch, options);
}

export async function saveCardDraftAction(
  id: string,
  patch: CardDraftPatch,
  expectedRevision?: number,
) {
  return getServerServices().cards.saveDraft(id, patch, expectedRevision);
}

export async function publishCardAction(id: string, expectedRevision?: number) {
  return getServerServices().cards.publish(id, expectedRevision);
}

export async function unpublishCardAction(id: string) {
  return getServerServices().cards.unpublish(id);
}

export async function archiveCardAction(id: string) {
  return getServerServices().cards.archive(id);
}

export async function deleteCardAction(id: string) {
  return getServerServices().cards.delete(id);
}

export async function setCardStatusAction(id: string, status: CardStatus) {
  return getServerServices().cards.setStatus(id, status);
}
