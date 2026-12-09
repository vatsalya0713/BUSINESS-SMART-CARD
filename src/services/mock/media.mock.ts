import { confirmUploadSchema, createSignedUploadSchema } from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";
import type { MediaAsset } from "@/types";

import type { MediaService } from "../contracts/media.contract";
import { getMockDemoUser, isMockDemoSignedIn } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

const mediaStore = new Map<string, MediaAsset>();

export const mockMediaService = {
  async createSignedUploadUrl(input) {
    if (!isMockDemoSignedIn()) {
      return errResult("UNAUTHENTICATED", "Sign in to upload media assets.");
    }
    const parsed = createSignedUploadSchema.safeParse(input);
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Unsupported or oversized image upload.",
      );
    }
    const user = getMockDemoUser();
    const asset: MediaAsset = {
      id: `media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: user.id,
      organizationId: parsed.data.organizationId,
      purpose: parsed.data.purpose,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      previewUrl: "",
      status: "pending",
      isTemporaryDemoAsset: true,
      createdAt: new Date().toISOString(),
    };
    mediaStore.set(asset.id, asset);
    return okResult({
      asset: clone(asset),
      uploadUrl: `https://mock-storage.local/upload/${asset.id}`,
      mode: "mock" as const,
    });
  },

  async confirmUpload(input) {
    const parsed = confirmUploadSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid upload confirmation.");
    }
    const asset = mediaStore.get(parsed.data.assetId);
    if (!asset) return errResult("NOT_FOUND", "Media upload session not found.");
    const confirmed: MediaAsset = {
      ...asset,
      status: "confirmed",
      previewUrl: parsed.data.previewUrl ?? asset.previewUrl,
    };
    mediaStore.set(confirmed.id, confirmed);
    return okResult(clone(confirmed));
  },

  async getById(id) {
    const asset = mediaStore.get(id) ?? null;
    return clone(asset);
  },

  async remove(id) {
    if (!mediaStore.has(id)) return errResult("NOT_FOUND", "Media asset not found.");
    mediaStore.delete(id);
    return okResult(null);
  },
} satisfies MediaService;
