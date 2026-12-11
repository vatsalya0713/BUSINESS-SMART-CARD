import { existsSync, readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

import { ImageResponse } from "next/og";
import QRCode from "qrcode";

import { publicCardUrl } from "@/config/site";
import {
  type PhysicalCardAppearance,
  type Template3DLayoutVariant,
  resolvePhysicalCardAppearance,
} from "@/features/card-3d/materials";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { initials } from "@/lib/format";
import { getSafeOgImageAssetUrl, truncateOgText } from "@/lib/og/card-og";
import {
  directionsHref,
  isValidEmail,
  mailtoHref,
  normalisePhone,
  prettyUrl,
  telHref,
  toSafeWebUrl,
  whatsappHref,
} from "@/lib/safe-url";
import { buildWhatsAppPdfContactMessage } from "@/lib/share";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

export const EXACT_CARD_WIDTH = 1400;
export const EXACT_CARD_HEIGHT = 800;

export type ExactCardHotspotKind =
  | "qr"
  | "vcard"
  | "phone"
  | "whatsapp"
  | "email"
  | "website"
  | "directions"
  | "social";

export interface ExactCardHotspot {
  kind: ExactCardHotspotKind;
  label: string;
  uri: string;
  /** Normalized top-left coordinates (`0..1`) relative to the rendered `1400 × 800` card PNG. */
  box: { x: number; y: number; w: number; h: number };
}

export interface RenderedExactWebsiteCardFaces {
  frontPng: Uint8Array;
  backPng: Uint8Array;
  width: number;
  height: number;
  templateName: string;
  appearance: PhysicalCardAppearance;
  backHotspots: ExactCardHotspot[];
  renderedWith: "satori" | "fallback";
}

interface SatoriFontSpec {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700;
  style: "normal";
}

const MAX_ASSET_BYTES = 1_572_864;
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/jpg"]);
let cachedFontsPromise: Promise<SatoriFontSpec[]> | null = null;

async function fetchGoogleFontTtf(
  familyQuery: string,
  name: string,
  weight: 400 | 600 | 700,
): Promise<SatoriFontSpec | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=${familyQuery}:wght@${weight}&display=swap`,
      {
        headers: {
          // Legacy client UA causes Google Fonts CSS endpoint to serve direct .ttf URLs compatible with Satori
          "User-Agent": "Wget/1.21",
        },
        signal: AbortSignal.timeout(2200),
      },
    );
    if (!cssRes.ok) return null;
    const cssText = await cssRes.text();
    const match = cssText.match(/url\((https:\/\/[^)]+\.ttf)\)/i);
    if (!match?.[1]) return null;
    const fontRes = await fetch(match[1], { signal: AbortSignal.timeout(2200) });
    if (!fontRes.ok) return null;
    const data = await fontRes.arrayBuffer();
    if (data.byteLength < 1024) return null;
    return { name, data, weight, style: "normal" };
  } catch {
    return null;
  }
}

function loadLocalFontFallback(
  candidates: readonly string[],
  name: string,
  weight: 400 | 600 | 700,
): SatoriFontSpec | null {
  for (const path of candidates) {
    try {
      if (!existsSync(path)) continue;
      const buf = readFileSync(path);
      if (buf.byteLength < 1024) continue;
      const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return { name, data: arrayBuffer, weight, style: "normal" };
    } catch {
      // Ignore unreadable system font path
    }
  }
  return null;
}

async function loadStudioFonts(): Promise<SatoriFontSpec[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      const [inter400, inter600, inter700, playfair600, cormorant600] = await Promise.all([
        fetchGoogleFontTtf("Inter", "Inter", 400),
        fetchGoogleFontTtf("Inter", "Inter", 600),
        fetchGoogleFontTtf("Inter", "Inter", 700),
        fetchGoogleFontTtf("Playfair+Display", "Playfair Display", 600),
        fetchGoogleFontTtf("Cormorant+Garamond", "Cormorant Garamond", 600),
      ]);
      const specs = [
        inter400 ??
          loadLocalFontFallback(
            ["/System/Library/Fonts/Supplemental/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],
            "Inter",
            400,
          ),
        inter600 ??
          loadLocalFontFallback(
            ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
            "Inter",
            600,
          ),
        inter700 ??
          loadLocalFontFallback(
            ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
            "Inter",
            700,
          ),
        playfair600 ??
          loadLocalFontFallback(
            ["/System/Library/Fonts/Supplemental/Georgia Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"],
            "Playfair Display",
            600,
          ),
        cormorant600 ??
          loadLocalFontFallback(
            ["/System/Library/Fonts/Supplemental/Georgia Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"],
            "Cormorant Garamond",
            600,
          ),
      ].filter((f): f is SatoriFontSpec => Boolean(f));
      if (specs.length === 0) {
        cachedFontsPromise = null;
      }
      return specs;
    })();
  }
  return cachedFontsPromise;
}

function findTemplateForCard(card: CardPublicView | BusinessCard): TemplateDefinition {
  const match = TEMPLATE_REGISTRY.find((t) => t.id === card.templateId);
  if (match) return match;
  return {
    id: card.templateId || "aurora",
    slug: card.templateId || "aurora",
    name: "Business Card",
    category: "minimal",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "aurora",
    tier: "free",
    layout: "cover-centered",
    recommendedFor: ["consultant"],
    supportedSections: ["about", "contact", "social"],
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
      description: "Default card template",
      tags: ["Card"],
    },
    popularity: 80,
    createdAt: "2026-01-01",
    status: "published",
  };
}

function buildPublicUrlForCard(slug: string, origin?: string): string {
  if (!origin) return publicCardUrl(slug);
  return `${origin.replace(/\/+$/, "")}/v/${encodeURIComponent(slug)}`;
}

function buildPublicVCardUrlForCard(slug: string, origin?: string): string {
  if (!origin) return `${publicCardUrl(slug).replace(/\/v\/[^/]+$/, "")}/api/cards/${encodeURIComponent(slug)}/vcard`;
  return `${origin.replace(/\/+$/, "")}/api/cards/${encodeURIComponent(slug)}/vcard`;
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

/** Extracts Satori-safe linear-gradient or hex fill from CSS multi-background strings. */
function toSatoriSafeBackground(cssBg: string, fallbackBase: string): string {
  const linIdx = cssBg.lastIndexOf("linear-gradient(");
  if (linIdx >= 0) {
    return cssBg.slice(linIdx);
  }
  if (cssBg.startsWith("#") || cssBg.startsWith("rgb")) return cssBg;
  return `linear-gradient(145deg, ${fallbackBase} 0%, #090C12 100%)`;
}

function parseHexToRgba(hexOrColor: string, alpha: number): string {
  const m = hexOrColor.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m?.[1]) return hexOrColor;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderSatoriBrandEmblem(variant: Template3DLayoutVariant, color: string, size: number) {
  const sw = "1.65";
  let inner: React.ReactNode;
  switch (variant) {
    case "clinic-care-seal":
      inner = (
        <>
          <circle cx="18" cy="18" r="15" stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M15.2 9.5h5.6v5.7h5.7v5.6h-5.7v5.7h-5.6v-5.7H9.5v-5.6h5.7V9.5Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        </>
      );
      break;
    case "noir-luxe-foil":
      inner = (
        <>
          <path d="M18 4 31 18 18 32 5 18 18 4Z" stroke={color} strokeWidth="1.35" />
          <path d="M12 23V13l6 7 6-7v10" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      break;
    case "estate-prime-crest":
      inner = (
        <>
          <path d="M6 16.5 18 7l12 9.5M9.5 15v13h17V15M15 28v-7h6v7" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <line x1="6" y1="28.5" x2="30" y2="28.5" stroke={color} strokeWidth="1.35" />
        </>
      );
      break;
    case "meridian-band":
      inner = (
        <>
          <circle cx="18" cy="18" r="13.5" stroke={color} strokeWidth="1.35" />
          <ellipse cx="18" cy="18" rx="6.2" ry="13.5" stroke={color} strokeWidth="1.15" />
          <line x1="4.8" y1="18" x2="31.2" y2="18" stroke={color} strokeWidth="1.15" />
          <circle cx="18" cy="18" r="2.1" fill={color} />
        </>
      );
      break;
    case "aurora-prism":
      inner = (
        <>
          <polygon points="18,4 30,11 30,25 18,32 6,25 6,11" stroke={color} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M12.2 24.5 18 10.5l5.8 14M14.4 20.2h7.2" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="7.5" r="1.1" fill={color} />
        </>
      );
      break;
    case "slate-precision":
      inner = (
        <>
          <path d="M18 5 29 11.5v13L18 31 7 24.5v-13L18 5Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M18 5v13l11 6.5M18 18 7 24.5" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
        </>
      );
      break;
    case "canvas-editorial":
      inner = (
        <>
          <rect x="6" y="7" width="24" height="22" rx="2" stroke={color} strokeWidth="1.45" />
          <line x1="12" y1="7" x2="12" y2="29" stroke={color} strokeWidth="1.2" />
          <line x1="16" y1="14" x2="25" y2="14" stroke={color} strokeWidth="1.4" />
          <line x1="16" y1="19" x2="23" y2="19" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
        </>
      );
      break;
    case "scholar-archive":
      inner = (
        <>
          <path d="M8 9.5c3.5 0 7 .9 10 2.7 3-1.8 6.5-2.7 10-2.7v17c-3.5 0-7 .9-10 2.7-3-1.8-6.5-2.7-10-2.7v-17Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="18" y1="12.2" x2="18" y2="29.2" stroke={color} strokeWidth="1.3" />
        </>
      );
      break;
    case "hearth-craft":
      inner = (
        <>
          <path d="M18 6c-3 5-8 8.4-8 14.2a8 8 0 1 0 16 0C26 14.4 21 11 18 6Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M18 15.5c-1.5 2.3-3.2 3.8-3.2 6.2a3.2 3.2 0 1 0 6.4 0c0-2.4-1.7-3.9-3.2-6.2Z" stroke={color} strokeOpacity="0.65" strokeWidth="1.25" />
        </>
      );
      break;
    case "counsel-monogram":
      inner = (
        <>
          <line x1="18" y1="6.5" x2="18" y2="28.5" stroke={color} strokeWidth={sw} />
          <line x1="9" y1="11.5" x2="27" y2="11.5" stroke={color} strokeWidth={sw} />
          <path d="m9 11.5-3.2 7.5h6.4L9 11.5ZM27 11.5l-3.2 7.5h6.4L27 11.5Z" stroke={color} strokeWidth="1.25" strokeLinejoin="round" />
          <line x1="12" y1="28.5" x2="24" y2="28.5" stroke={color} strokeWidth={sw} />
        </>
      );
      break;
    case "terminal-cli":
      inner = (
        <>
          <rect x="5.5" y="7.5" width="25" height="21" rx="3.5" stroke={color} strokeWidth="1.45" />
          <path d="m11.5 14.5 4.2 3.5-4.2 3.5M18 21.5h6.5" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      break;
    case "ledger-vault":
      inner = (
        <>
          <path d="M18 5.5 28.5 9.8v8.4c0 6.2-4.4 10.6-10.5 12.6C11.9 28.8 7.5 24.4 7.5 18.2V9.8L18 5.5Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <circle cx="18" cy="17.5" r="3.6" stroke={color} strokeWidth="1.35" />
        </>
      );
      break;
    case "studio-folio-frame":
      inner = (
        <>
          <path d="M11 6v19h19M6 11h19v19" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="18" r="2.2" fill={color} />
        </>
      );
      break;
    case "zen-minimal":
      inner = (
        <>
          <path d="M24.2 8.8A11.2 11.2 0 1 0 28.8 18" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="18" cy="18" r="2.1" fill={color} fillOpacity="0.6" />
        </>
      );
      break;
    case "verve-gradient":
      inner = (
        <>
          <path d="M7 22c3.5-8.5 8-12 11-4 3 8 7.5 4.5 11-4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="27" cy="11" r="2" fill={color} />
        </>
      );
      break;
    case "atelier-couture":
    default:
      inner = (
        <>
          <path d="M18 4.2 31.8 18 18 31.8 4.2 18 18 4.2Z" stroke={color} strokeWidth="1.2" />
          <path d="M18 8.4 27.6 18 18 27.6 8.4 18 18 8.4Z" stroke={color} strokeOpacity="0.58" strokeWidth="0.95" />
          <path d="M13 22 18 10.5 23 22M14.8 18.4h6.4" stroke={color} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="24.2" r="1.3" fill={color} />
        </>
      );
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      {inner}
    </svg>
  );
}

function renderSatoriPrintedArtwork(
  variant: Template3DLayoutVariant,
  accentColor: string,
  foilColor: string | undefined,
  borderColor: string,
  isDark: boolean,
) {
  const foilStroke = foilColor ?? accentColor;

  switch (variant) {
    case "noir-luxe-foil":
    case "estate-prime-crest":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path d="M110,256 C205,220 265,162 420,178 L420,260 L110,260 Z" fill={foilStroke} fillOpacity={isDark ? 0.14 : 0.1} />
          <path d="M135,258 C230,218 288,168 420,188" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.55 : 0.42} strokeWidth="1.25" />
          <path d="M158,260 C248,225 304,178 420,198" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.34 : 0.25} strokeWidth="0.9" />
          <path d="M182,260 C266,232 322,188 420,208" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.22 : 0.18} strokeWidth="0.7" />
        </svg>
      );
    case "atelier-couture":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="10" y="10" width="400" height="240" rx="12" fill="none" stroke={borderColor} strokeOpacity={isDark ? 0.42 : 0.48} strokeWidth="0.85" />
          <path d="M18 26 V18 H26 M394 18 H402 V26 M18 234 V242 H26 M394 242 H402 V234" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.55 : 0.48} strokeWidth="1.1" />
          <path d="M124,256 C214,226 276,174 418,186 L418,256 L124,256 Z" fill={foilStroke} fillOpacity={isDark ? 0.1 : 0.065} />
          <path d="M132,254 C216,220 282,174 416,184" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.56 : 0.46} strokeWidth="1.1" />
          <path d="M158,256 C236,227 298,184 416,196" fill="none" stroke="#E5CB91" strokeOpacity={isDark ? 0.42 : 0.65} strokeWidth="0.95" />
          <path d="M196,256 C264,234 318,198 416,208" fill="none" stroke={foilStroke} strokeOpacity={isDark ? 0.28 : 0.24} strokeWidth="0.7" />
        </svg>
      );
    case "aurora-prism":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="10" y="10" width="400" height="240" rx="12" fill="none" stroke={borderColor} strokeOpacity={0.55} strokeWidth="0.9" />
          <path d="M18 27 V18 H27 M393 18 H402 V27 M18 233 V242 H27 M393 242 H402 V233" fill="none" stroke={foilStroke} strokeOpacity={0.68} strokeWidth="1.15" />
          <path d="M275,10 L410,92" fill="none" stroke={foilStroke} strokeOpacity={0.14} strokeWidth="0.85" />
          <path d="M116,256 C206,222 270,168 418,182 L418,256 L116,256 Z" fill={foilStroke} fillOpacity={0.07} />
          <path d="M128,256 C214,218 282,168 416,184" fill="none" stroke={foilStroke} strokeOpacity={0.56} strokeWidth="1.15" />
          <path d="M162,258 C240,226 300,180 416,196" fill="none" stroke="#F1D58D" strokeOpacity={0.34} strokeWidth="0.8" />
        </svg>
      );
    case "verve-gradient":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path d="M-10,195 C105,120 235,235 430,115 L430,265 L-10,265 Z" fill={foilStroke} fillOpacity={0.14} />
          <path d="M-10,210 C115,140 245,240 430,132" fill="none" stroke={foilStroke} strokeOpacity={0.42} strokeWidth="1.2" />
          <path d="M-10,224 C128,162 252,246 430,148" fill="none" stroke={foilStroke} strokeOpacity={0.22} strokeWidth="0.8" />
        </svg>
      );
    case "clinic-care-seal":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path d="M-10,225 C115,245 260,185 430,212 L430,265 L-10,265 Z" fill={accentColor} fillOpacity={0.11} />
          <path d="M-10,225 C120,242 260,188 430,212" fill="none" stroke={accentColor} strokeOpacity={0.35} strokeWidth="1.15" />
        </svg>
      );
    case "meridian-band":
    case "studio-folio-frame":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 1400 800"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="0" y="0" width="18" height="800" fill={foilStroke} />
          <path d="M1320 40h40v40" fill="none" stroke={borderColor} strokeWidth="3" />
        </svg>
      );
    case "canvas-editorial":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 1400 800"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="52" y="52" width="6" height="696" fill={accentColor} />
          <rect x="1348" y="52" width="3" height="696" fill={borderColor} />
        </svg>
      );
    case "slate-precision":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <line x1="20" y1="242" x2="400" y2="242" stroke={borderColor} strokeWidth="0.7" />
          <path d="M36 16v8M84 16v6M132 16v6M180 16v6M228 16v6M276 16v6M324 16v6" stroke={accentColor} strokeOpacity="0.32" strokeWidth="0.9" />
        </svg>
      );
    case "terminal-cli":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 1400 800"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="0" y="0" width="1020" height="10" fill={accentColor} />
        </svg>
      );
    case "counsel-monogram":
    case "ledger-vault":
    case "scholar-archive":
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <rect x="14" y="14" width="392" height="232" rx="10" fill="none" stroke={foilStroke} strokeOpacity="0.32" strokeWidth="0.85" />
          <path d="M22 24h8M22 24v8M398 24h-8M398 24v8M22 236h8M22 236v-8M398 236h-8M398 236v-8" stroke={foilStroke} strokeOpacity="0.65" strokeWidth="1.2" />
        </svg>
      );
    case "zen-minimal":
    case "hearth-craft":
    default:
      return (
        <svg
          width={EXACT_CARD_WIDTH}
          height={EXACT_CARD_HEIGHT}
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <circle cx="372" cy="214" r="68" fill="none" stroke={accentColor} strokeOpacity="0.14" strokeWidth="1.4" />
        </svg>
      );
  }
}

