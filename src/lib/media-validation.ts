import type { AllowedUploadMime } from "@/types";

export const CARD_ASSETS_BUCKET = "card-assets";
export const MAX_CARD_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_CARD_ASSET_MIMES: readonly AllowedUploadMime[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

/**
 * Validates actual file magic bytes against declared MIME type to block spoofed
 * extensions and dangerous SVG / HTML / script payloads.
 */
export function validateImageMagicBytes(
  bytes: Uint8Array,
  declaredMime: string,
): { ok: true; mimeType: AllowedUploadMime; ext: "png" | "jpg" | "webp" } | { ok: false; error: string } {
  if (!(ALLOWED_CARD_ASSET_MIMES as readonly string[]).includes(declaredMime)) {
    return {
      ok: false,
      error: "Only PNG, JPEG, and WebP images are permitted (SVG and executable files are blocked).",
    };
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_CARD_ASSET_BYTES) {
    return {
      ok: false,
      error: "Image must be between 1 byte and 2 MB.",
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (declaredMime === "image/png") {
    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;
    return isPng
      ? { ok: true, mimeType: "image/png", ext: "png" }
      : { ok: false, error: "File contents do not match a valid PNG image." };
  }

  // JPEG: FF D8 FF
  if (declaredMime === "image/jpeg") {
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    return isJpeg
      ? { ok: true, mimeType: "image/jpeg", ext: "jpg" }
      : { ok: false, error: "File contents do not match a valid JPEG image." };
  }

  // WebP: RIFF....WEBP
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50; // P
  return isWebp
    ? { ok: true, mimeType: "image/webp", ext: "webp" }
    : { ok: false, error: "File contents do not match a valid WebP image." };
}
