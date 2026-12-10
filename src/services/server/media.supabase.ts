import "server-only";

import { randomUUID } from "node:crypto";

import {
  CARD_ASSETS_BUCKET,
  MAX_CARD_ASSET_BYTES,
  validateImageMagicBytes,
} from "@/lib/media-validation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createSignedUploadSchema } from "@/lib/validations";
import type { MediaService } from "@/services/contracts/media.contract";
import { errResult, okResult } from "@/services/errors";
import type { AllowedUploadMime, MediaPurpose } from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mimeToExt(mime: AllowedUploadMime): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

function buildSafeObjectPath(args: {
  userId: string;
  organizationId?: string;
  purpose: MediaPurpose;
  ext: string;
}): string {
  const safePurpose = args.purpose.replace(/[^a-z_]/g, "");
  const fileKey = `${randomUUID()}.${args.ext}`;
  if (args.organizationId) {
    return `orgs/${args.organizationId}/${safePurpose}/${fileKey}`;
  }
  return `users/${args.userId}/${safePurpose}/${fileKey}`;
}

export async function uploadValidatedCardAsset(params: {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  purpose: MediaPurpose;
  organizationId?: string;
}) {
  const ctx = await supabaseServerSessionService.getCurrentContext();
  if (!ctx) {
    return errResult<{ objectPath: string; signedUrl: string; mimeType: AllowedUploadMime }>(
      "UNAUTHENTICATED",
      "Sign in to upload card images.",
    );
  }

  if (params.organizationId) {
    if (!UUID_REGEX.test(params.organizationId)) {
      return errResult("VALIDATION_ERROR", "Invalid organization identifier.");
    }
    const mem = ctx.memberships.find(
      (m) => m.organizationId === params.organizationId && m.status === "active",
    );
    if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
      return errResult("FORBIDDEN", "Insufficient organization permissions to upload card assets.");
    }
  }

  const magic = validateImageMagicBytes(params.bytes, params.mimeType);
  if (!magic.ok) {
    return errResult("VALIDATION_ERROR", magic.error);
  }

  const objectPath = buildSafeObjectPath({
    userId: ctx.user.id,
    organizationId: params.organizationId,
    purpose: params.purpose,
    ext: magic.ext,
  });

  const supabase = await getSupabaseServerClient();
  const { error: uploadErr } = await supabase.storage
    .from(CARD_ASSETS_BUCKET)
    .upload(objectPath, params.bytes, {
      contentType: magic.mimeType,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadErr) {
    return errResult(
      "STORAGE_ERROR",
      "Unable to store image in card-assets bucket. Ensure migration 0008 storage policies are applied.",
    );
  }

  const { data: signedData, error: signErr } = await supabase.storage
    .from(CARD_ASSETS_BUCKET)
    .createSignedUrl(objectPath, 60 * 60 * 24 * 7);

  if (signErr || !signedData?.signedUrl) {
    return errResult("STORAGE_ERROR", "Asset uploaded, but signed URL generation failed.");
  }

  return okResult({
    objectPath,
    signedUrl: signedData.signedUrl,
    mimeType: magic.mimeType,
  });
}

export const supabaseServerMediaService: MediaService = {
  async createSignedUploadUrl(input) {
    const parsed = createSignedUploadSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid upload request.");
    }
    if (parsed.data.sizeBytes > MAX_CARD_ASSET_BYTES) {
      return errResult("VALIDATION_ERROR", "File exceeds the 2 MB upload limit.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to upload media.");

    if (parsed.data.organizationId) {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === parsed.data.organizationId && m.status === "active",
      );
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Insufficient organization permissions.");
      }
    }

    const objectPath = buildSafeObjectPath({
      userId: ctx.user.id,
      organizationId: parsed.data.organizationId,
      purpose: parsed.data.purpose,
      ext: mimeToExt(parsed.data.mimeType),
    });

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.storage
      .from(CARD_ASSETS_BUCKET)
      .createSignedUploadUrl(objectPath);

    if (error || !data?.signedUrl) {
      return errResult(
        "STORAGE_ERROR",
        "Unable to issue signed upload URL. Ensure migration 0008 bucket exists.",
      );
    }

    const { data: readSigned } = await supabase.storage
      .from(CARD_ASSETS_BUCKET)
      .createSignedUrl(objectPath, 60 * 60 * 24);

    return okResult({
      asset: {
        id: objectPath,
        ownerId: ctx.user.id,
        organizationId: parsed.data.organizationId,
        purpose: parsed.data.purpose,
        fileName: parsed.data.fileName,
        mimeType: parsed.data.mimeType,
        sizeBytes: parsed.data.sizeBytes,
        previewUrl: readSigned?.signedUrl ?? "",
        status: "pending",
        isTemporaryDemoAsset: false,
        createdAt: new Date().toISOString(),
      },
      uploadUrl: data.signedUrl,
      mode: "mock",
    });
  },

  async confirmUpload(input) {
    const objectPath = input.assetId.trim();
    if (!/^(users|orgs)\/[a-zA-Z0-9-]+\/[a-z_]+\/[a-zA-Z0-9.-]+\.(png|jpg|jpeg|webp)$/.test(objectPath)) {
      return errResult("VALIDATION_ERROR", "Invalid asset path.");
    }
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const { data: signed, error } = await supabase.storage
      .from(CARD_ASSETS_BUCKET)
      .createSignedUrl(objectPath, 60 * 60 * 24 * 7);

    if (error || !signed?.signedUrl) {
      return errResult("NOT_FOUND", "Uploaded object could not be verified.");
    }

    return okResult({
      id: objectPath,
      ownerId: ctx.user.id,
      purpose: "avatar",
      fileName: objectPath.split("/").pop() ?? "asset",
      mimeType: "image/png",
      sizeBytes: 0,
      previewUrl: signed.signedUrl,
      status: "confirmed",
      isTemporaryDemoAsset: false,
      createdAt: new Date().toISOString(),
    });
  },

  async getById(id: string) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return null;
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.storage
      .from(CARD_ASSETS_BUCKET)
      .createSignedUrl(id, 3600);
    if (error || !data?.signedUrl) return null;
    return {
      id,
      ownerId: ctx.user.id,
      purpose: "avatar",
      fileName: id.split("/").pop() ?? "asset",
      mimeType: "image/png",
      sizeBytes: 0,
      previewUrl: data.signedUrl,
      status: "confirmed",
      isTemporaryDemoAsset: false,
      createdAt: new Date().toISOString(),
    };
  },

  async remove(id: string) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");
    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.storage.from(CARD_ASSETS_BUCKET).remove([id]);
    if (error) {
      return errResult("FORBIDDEN", "Unable to remove storage asset.");
    }
    return okResult(null);
  },
};
