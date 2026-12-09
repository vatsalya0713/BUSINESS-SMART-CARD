import { MOCK_QR_HISTORY, type QrRecord } from "@/mocks/qr";
import type { QrService } from "../contracts";

const clone = <T,>(v: T): T => structuredClone(v);

let qrStore: QrRecord[] = clone(MOCK_QR_HISTORY);

export const mockQrService: QrService = {
  async listHistory() {
    return clone(qrStore);
  },
  async saveRecord(input) {
    const record: QrRecord = {
      ...input,
      id: `qr_${Date.now()}`,
      scans: 0,
      createdAt: new Date().toISOString(),
    };
    qrStore = [record, ...qrStore];
    return { ok: true, data: clone(record) };
  },
};
