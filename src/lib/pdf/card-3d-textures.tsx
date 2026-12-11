import { deflateSync } from "node:zlib";

import { ImageResponse } from "next/og";
import QRCode from "qrcode";

import { publicCardUrl } from "@/config/site";
import { initials } from "@/lib/format";
import {
  getSafeOgImageAssetUrl,
  resolveOgTemplatePalette,
  truncateOgText,
} from "@/lib/og/card-og";
import { isValidEmail, normalisePhone, prettyUrl, toSafeWebUrl } from "@/lib/safe-url";
import type { CardPublicView } from "@/types";

import { resolvePdfTemplateTheme } from "./pdf-templates";

export const CARD_3D_TEXTURE_WIDTH = 875;
export const CARD_3D_TEXTURE_HEIGHT = 500;

export interface U3DRgbColor {
  r: number;
  g: number;
  b: number;
}

export interface U3DMaterialSpec {
  ambient: U3DRgbColor;
  diffuse: U3DRgbColor;
  specular: U3DRgbColor;
  emissive: U3DRgbColor;
  reflectivity: number;
  opacity: number;
}

export interface Card3DMaterialProfile {
  front: U3DMaterialSpec;
  back: U3DMaterialSpec;
  edge: U3DMaterialSpec;
}

export interface Card3DFaceTextures {
  frontPng: Uint8Array;
  backPng: Uint8Array;
  width: number;
  height: number;
  renderedWith: "satori" | "fallback";
}

const MAX_ASSET_BYTES = 1_572_864;
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/jpg"]);

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function mixRgb(a: U3DRgbColor, b: U3DRgbColor, t: number): U3DRgbColor {
  const w = clamp01(t);
  return {
    r: clamp01(a.r * (1 - w) + b.r * w),
    g: clamp01(a.g * (1 - w) + b.g * w),
    b: clamp01(a.b * (1 - w) + b.b * w),
  };
}

/**
 * Resolves realistic front, back, and metallic/branded edge material parameters
 * for U3D Phong shading (`0xFFFFFF54`) from the card's template & finish overrides.
 */
export function resolveCard3DMaterialProfile(card: CardPublicView): Card3DMaterialProfile {
  const theme = resolvePdfTemplateTheme(card);
  const finish = card.theme?.cardFinish ?? "matte";
  const preset = card.theme?.cardMaterialPreset;

  const isGlossy = finish === "glossy" || preset === "silver" || preset === "pearl-white";
  const isMetallic =
    finish === "metallic" ||
    finish === "brushed-metal" ||
    finish === "gold-foil" ||
    preset === "metallic-gold" ||
    preset === "matte-black";

  const surfaceColor: U3DRgbColor = {
    r: theme.surface.red,
    g: theme.surface.green,
    b: theme.surface.blue,
  };
  const accentColor: U3DRgbColor = {
    r: theme.accent.red,
    g: theme.accent.green,
    b: theme.accent.blue,
  };
  const borderColor: U3DRgbColor = {
    r: theme.border.red,
    g: theme.border.green,
    b: theme.border.blue,
  };

  // For Lit Texture Shaders (`Replace` / modulated diffuse), keeping diffuse near white
  // preserves crisp printed texture artwork while subtle specular highlights convey finish.
  const faceReflectivity = isGlossy ? 0.34 : isMetallic ? 0.22 : 0.14;
  const faceSpecular = isMetallic
    ? mixRgb({ r: 0.72, g: 0.65, b: 0.48 }, accentColor, 0.35)
    : isGlossy
      ? { r: 0.68, g: 0.7, b: 0.75 }
      : { r: 0.24, g: 0.24, b: 0.24 };

  const edgeBase =
    theme.templateId === "noir-luxe" || preset === "metallic-gold"
      ? { r: 0.78, g: 0.6, b: 0.26 } // Brushed champagne gold foil rim
      : mixRgb(accentColor, borderColor, theme.isDark ? 0.28 : 0.48);

  const rimReflectivity = isMetallic || theme.templateId === "noir-luxe" ? 0.72 : 0.42;

  return {
    front: {
      ambient: { r: 0.48, g: 0.48, b: 0.48 },
      diffuse: { r: 1, g: 1, b: 1 },
      specular: faceSpecular,
      emissive: mixRgb({ r: 0.22, g: 0.22, b: 0.22 }, surfaceColor, 0.15),
      reflectivity: faceReflectivity,
      opacity: 1,
    },
    back: {
      ambient: { r: 0.48, g: 0.48, b: 0.48 },
      diffuse: { r: 1, g: 1, b: 1 },
      specular: faceSpecular,
      emissive: mixRgb({ r: 0.22, g: 0.22, b: 0.22 }, surfaceColor, 0.15),
      reflectivity: faceReflectivity,
      opacity: 1,
    },
    edge: {
      ambient: mixRgb(edgeBase, { r: 0.2, g: 0.2, b: 0.2 }, 0.35),
      diffuse: edgeBase,
      specular: { r: 0.92, g: 0.86, b: 0.68 },
      emissive: mixRgb(edgeBase, { r: 0, g: 0, b: 0 }, 0.72),
      reflectivity: rimReflectivity,
      opacity: 1,
    },
  };
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data[i]!;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + payload.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, payload.length, false);
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(payload, 8);
  const crcInput = out.subarray(4, 8 + payload.length);
  view.setUint32(8 + payload.length, crc32(crcInput), false);
  return out;
}

