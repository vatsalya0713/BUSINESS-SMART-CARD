"use server";

import { ALLOWED_CARD_ASSET_MIMES } from "@/lib/media-validation";
import type { CreateSignedUploadInput } from "@/services/contracts/media.contract";
import { errResult } from "@/services/errors";
import { getServerServices } from "@/services/server";
import { uploadValidatedCardAsset } from "@/services/server/media.supabase";
import type { AllowedUploadMime, MediaPurpose } from "@/types";

export async function createSignedMediaUploadAction(input: CreateSignedUploadInput) {
  return getServerServices().media.createSignedUploadUrl(input);
}

export async function confirmMediaUploadAction(input: { assetId: string; previewUrl?: string }) {
  return getServerServices().media.confirmUpload(input);
}

export async function removeMediaAssetAction(id: string) {
  return getServerServices().media.remove(id);
}

/**
 * Direct FormData image upload action enforcing server-side auth, org permissions,
 * 2 MB size cap, SVG block, and binary magic-byte inspection.
 */
export async function uploadCardAssetAction(formData: FormData) {
  const file = formData.get("file");
  const rawPurpose = String(formData.get("purpose") ?? "avatar");
  const rawOrgId = formData.get("organizationId");
  const organizationId = typeof rawOrgId === "string" && rawOrgId.trim() ? rawOrgId.trim() : undefined;

  if (!(file instanceof File)) {
    return errResult("VALIDATION_ERROR", "Select an image file to upload.");
  }

  const validPurposes: readonly MediaPurpose[] = [
    "avatar",
    "logo",
    "cover",
    "gallery",
    "portfolio",
    "qr_logo",
  ];
  const purpose: MediaPurpose = (validPurposes as readonly string[]).includes(rawPurpose)
    ? (rawPurpose as MediaPurpose)
    : "avatar";

  if (!(ALLOWED_CARD_ASSET_MIMES as readonly string[]).includes(file.type)) {
    return errResult(
      "VALIDATION_ERROR",
      "Only PNG, JPEG, and WebP images are permitted (SVG and executable files are blocked).",
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  return uploadValidatedCardAsset({
    bytes: buffer,
    fileName: file.name,
    mimeType: file.type as AllowedUploadMime,
    purpose,
    organizationId,
  });
}
