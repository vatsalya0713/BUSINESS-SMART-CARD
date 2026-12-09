import { addDomainSchema, linkDomainCardSchema } from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";
import type { DomainRecord } from "@/types";

import type { DomainService } from "../contracts/domain.contract";
import { mockCardService } from "./card.mock";
import { getMockDemoUser, isMockDemoSignedIn } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

let domainStore: DomainRecord[] = [
  {
    id: "dom_1",
    domain: "card.aditisharma.in",
    ownerId: "user_demo",
    cardId: "card_demo_1",
    cardName: "Aditi Sharma — Consulting",
    status: "verified",
    dnsTxtRecord: "bsc-verify=aditi9x21",
    verifiedAt: "2026-11-15T10:00:00+05:30",
    createdAt: "2026-11-14T14:20:00+05:30",
  },
];

export const mockDomainService = {
  async list(query = {}) {
    const q = query.search?.trim().toLowerCase();
    return clone(
      domainStore
        .filter((d) => !query.ownerId || d.ownerId === query.ownerId)
        .filter((d) => !query.organizationId || d.organizationId === query.organizationId)
        .filter((d) => !q || d.domain.toLowerCase().includes(q)),
    );
  },

  async add(input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to connect a custom domain.");
    }
    const parsed = addDomainSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid domain.");
    }
    if (domainStore.some((d) => d.domain.toLowerCase() === parsed.data.domain)) {
      return errResult("CONFLICT", "This custom domain is already configured.");
    }
    let cardName: string | undefined;
    if (parsed.data.cardId) {
      const card = await mockCardService.getById(parsed.data.cardId);
      cardName = card?.name;
    }
    const owner = getMockDemoUser();
    const record: DomainRecord = {
      id: `dom_${Date.now()}`,
      domain: parsed.data.domain,
      ownerId: owner.id,
      organizationId: parsed.data.organizationId,
      cardId: parsed.data.cardId,
      cardName,
      status: "pending",
      dnsTxtRecord: `bsc-verify=${Math.random().toString(36).slice(2, 10)}`,
      createdAt: new Date().toISOString(),
    };
    domainStore = [record, ...domainStore];
    return okResult(clone(record));
  },

  async verifyDns(id) {
    const idx = domainStore.findIndex((d) => d.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Domain record not found.");
    domainStore[idx] = {
      ...domainStore[idx],
      status: "verified",
      verifiedAt: new Date().toISOString(),
    };
    return okResult(clone(domainStore[idx]));
  },

  async remove(id) {
    const exists = domainStore.some((d) => d.id === id);
    if (!exists) return errResult("NOT_FOUND", "Domain record not found.");
    domainStore = domainStore.filter((d) => d.id !== id);
    return okResult(null);
  },

  async linkCard(id, cardId) {
    const parsed = linkDomainCardSchema.safeParse({ cardId });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid card linkage.");
    }
    const idx = domainStore.findIndex((d) => d.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Domain record not found.");

    let cardName: string | undefined;
    if (parsed.data.cardId) {
      const card = await mockCardService.getById(parsed.data.cardId);
      if (!card) return errResult("NOT_FOUND", "Target card not found.");
      cardName = card.name;
    }
    domainStore[idx] = {
      ...domainStore[idx],
      cardId: parsed.data.cardId ?? undefined,
      cardName,
    };
    return okResult(clone(domainStore[idx]));
  },
} satisfies DomainService;