/**
 * Pure TypeScript deterministic RGBA PNG encoder used only as a resilience fallback
 * when Satori/WASM is unavailable in restricted unit test environments.
 */
export function encodeSolidCardPng(
  width: number,
  height: number,
  bg: U3DRgbColor,
  accent: U3DRgbColor,
): Uint8Array {
  const rowBytes = 1 + width * 4;
  const raw = new Uint8Array(rowBytes * height);

  const bgR = Math.round(clamp01(bg.r) * 255);
  const bgG = Math.round(clamp01(bg.g) * 255);
  const bgB = Math.round(clamp01(bg.b) * 255);
  const acR = Math.round(clamp01(accent.r) * 255);
  const acG = Math.round(clamp01(accent.g) * 255);
  const acB = Math.round(clamp01(accent.b) * 255);

  const barRows = Math.max(4, Math.floor(height * 0.03));

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowBytes;
    raw[rowStart] = 0; // filter none
    const isAccentBand = y < barRows;
    const r = isAccentBand ? acR : bgR;
    const g = isAccentBand ? acG : bgG;
    const b = isAccentBand ? acB : bgB;
    for (let x = 0; x < width; x += 1) {
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw);
  const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makePngChunk("IHDR", ihdr);
  const idatChunk = makePngChunk("IDAT", compressed);
  const iendChunk = makePngChunk("IEND", new Uint8Array(0));

  const total = sig.length + ihdrChunk.length + idatChunk.length + iendChunk.length;
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of [sig, ihdrChunk, idatChunk, iendChunk]) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

async function fetchSafeAssetDataUri(rawUrl?: string): Promise<string | null> {
  const safeUrl = getSafeOgImageAssetUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const res = await fetch(safeUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return null;

    const rawType = (res.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
    if (!rawType || !ALLOWED_IMAGE_MIME.has(rawType)) return null;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_ASSET_BYTES) return null;

    const mime = rawType === "image/jpg" ? "image/jpeg" : rawType;
    return `data:${mime};base64,${Buffer.from(buffer).toString("base64")}`;
  } catch {
    return null;
  }
}

function buildPublicUrlForCard(slug: string, origin?: string): string {
  if (!origin) return publicCardUrl(slug);
  const cleanOrigin = origin.replace(/\/+$/, "");
  return `${cleanOrigin}/v/${encodeURIComponent(slug)}`;
}

async function generateCardQrDataUri(url: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#101F3C", light: "#FFFFFF" },
    });
  } catch {
    return null;
  }
}

/**
 * Renders full-bleed `875 × 500` PNG front and back texture maps tailored to each
 * of the 16 templates using the published card data (no draft/private leakage).
 */
