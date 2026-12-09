import type { BusinessCard, CardPublicView, PublishedCardSnapshot } from "@/types";

/**
 * Projects an internal BusinessCard (or immutable PublishedCardSnapshot) into a strictly
 * public-safe DTO (`CardPublicView`) for `/v/[slug]` and template previews.
 *
 * Intentionally excludes: `ownerId`, `organizationId`, `assignedMemberId`, `ownershipType`,
 * `stats`, `revision`, and private internal metadata.
 */
export function toCardPublicView(
  card: BusinessCard,
  snapshot?: PublishedCardSnapshot,
): CardPublicView {
  if (snapshot) {
    return {
      id: snapshot.cardId,
      slug: snapshot.slug,
      name: snapshot.name,
      templateId: snapshot.templateId,
      templateVersion: snapshot.templateVersion,
      visibility: snapshot.visibility,
      accountType: snapshot.accountType,
      profile: structuredClone(snapshot.profile),
      business: structuredClone(snapshot.business),
      contact: structuredClone(snapshot.contact),
      socials: structuredClone(snapshot.socials),
      sections: structuredClone(snapshot.sections),
      services: structuredClone(snapshot.services),
      products: structuredClone(snapshot.products),
      gallery: structuredClone(snapshot.gallery),
      portfolio: structuredClone(snapshot.portfolio),
      testimonials: structuredClone(snapshot.testimonials),
      hours: structuredClone(snapshot.hours),
      theme: structuredClone(snapshot.theme),
      publishedAt: snapshot.publishedAt,
    };
  }

  return {
    id: card.id,
    slug: card.slug,
    name: card.name,
    templateId: card.templateId,
    templateVersion: card.templateVersion ?? "1.0.0",
    visibility: card.visibility,
    accountType: card.accountType,
    profile: structuredClone(card.profile),
    business: structuredClone(card.business),
    contact: structuredClone(card.contact),
    socials: structuredClone(card.socials),
    sections: structuredClone(card.sections),
    services: structuredClone(card.services),
    products: structuredClone(card.products),
    gallery: structuredClone(card.gallery),
    portfolio: structuredClone(card.portfolio),
    testimonials: structuredClone(card.testimonials),
    hours: structuredClone(card.hours),
    theme: structuredClone(card.theme),
    publishedAt: card.publishedAt,
  };
}