function renderSatoriNfcIcon(color: string, size: number) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <g transform="rotate(90 12 12)">
        <path d="M12 20h.01" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M8.5 16.4a5 5 0 0 1 7 0" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M5 12.8a10 10 0 0 1 14 0" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M2 8.8a15 15 0 0 1 20 0" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function renderSmallIcon(kind: ExactCardHotspotKind | "download" | "social", color: string, size: number) {
  switch (kind) {
    case "phone":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.1 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7A2 2 0 0 1 22 16.9Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "whatsapp":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path
            d="M12.04 2a9.93 9.93 0 0 0-8.46 15.17L2.5 21.5l4.46-1.06A9.93 9.93 0 1 0 12.04 2Z"
            stroke={color}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.15 14.35c-.2-.1-1.22-.6-1.4-.67-.19-.07-.32-.1-.46.1-.14.2-.53.67-.65.81-.12.14-.24.16-.44.06-.2-.1-.86-.32-1.64-1.02-.61-.54-1.02-1.21-1.14-1.42-.12-.2-.01-.31.09-.41.09-.09.2-.24.31-.36.1-.12.14-.2.21-.34.07-.14.03-.26-.02-.36-.05-.1-.46-1.11-.63-1.52-.17-.4-.33-.35-.46-.35h-.39c-.14 0-.36.05-.55.26-.19.2-.72.7-.72 1.71 0 1.01.74 1.98.84 2.12.1.14 1.45 2.22 3.51 3.11.49.21.87.34 1.17.43.49.16.94.13 1.29.08.39-.06 1.22-.5 1.39-.98.17-.49.17-.9.12-.99-.05-.09-.19-.14-.39-.24Z"
            fill={color}
          />
        </svg>
      );
    case "email":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <rect x="2" y="4" width="20" height="16" rx="2" stroke={color} strokeWidth="2" />
          <path d="m22 7-9 5.7a1.9 1.9 0 0 1-2 0L2 7" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "website":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" stroke={color} strokeWidth="2" />
          <path d="M2 12h20" stroke={color} strokeWidth="2" />
        </svg>
      );
    case "directions":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" stroke={color} strokeWidth="2" />
          <circle cx="12" cy="10" r="3" stroke={color} strokeWidth="2" />
        </svg>
      );
    case "download":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <polyline points="7 10 12 15 17 10" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="15" x2="12" y2="3" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "social":
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
          <path d="M8 12h8M12 8v8" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