export async function renderCard3DFaceTextures(
  card: CardPublicView,
  options: { origin?: string } = {},
): Promise<Card3DFaceTextures> {
  const theme = resolvePdfTemplateTheme(card);
  const palette = resolveOgTemplatePalette(card);
  const fullName =
    truncateOgText(card.profile.fullName, 36) ||
    truncateOgText(card.name, 36) ||
    "Digital Business Card";
  const designation = truncateOgText(card.profile.designation, 52);
  const companyName =
    truncateOgText(card.business.companyName, 40) || "Independent Professional";
  const tagline = truncateOgText(card.business.tagline, 78);
  const cardUrl = buildPublicUrlForCard(card.slug, options.origin);
  const shortUrl = prettyUrl(cardUrl);
  const avatarInitials = initials(fullName) || "BC";
  const companyInitials = initials(companyName) || "B";

  const safePhone = normalisePhone(card.contact.phone)
    ? truncateOgText(card.contact.phone, 28)
    : "";
  const safeWa = normalisePhone(card.contact.whatsapp)
    ? truncateOgText(card.contact.whatsapp, 28)
    : "";
  const safeEmail = isValidEmail(card.contact.email)
    ? truncateOgText(card.contact.email, 40)
    : "";
  const safeWeb = toSafeWebUrl(card.contact.website)
    ? truncateOgText(prettyUrl(card.contact.website), 36)
    : "";
  const safeAddress = truncateOgText(card.contact.address, 44);
  const safeSocials = card.socials
    .filter((s) => Boolean(toSafeWebUrl(s.url)))
    .slice(0, 4)
    .map((s) => s.platform.toUpperCase());

  const [photoUri, logoUri, qrUri] = await Promise.all([
    fetchSafeAssetDataUri(card.profile.photoUrl),
    fetchSafeAssetDataUri(card.business.logoUrl),
    generateCardQrDataUri(cardUrl),
  ]);

  try {
    const frontResponse = new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: palette.cardBg,
            color: palette.textColor,
            fontFamily: "sans-serif",
            position: "relative",
          }}
        >
          {/* Top Metallic Accent Foil Strip */}
          <div
            style={{
              width: "100%",
              height: "10px",
              background: palette.accentColor,
              display: "flex",
            }}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flex: 1,
              padding: "36px 52px 34px 52px",
            }}
          >
            {/* Header Row: Brand Logo + Company + Edition */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                {logoUri ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                  <img
                    src={logoUri}
                    alt={`${companyName} logo`}
                    width={52}
                    height={52}
                    style={{
                      width: "52px",
                      height: "52px",
                      borderRadius: "12px",
                      border: `2px solid ${palette.borderColor}`,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "52px",
                      height: "52px",
                      borderRadius: "12px",
                      background: palette.badgeBg,
                      border: `2px solid ${palette.borderColor}`,
                      color: palette.accentColor,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "24px",
                      fontWeight: 700,
                    }}
                  >
                    {companyInitials}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span
                    style={{
                      fontSize: "24px",
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      color: palette.accentColor,
                    }}
                  >
                    {companyName.toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontSize: "13px",
                      letterSpacing: "0.18em",
                      color: palette.mutedColor,
                      marginTop: "2px",
                    }}
                  >
                    {palette.editionLabel}
                  </span>
                </div>
              </div>

              {/* NFC / Interactive Indicator */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 16px",
                  borderRadius: "999px",
                  background: palette.badgeBg,
                  border: `1px solid ${palette.borderColor}`,
                  color: palette.badgeText,
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                }}
              >
                SMART 3D CARD
              </div>
            </div>

            {/* Center Identity Block */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "32px",
                width: "100%",
              }}
            >
              {photoUri ? (
                // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                <img
                  src={photoUri}
                  alt={fullName}
                  width={136}
                  height={136}
                  style={{
                    width: "136px",
                    height: "136px",
                    borderRadius: "999px",
                    border: `4px solid ${palette.accentColor}`,
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "136px",
                    height: "136px",
                    borderRadius: "999px",
                    background: palette.avatarBg,
                    border: `4px solid ${palette.accentColor}`,
                    color: palette.avatarText,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "48px",
                    fontWeight: 700,
                  }}
                >
                  {avatarInitials}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                }}
              >
                <span
                  style={{
                    fontSize: "48px",
                    fontWeight: 700,
                    lineHeight: 1.08,
                    color: palette.textColor,
                  }}
                >
                  {fullName}
                </span>
                {designation ? (
                  <span
                    style={{
                      fontSize: "24px",
                      fontWeight: 600,
                      color: palette.accentColor,
                      marginTop: "8px",
                    }}
                  >
                    {designation}
                  </span>
                ) : null}
                {tagline ? (
                  <span
                    style={{
                      fontSize: "17px",
                      color: palette.mutedColor,
                      marginTop: "10px",
                      lineHeight: 1.3,
                    }}
                  >
                    {tagline}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Footer Row */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: `1px solid ${palette.borderColor}`,
                paddingTop: "16px",
                width: "100%",
              }}
            >
              <span
                style={{
                  fontSize: "16px",
                  color: palette.mutedColor,
                  letterSpacing: "0.04em",
                }}
              >
                {shortUrl}
              </span>
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: palette.accentColor,
                }}
              >
                ROTATE CARD FOR CONTACT & QR
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: CARD_3D_TEXTURE_WIDTH,
        height: CARD_3D_TEXTURE_HEIGHT,
      },
    );

    const contactRows = [
      safePhone ? { label: "CALL", value: safePhone } : null,
      safeWa ? { label: "WHATSAPP", value: safeWa } : null,
      safeEmail ? { label: "EMAIL", value: safeEmail } : null,
      safeWeb ? { label: "WEBSITE", value: safeWeb } : null,
      safeAddress ? { label: "ADDRESS", value: safeAddress } : null,
    ].filter((r): r is { label: string; value: string } => Boolean(r));

    const backResponse = new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: palette.cardBg,
            color: palette.textColor,
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "10px",
              background: palette.accentColor,
              display: "flex",
            }}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flex: 1,
              padding: "30px 48px 28px 48px",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: `1px solid ${palette.borderColor}`,
                paddingBottom: "14px",
                width: "100%",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "21px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: palette.accentColor,
                  }}
                >
                  {companyName.toUpperCase()}
                </span>
                <span
                  style={{
                    fontSize: "13px",
                    color: palette.mutedColor,
                    marginTop: "2px",
                  }}
                >
                  {fullName}
                  {designation ? ` · ${designation}` : ""}
                </span>
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: palette.badgeText,
                  background: palette.badgeBg,
                  border: `1px solid ${palette.borderColor}`,
                  borderRadius: "999px",
                  padding: "6px 14px",
                }}
              >
                {palette.editionLabel}
              </span>
            </div>

            {/* Split QR + Contact Info */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "36px",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    width: "196px",
                    height: "196px",
                    borderRadius: "18px",
                    background: "#FFFFFF",
                    border: `2px solid ${palette.borderColor}`,
                    padding: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {qrUri ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                    <img
                      src={qrUri}
                      alt={`QR code for ${fullName}`}
                      width={170}
                      height={170}
                      style={{ width: "170px", height: "170px" }}
                    />
                  ) : (
                    <span style={{ fontSize: "18px", fontWeight: 700, color: "#101F3C" }}>
                      SCAN QR
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    color: palette.accentColor,
                  }}
                >
                  SCAN TO CONNECT
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  flex: 1,
                }}
              >
                {contactRows.map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 16px",
                      borderRadius: "10px",
                      background: palette.badgeBg,
                      border: `1px solid ${palette.borderColor}`,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        color: palette.accentColor,
                        minWidth: "104px",
                      }}
                    >
                      {row.label}
                    </span>
                    <span
                      style={{
                        fontSize: "17px",
                        fontWeight: 600,
                        color: palette.textColor,
                      }}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
                {contactRows.length === 0 ? (
                  <div
                    style={{
                      display: "flex",
                      padding: "14px 16px",
                      borderRadius: "10px",
                      background: palette.badgeBg,
                      border: `1px solid ${palette.borderColor}`,
                      fontSize: "16px",
                      color: palette.textColor,
                    }}
                  >
                    Scan the QR code or click Save Contact to connect.
                  </div>
                ) : null}
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: `1px solid ${palette.borderColor}`,
                paddingTop: "12px",
                width: "100%",
              }}
            >
              <span
                style={{
                  fontSize: "15px",
                  color: palette.mutedColor,
                }}
              >
                {`/${card.slug}`}
              </span>
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  color: palette.accentColor,
                }}
              >
                {safeSocials.length > 0 ? safeSocials.join(" · ") : "BUSINESS SMART CARD"}
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: CARD_3D_TEXTURE_WIDTH,
        height: CARD_3D_TEXTURE_HEIGHT,
      },
    );

    const [frontAb, backAb] = await Promise.all([
      frontResponse.arrayBuffer(),
      backResponse.arrayBuffer(),
    ]);

    return {
      frontPng: new Uint8Array(frontAb),
      backPng: new Uint8Array(backAb),
      width: CARD_3D_TEXTURE_WIDTH,
      height: CARD_3D_TEXTURE_HEIGHT,
      renderedWith: "satori",
    };
  } catch {
    const surfaceRgb: U3DRgbColor = {
      r: theme.surface.red,
      g: theme.surface.green,
      b: theme.surface.blue,
    };
    const accentRgb: U3DRgbColor = {
      r: theme.accent.red,
      g: theme.accent.green,
      b: theme.accent.blue,
    };
    const secondaryRgb: U3DRgbColor = {
      r: theme.surfaceSecondary.red,
      g: theme.surfaceSecondary.green,
      b: theme.surfaceSecondary.blue,
    };

    return {
      frontPng: encodeSolidCardPng(
        CARD_3D_TEXTURE_WIDTH,
        CARD_3D_TEXTURE_HEIGHT,
        surfaceRgb,
        accentRgb,
      ),
      backPng: encodeSolidCardPng(
        CARD_3D_TEXTURE_WIDTH,
        CARD_3D_TEXTURE_HEIGHT,
        secondaryRgb,
        accentRgb,
      ),
      width: CARD_3D_TEXTURE_WIDTH,
      height: CARD_3D_TEXTURE_HEIGHT,
      renderedWith: "fallback",
    };
  }
}
