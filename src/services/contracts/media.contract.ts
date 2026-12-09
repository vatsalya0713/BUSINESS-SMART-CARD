import type { ServiceResult } from "@/services/errors";
import type { AllowedUploadMime, MediaAsset, MediaPurpose } from "@/types";

export interface CreateSignedUploadInput {
  fileName: string;
  mimeType: AllowedUploadMime;
  sizeBytes: number;
  purpose: MediaPurpose;
  organizationId?: string;
}

export interface SignedUploadResponse {
  asset: MediaAsset;
  uploadUrl: string;
  mode: "mock";
}

export interface ConfirmUploadInput {
  assetId: string;
  previewUrl?: string;
}

export interface MediaService {
  /** Rejects unsafe MIME types such as SVG before issuing a mock upload token. */
  createSignedUploadUrl(input: CreateSignedUploadInput): Promise<ServiceResult<SignedUploadResponse>>;
  confirmUpload(input: ConfirmUploadInput): Promise<ServiceResult<MediaAsset>>;
  getById(id: string): Promise<MediaAsset | null>;
  remove(id: string): Promise<ServiceResult<null>>;
}