function encodeFallbackSolidPng(bgHex: string, accentHex: string): Uint8Array {
  const w = 16;
  const h = 10;
  const rowBytes = 1 + w * 4;
  const raw = new Uint8Array(rowBytes * h);
  const parse = (hex: string): [number, number, number] => {
    const m = hex.match(/^#?([0-9a-f]{6})$/i);
    if (!m?.[1]) return [17, 20, 27];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [br, bg, bb] = parse(bgHex);
  const [ar, ag, ab] = parse(accentHex);

  for (let y = 0; y < h; y += 1) {
    const row = y * rowBytes;
    raw[row] = 0;
    const isTop = y === 0;
    for (let x = 0; x < w; x += 1) {
      const idx = row + 1 + x * 4;
      raw[idx] = isTop ? ar : br;
      raw[idx + 1] = isTop ? ag : bg;
      raw[idx + 2] = isTop ? ab : bb;
      raw[idx + 3] = 255;
    }
  }

  const crc32 = (data: Uint8Array): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i += 1) {
      crc ^= data[i]!;
      for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, payload: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + payload.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, payload.length, false);
    for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
    out.set(payload, 8);
    dv.setUint32(8 + payload.length, crc32(out.subarray(4, 8 + payload.length)), false);
    return out;
  };
  const ihdr = new Uint8Array(13);
  const idv = new DataView(ihdr.buffer);
  idv.setUint32(0, w, false);
  idv.setUint32(4, h, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((acc, p) => acc + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

/**
 * Renders the exact website Front & Back card artwork at high resolution (`1400 × 800`)
 * directly from the website's `resolveTokens` + `resolvePhysicalCardAppearance` + SVG motifs,
 * returning pixel-accurate normalized back-card contact hitboxes for PDF link annotations.
 */
export async function renderExactWebsiteCardFaces(
  card: CardPublicView | BusinessCard,
  options: { origin?: string } = {},
): Promise<RenderedExactWebsiteCardFaces> {
  const template = findTemplateForCard(card);
  const tokens = resolveTokens(template, card.theme);
  const appearance = resolvePhysicalCardAppearance(template.id, tokens, card.theme);
  const foilOrAccent = appearance.materialConfig.foilColor ?? appearance.accentColor;

  const fullName =
    truncateOgText(card.profile.fullName, 34) ||
    truncateOgText(card.name, 34) ||
    "Digital Business Card";
  const designation = truncateOgText(card.profile.designation, 48);
  const companyName = truncateOgText(card.business.companyName, 40);
  const tagline = truncateOgText(card.business.tagline, 72);
  const publicUrl = buildPublicUrlForCard(card.slug, options.origin);
  const vcardUrl = buildPublicVCardUrlForCard(card.slug, options.origin);
  const avatarInitials = initials(fullName) || "BC";
  const companyInitials = initials(companyName || fullName) || "B";

  const isTerminal = appearance.layoutVariant === "terminal-cli";
  const archetype = appearance.materialConfig.layoutArchetype;
  const isHeritageOrLuxury = archetype === "luxury-crest" || archetype === "heritage-letterpress";

  const telUri = telHref(card.contact.phone);
  const waBase = whatsappHref(card.contact.whatsapp);
  const waUri = waBase
    ? `${waBase}?text=${encodeURIComponent(buildWhatsAppPdfContactMessage(fullName))}`
    : undefined;
  const mailUri = mailtoHref(
    card.contact.email,
    `Enquiry for ${companyName || fullName}`,
  );
  const webUri = toSafeWebUrl(card.contact.website);
  const mapUri = directionsHref(card.contact.mapQuery || card.contact.address);

  const safeSocials = card.socials
    .map((s) => ({ platform: s.platform, safeUrl: toSafeWebUrl(s.url) }))
    .filter((s): s is typeof s & { safeUrl: string } => Boolean(s.safeUrl))
    .slice(0, 4);

  interface BackContactRow {
    kind: ExactCardHotspotKind;
    text: string;
    uri: string;
    iconColor: string;
    textColor: string;
  }

  const backRows: BackContactRow[] = [];
  if (telUri && normalisePhone(card.contact.phone)) {
    backRows.push({
      kind: "phone",
      text: truncateOgText(card.contact.phone, 32),
      uri: telUri,
      iconColor: foilOrAccent,
      textColor: appearance.textColor,
    });
  }
  if (waUri && normalisePhone(card.contact.whatsapp)) {
    backRows.push({
      kind: "whatsapp",
      text: `WhatsApp · ${truncateOgText(card.contact.whatsapp, 24)}`,
      uri: waUri,
      iconColor: "#10B981",
      textColor: appearance.textColor,
    });
  }
  if (mailUri && isValidEmail(card.contact.email)) {
    backRows.push({
      kind: "email",
      text: truncateOgText(card.contact.email, 38),
      uri: mailUri,
      iconColor: foilOrAccent,
      textColor: appearance.textColor,
    });
  }
  if (webUri) {
    backRows.push({
      kind: "website",
      text: truncateOgText(prettyUrl(card.contact.website), 34),
      uri: webUri,
      iconColor: foilOrAccent,
      textColor: appearance.textColor,
    });
  }
  if (card.contact.address && mapUri) {
    backRows.push({
      kind: "directions",
      text: truncateOgText(card.contact.address, 40),
      uri: mapUri,
      iconColor: foilOrAccent,
      textColor: appearance.mutedTextColor,
    });
  }

  // Deterministic coordinates inside `1400 × 800` Back Card so PDF overlays exact clickable links
  const leftColX = 88;
  const leftColW = 376;
  const qrSize = 306;
  const qrBoxX = leftColX + (leftColW - qrSize) / 2; // 123
  const vcardBtnW = 368;
  const vcardBtnH = 68;
  const vcardBtnX = leftColX + (leftColW - vcardBtnW) / 2; // 92

  // Top header ends at y = 144, bottom padding ends at y = 736 (middle area height = 592, center y = 440)
  const leftTotalH = qrSize + 22 + 28 + 20 + vcardBtnH; // 444
  const leftStartY = 144 + (592 - leftTotalH) / 2; // 218
  const qrBoxY = leftStartY;
  const vcardBtnY = leftStartY + qrSize + 22 + 28 + 20;

  const rightColX = leftColX + leftColW + 64; // 528
  const rightColW = EXACT_CARD_WIDTH - 88 - rightColX; // 784
  const rowH = 56;
  const rowGap = 14;
  const rowsBlockH =
    backRows.length > 0 ? backRows.length * rowH + (backRows.length - 1) * rowGap : 0;
  const socialChipSize = 70;
  const socialGap = 18;
  const socialTopGap = backRows.length > 0 ? 22 : 0;
  const totalRightH = rowsBlockH + (safeSocials.length > 0 ? socialTopGap + socialChipSize : 0);
  const rightStartY = 144 + (592 - totalRightH) / 2;

  const backHotspots: ExactCardHotspot[] = [
    {
      kind: "qr",
      label: "Open Public Card",
      uri: publicUrl,
      box: {
        x: qrBoxX / EXACT_CARD_WIDTH,
        y: qrBoxY / EXACT_CARD_HEIGHT,
        w: qrSize / EXACT_CARD_WIDTH,
        h: qrSize / EXACT_CARD_HEIGHT,
      },
    },
    {
      kind: "vcard",
      label: "Save vCard Contact",
      uri: vcardUrl,
      box: {
        x: vcardBtnX / EXACT_CARD_WIDTH,
        y: vcardBtnY / EXACT_CARD_HEIGHT,
        w: vcardBtnW / EXACT_CARD_WIDTH,
        h: vcardBtnH / EXACT_CARD_HEIGHT,
      },
    },
  ];

  backRows.forEach((row, idx) => {
    const ry = rightStartY + idx * (rowH + rowGap);
    backHotspots.push({
      kind: row.kind,
      label: row.text,
      uri: row.uri,
      box: {
        x: rightColX / EXACT_CARD_WIDTH,
        y: ry / EXACT_CARD_HEIGHT,
        w: rightColW / EXACT_CARD_WIDTH,
        h: rowH / EXACT_CARD_HEIGHT,
      },
    });
  });

  if (safeSocials.length > 0) {
    const sy = rightStartY + rowsBlockH + socialTopGap;
    safeSocials.forEach((soc, idx) => {
      const sx = rightColX + idx * (socialChipSize + socialGap);
      backHotspots.push({
        kind: "social",
        label: `Open ${soc.platform}`,
        uri: soc.safeUrl,
        box: {
          x: sx / EXACT_CARD_WIDTH,
          y: sy / EXACT_CARD_HEIGHT,
          w: socialChipSize / EXACT_CARD_WIDTH,
          h: socialChipSize / EXACT_CARD_HEIGHT,
        },
      });
    });
  }

  const [photoUri, logoUri, qrDataUri, fonts] = await Promise.all([
    fetchSafeAssetDataUri(card.profile.photoUrl),
    fetchSafeAssetDataUri(card.business.logoUrl),
    QRCode.toDataURL(publicUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#0F172A", light: "#FFFFFF" },
    }).catch(() => null),
    loadStudioFonts(),
  ]);

  const frontBg = toSatoriSafeBackground(
    appearance.frontBackground,
    appearance.materialConfig.baseColor,
  );
  const backBg = toSatoriSafeBackground(
    appearance.backBackground,
    appearance.materialConfig.baseColor,
  );

  const serifFamily =
    tokens.headingFont === "cormorant" && fonts.some((f) => f.name === "Cormorant Garamond")
      ? "Cormorant Garamond, Georgia, serif"
      : fonts.some((f) => f.name === "Playfair Display") &&
          (tokens.headingFont === "playfair" || tokens.headingFont === "cormorant" || tokens.headingFont === "fraunces")
        ? "Playfair Display, Georgia, serif"
        : fonts.some((f) => f.name === "Inter")
          ? "Inter, sans-serif"
          : "sans-serif";
  const bodyFamily = isTerminal
    ? "monospace"
    : fonts.some((f) => f.name === "Inter")
      ? "Inter, sans-serif"
      : "sans-serif";
  const isAtelierCouture = appearance.layoutVariant === "atelier-couture";
  const isAuroraBlackGold = appearance.layoutVariant === "aurora-prism";
  const isEditorialGold = isAtelierCouture || isAuroraBlackGold;
  const footerRightLabel = isEditorialGold
    ? truncateOgText(card.contact.address || initials(companyName || fullName), 30).toUpperCase()
    : appearance.materialConfig.materialType.replace("-", " ").toUpperCase();

  try {
    const frontRes = new ImageResponse(
      (
        <div
          style={{
            width: `${EXACT_CARD_WIDTH}px`,
            height: `${EXACT_CARD_HEIGHT}px`,
            display: "flex",
            background: "transparent",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderRadius: "56px",
              overflow: "hidden",
              position: "relative",
              background: frontBg,
              border: `3px solid ${appearance.innerBorderColor}`,
              padding: "74px 88px 68px 88px",
              fontFamily: bodyFamily,
              color: appearance.textColor,
            }}
          >
            {/* Studio ambient corner highlight matching PhysicalBusinessCard3D */}
            <svg
              width={EXACT_CARD_WIDTH}
              height={EXACT_CARD_HEIGHT}
              viewBox="0 0 1400 800"
              style={{ position: "absolute", top: 0, left: 0 }}
            >
              <defs>
                <radialGradient id="studioGlare" cx="56%" cy="32%" r="60%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={appearance.isDark ? 0.14 : 0.25} />
                  <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="1400" height="800" fill="url(#studioGlare)" />
            </svg>

            {/* Bespoke 16-template printed vector motif artwork */}
            {renderSatoriPrintedArtwork(
              appearance.layoutVariant,
              appearance.accentColor,
              appearance.materialConfig.foilColor,
              appearance.innerBorderColor,
              appearance.isDark,
            )}

            {/* Top stationery header: Engraved crest / logo + company mark + contactless NFC wave */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                width: "100%",
                position: "relative",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "34px" }}>
                {logoUri ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                  <img
                    src={logoUri}
                    alt={`${companyName || card.name} logo`}
                    width={96}
                    height={96}
                    style={{
                      width: "96px",
                      height: "96px",
                      borderRadius: "18px",
                      border: `2px solid ${appearance.innerBorderColor}`,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "98px",
                      height: "98px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {renderSatoriBrandEmblem(appearance.layoutVariant, foilOrAccent, 96)}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column" }}>
                  {companyName ? (
                    <span
                      style={{
                        fontSize: "34px",
                        fontWeight: 600,
                        letterSpacing: "0.18em",
                        color: foilOrAccent,
                      }}
                    >
                      {companyName.toUpperCase()}
                    </span>
                  ) : null}
                  <span
                    style={{
                      fontSize: "26px",
                      letterSpacing: "0.18em",
                      color: appearance.mutedTextColor,
                      marginTop: companyName ? "6px" : "0px",
                    }}
                  >
                    {isTerminal ? "$ whoami --card" : appearance.badgeTag}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", opacity: 0.78 }}>
                {renderSatoriNfcIcon(foilOrAccent, 52)}
              </div>
            </div>

            {/* Center-lower editorial typography identity block */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "44px",
                width: "100%",
                position: "relative",
              }}
            >
              {photoUri ? (
                // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                <img
                  src={photoUri}
                  alt={fullName}
                  width={176}
                  height={176}
                  style={{
                    width: "176px",
                    height: "176px",
                    borderRadius: "999px",
                    border: `4px solid ${foilOrAccent}`,
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "176px",
                    height: "176px",
                    borderRadius: "999px",
                    border: `3px solid ${foilOrAccent}`,
                    background: `linear-gradient(135deg, ${parseHexToRgba(appearance.accentColor, 0.16)} 0%, ${parseHexToRgba(appearance.accentColor, 0.05)} 100%)`,
                    color: foilOrAccent,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "56px",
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
                {isHeritageOrLuxury ? (
                  <div
                    style={{
                      width: "126px",
                      height: "5px",
                      background: foilOrAccent,
                      opacity: 0.72,
                      marginBottom: "20px",
                      display: "flex",
                    }}
                  />
                ) : null}

                <span
                  style={{
                    fontFamily: serifFamily,
                    fontSize: "70px",
                    fontWeight: isHeritageOrLuxury ? 600 : 700,
                    lineHeight: 1.08,
                    letterSpacing: "-0.02em",
                    color: appearance.foilGradient ? foilOrAccent : appearance.textColor,
                  }}
                >
                  {fullName}
                </span>

                {designation ? (
                  <span
                    style={{
                      fontSize: "39px",
                      fontWeight: 500,
                      letterSpacing: "0.02em",
                      color: appearance.mutedTextColor,
                      marginTop: "10px",
                    }}
                  >
                    {designation}
                  </span>
                ) : null}

                {tagline ? (
                  <span
                    style={{
                      fontSize: "32px",
                      color: appearance.mutedTextColor,
                      opacity: 0.86,
                      marginTop: "16px",
                      lineHeight: 1.25,
                    }}
                  >
                    {tagline}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Authentic printed bottom micro-imprint */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: `2px solid ${appearance.innerBorderColor}`,
                paddingTop: "24px",
                width: "100%",
                position: "relative",
              }}
            >
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "27px",
                  letterSpacing: "0.16em",
                  color: appearance.mutedTextColor,
                }}
              >
                {`/${card.slug.toUpperCase()}`}
              </span>
              <span
                style={{
                  fontSize: "27px",
                  fontWeight: 600,
                  letterSpacing: "0.16em",
                  color: foilOrAccent,
                }}
              >
                {isEditorialGold ? footerRightLabel : appearance.materialConfig.materialType.replace("-", " ").toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: EXACT_CARD_WIDTH,
        height: EXACT_CARD_HEIGHT,
        fonts: fonts.length > 0 ? fonts : undefined,
      },
    );

    const backRes = new ImageResponse(
      (
        <div
          style={{
            width: `${EXACT_CARD_WIDTH}px`,
            height: `${EXACT_CARD_HEIGHT}px`,
            display: "flex",
            background: "transparent",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              borderRadius: "56px",
              overflow: "hidden",
              position: "relative",
              background: backBg,
              border: `3px solid ${appearance.innerBorderColor}`,
              fontFamily: bodyFamily,
              color: appearance.textColor,
            }}
          >
            {/* Studio glare overlay */}
            <svg
              width={EXACT_CARD_WIDTH}
              height={EXACT_CARD_HEIGHT}
              viewBox="0 0 1400 800"
              style={{ position: "absolute", top: 0, left: 0 }}
            >
              <defs>
                <radialGradient id="backGlare" cx="72%" cy="22%" r="60%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={appearance.isDark ? 0.12 : 0.22} />
                  <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="1400" height="800" fill="url(#backGlare)" />
            </svg>

            {/* Couture / Black Gold hairline + curve accent on reverse side */}
            {isEditorialGold ? (
              <svg
                width={EXACT_CARD_WIDTH}
                height={EXACT_CARD_HEIGHT}
                viewBox="0 0 420 260"
                preserveAspectRatio="none"
                style={{ position: "absolute", top: 0, left: 0 }}
              >
                <rect x="10" y="10" width="400" height="240" rx="12" fill="none" stroke={appearance.innerBorderColor} strokeOpacity={0.55} strokeWidth="0.85" />
                <path d="M-6,232 C110,205 245,250 426,188" fill="none" stroke={foilOrAccent} strokeOpacity={isAuroraBlackGold ? 0.36 : 0.28} strokeWidth="0.95" />
                <path d="M-6,244 C122,220 260,254 426,202" fill="none" stroke={isAuroraBlackGold ? "#F1D58D" : "#E5CB91"} strokeOpacity={isAuroraBlackGold ? 0.28 : 0.48} strokeWidth="0.8" />
              </svg>
            ) : null}

            {/* Top header bar */}
            <div
              style={{
                position: "absolute",
                top: "56px",
                left: "88px",
                width: `${EXACT_CARD_WIDTH - 176}px`,
                height: "80px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: `2px solid ${appearance.innerBorderColor}`,
                paddingBottom: "22px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
                {isEditorialGold ? renderSatoriBrandEmblem(appearance.layoutVariant, foilOrAccent, 46) : null}
                <span
                  style={{
                    fontFamily: isEditorialGold ? serifFamily : bodyFamily,
                    fontSize: "31px",
                    fontWeight: 600,
                    letterSpacing: "0.18em",
                    color: foilOrAccent,
                  }}
                >
                  {(companyName || fullName).toUpperCase()}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "20px", opacity: 0.82 }}>
                {isEditorialGold ? (
                  <span style={{ fontSize: "22px", letterSpacing: "0.18em", color: appearance.mutedTextColor }}>
                    {appearance.badgeTag}
                  </span>
                ) : null}
                {renderSatoriNfcIcon(foilOrAccent, 44)}
              </div>
            </div>

            {/* Left Column: Framed White QR Plate + SCAN TO CONNECT + Save vCard button */}
            <div
              style={{
                position: "absolute",
                top: `${qrBoxY}px`,
                left: `${leftColX}px`,
                width: `${leftColW}px`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: `${qrSize}px`,
                  height: `${qrSize}px`,
                  borderRadius: "36px",
                  background: appearance.qrPlateBg,
                  border: `3px solid ${appearance.qrPlateBorder}`,
                  padding: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {qrDataUri ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse
                  <img
                    src={qrDataUri}
                    alt={`Scan QR code for ${fullName}`}
                    width={268}
                    height={268}
                    style={{ width: "268px", height: "268px" }}
                  />
                ) : (
                  <span style={{ fontSize: "30px", fontWeight: 700, color: "#0F172A" }}>
                    {companyInitials} QR
                  </span>
                )}
              </div>

              <span
                style={{
                  marginTop: "22px",
                  fontSize: "23px",
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  color: appearance.mutedTextColor,
                }}
              >
                SCAN TO CONNECT
              </span>

              <div
                style={{
                  marginTop: "20px",
                  width: `${vcardBtnW}px`,
                  height: `${vcardBtnH}px`,
                  borderRadius: "18px",
                  border: `3px solid ${appearance.innerBorderColor}`,
                  backgroundColor: isAtelierCouture && !appearance.isDark
                    ? "#FAF7F0"
                    : isAuroraBlackGold
                      ? "#191A1E"
                      : parseHexToRgba(foilOrAccent, 0.14),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "14px",
                  color: appearance.textColor,
                  fontSize: "31px",
                  fontWeight: 600,
                }}
              >
                {renderSmallIcon("download", foilOrAccent, 32)}
                <span>{isEditorialGold ? "Save Contact" : "Save vCard"}</span>
              </div>
            </div>

            {/* Right Column: Clean Website Contact Rows + Social Chips */}
            <div
              style={{
                position: "absolute",
                top: `${rightStartY}px`,
                left: `${rightColX}px`,
                width: `${rightColW}px`,
                display: "flex",
                flexDirection: "column",
              }}
            >
              {backRows.map((row, idx) => (
                <div
                  key={`${row.kind}-${idx}`}
                  style={{
                    height: `${rowH}px`,
                    marginTop: idx === 0 ? "0px" : `${rowGap}px`,
                    display: "flex",
                    alignItems: "center",
                    gap: "20px",
                  }}
                >
                  {renderSmallIcon(row.kind, row.iconColor, 36)}
                  <span
                    style={{
                      fontSize: "35px",
                      fontWeight: 500,
                      color: row.textColor,
                    }}
                  >
                    {row.text}
                  </span>
                </div>
              ))}

              {safeSocials.length > 0 ? (
                <div
                  style={{
                    marginTop: `${socialTopGap}px`,
                    display: "flex",
                    alignItems: "center",
                    gap: `${socialGap}px`,
                  }}
                >
                  {safeSocials.map((soc, idx) => (
                    <div
                      key={`${soc.platform}-${idx}`}
                      style={{
                        width: `${socialChipSize}px`,
                        height: `${socialChipSize}px`,
                        borderRadius: "16px",
                        border: `2px solid ${appearance.innerBorderColor}`,
                        backgroundColor: parseHexToRgba(foilOrAccent, 0.12),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: foilOrAccent,
                        fontSize: "24px",
                        fontWeight: 700,
                      }}
                    >
                      {soc.platform.slice(0, 2).toUpperCase()}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ),
      {
        width: EXACT_CARD_WIDTH,
        height: EXACT_CARD_HEIGHT,
        fonts: fonts.length > 0 ? fonts : undefined,
      },
    );

    const [frontBuf, backBuf] = await Promise.all([
      frontRes.arrayBuffer(),
      backRes.arrayBuffer(),
    ]);

    return {
      frontPng: new Uint8Array(frontBuf),
      backPng: new Uint8Array(backBuf),
      width: EXACT_CARD_WIDTH,
      height: EXACT_CARD_HEIGHT,
      templateName: template.name,
      appearance,
      backHotspots,
      renderedWith: "satori",
    };
  } catch {
    const fallbackPng = encodeFallbackSolidPng(
      appearance.materialConfig.baseColor,
      foilOrAccent,
    );
    return {
      frontPng: fallbackPng,
      backPng: fallbackPng,
      width: EXACT_CARD_WIDTH,
      height: EXACT_CARD_HEIGHT,
      templateName: template.name,
      appearance,
      backHotspots,
      renderedWith: "fallback",
    };
  }
}
