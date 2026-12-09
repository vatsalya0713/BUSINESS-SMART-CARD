import type { ServiceResult } from "@/services/errors";
import type { QrRecord } from "@/types";

export interface QrListQuery {
  cardId?: string;
  ownerId?: string;
  organizationId?: string;
  search?: string;
}

export interface CreateQrInput {
  label: string;
  cardId: string;
  organizationId?: string;
  fgColor: string;
  bgColor: string;
  hasLogo: boolean;
  logoAssetId?: string;
}

export type UpdateQrPatch = Partial<Pick<CreateQrInput, "label" | "fgColor" | "bgColor" | "hasLogo" | "logoAssetId">>;

export interface QrService {
  list(query?: QrListQuery): Promise<QrRecord[]>;
  getById(id: string): Promise<QrRecord | null>;
  create(input: CreateQrInput): Promise<ServiceResult<QrRecord>>;
  update(id: string, patch: UpdateQrPatch): Promise<ServiceResult<QrRecord>>;
  remove(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible helpers mapped to canonical card URL resolution. */
  listHistory(): Promise<QrRecord[]>;
  saveRecord(input: CreateQrInput): Promise<ServiceResult<QrRecord>>;
}
