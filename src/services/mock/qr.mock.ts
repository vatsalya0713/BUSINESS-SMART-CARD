import { publicCardUrl } from "@/config/site";
import { createQrRecordSchema, updateQrRecordSchema } from "@/lib/validations";
import { MOCK_QR_HISTORY } from "@/mocks/qr";
import { errResult, okResult } from "@/services/errors";
import type { QrRecord } from "@/types";

import type { QrService } from "../contracts/qr.contract";
import { mockCardService } from "./card.mock";
import { getMockDemoUser } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

let qrStore: QrRecord[] = clone(MOCK_QR_HISTORY);

async function resolveDynamicTarget(record: QrRecord): Promise<QrRecord> {
  const card = await mockCardService.getById(record.cardId);
  if (!card) return clone(record);
  return {
    ...clone(record),
    cardName: card.name,
    slug: card.slug,
    targetUrl: publicCardUrl(card.slug),
  };
}

export const mockQrService = {
  async list(query = {}) {
    const q = query.search?.trim().toLowerCase();
    const filtered = qrStore
      .filter((r) => !query.cardId || r.cardId === query.cardId)
      .filter((r) => !query.ownerId || !r.ownerId || r.ownerId === query.ownerId)
      .filter((r) => !query.organizationId || r.organizationId === query.organizationId)
      .filter((r) => !q || r.label.toLowerCase().includes(q) || r.cardName.toLowerCase().includes(q));
    return Promise.all(filtered.map(resolveDynamicTarget));
  },

  async getById(id) {
    const found = qrStore.find((r) => r.id === id);
    if (!found) return null;
    return resolveDynamicTarget(found);
  },

  async create(input) {
    const parsed = createQrRecordSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid QR configuration.");
    }
    const card = await mockCardService.getById(parsed.data.cardId);
    if (!card) {
      return errResult("NOT_FOUND", "Associated business card could not be found.");
    }
    const owner = getMockDemoUser();
    const record: QrRecord = {
      id: `qr_${Date.now()}`,
      label: parsed.data.label,
      cardId: card.id,
      cardName: card.name,
      slug: card.slug,
      targetUrl: publicCardUrl(card.slug),
      ownerId: owner.id,
      organizationId: parsed.data.organizationId ?? card.organizationId,
      fgColor: parsed.data.fgColor,
      bgColor: parsed.data.bgColor,
      hasLogo: parsed.data.hasLogo,
      logoAssetId: parsed.data.logoAssetId,
      scans: 0,
      createdAt: new Date().toISOString(),
    };
    qrStore = [record, ...qrStore];
    return okResult(clone(record));
  },

  async update(id, patch) {
    const parsed = updateQrRecordSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid QR update.");
    }
    const idx = qrStore.findIndex((r) => r.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "QR record not found.");
    qrStore[idx] = {
      ...qrStore[idx],
      ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
      ...(parsed.data.fgColor !== undefined ? { fgColor: parsed.data.fgColor } : {}),
      ...(parsed.data.bgColor !== undefined ? { bgColor: parsed.data.bgColor } : {}),
      ...(parsed.data.hasLogo !== undefined ? { hasLogo: parsed.data.hasLogo } : {}),
      ...(parsed.data.logoAssetId !== undefined
        ? { logoAssetId: parsed.data.logoAssetId ?? undefined }
        : {}),
    };
    return okResult(await resolveDynamicTarget(qrStore[idx]));
  },

  async remove(id) {
    const exists = qrStore.some((r) => r.id === id);
    if (!exists) return errResult("NOT_FOUND", "QR record not found.");
    qrStore = qrStore.filter((r) => r.id !== id);
    return okResult(null);
  },

  async listHistory() {
    return this.list();
  },

  async saveRecord(input) {
    return this.create(input);
  },
} satisfies QrService;
