import type { Metadata } from "next";

import { publicCardUrl, resolveConfiguredSiteUrl, siteConfig } from "@/config/site";
import { toSafeWebUrl } from "@/lib/safe-url";
import type { CardPublicView } from "@/types";

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export type CardOgSide = "front" | "back";

export interface OgTemplatePalette {
  cardBg: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  avatarBg: string;
  avatarText: string;
  editionLabel: string;
  isDark: boolean;
}

const SLUG_REGEX = /^[a-z0-9][a-z0-9-_]*$/i;

const HEX_COLOR_REGEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const TEMPLATE_PALETTES: Record<string, OgTemplatePalette> = {
  aurora: {
    cardBg: "linear-gradient(145deg, #191A1E 0%, #101114 55%, #08090C 100%)",
    textColor: "#F7F4EC",
    mutedColor: "#B9B4AA",
    accentColor: "#C6A15A",
    borderColor: "rgba(159, 121, 61, 0.56)",
    badgeBg: "rgba(198, 161, 90, 0.14)",
    badgeText: "#F1D58D",
    avatarBg: "linear-gradient(135deg, #191A1E 0%, #08090C 100%)",
    avatarText: "#F1D58D",
    editionLabel: "AURORA BLACK GOLD",
    isDark: true,
  },
  "noir-luxe": {
    cardBg: "linear-gradient(145deg, #171B24 0%, #0D1017 55%, #07090D 100%)",
    textColor: "#FAF6EE",
    mutedColor: "#D6CBB8",
    accentColor: "#E8C66A",
    borderColor: "rgba(232, 198, 106, 0.45)",
    badgeBg: "rgba(232, 198, 106, 0.16)",
    badgeText: "#F3D98B",
    avatarBg: "linear-gradient(135deg, #C69A43 0%, #8A661F 100%)",
    avatarText: "#090B10",
    editionLabel: "NOIR ATELIER",
    isDark: true,
  },
  meridian: {
    cardBg: "linear-gradient(135deg, #091529 0%, #102849 52%, #071020 100%)",
    textColor: "#F8FAFC",
    mutedColor: "#BFDBFE",
    accentColor: "#93C5FD",
    borderColor: "rgba(147, 197, 253, 0.35)",
    badgeBg: "rgba(147, 197, 253, 0.14)",
    badgeText: "#DBEAFE",
    avatarBg: "linear-gradient(135deg, #1E40AF 0%, #0F2342 100%)",
    avatarText: "#F8FAFC",
    editionLabel: "EXECUTIVE",
    isDark: true,
  },
  "slate-pro": {
    cardBg: "linear-gradient(140deg, #323F52 0%, #1D2736 56%, #0F1724 100%)",
    textColor: "#F8FAFC",
    mutedColor: "#CBD5E1",
    accentColor: "#E2E8F0",
    borderColor: "rgba(226, 232, 240, 0.32)",
    badgeBg: "rgba(226, 232, 240, 0.14)",
    badgeText: "#F1F5F9",
    avatarBg: "linear-gradient(135deg, #475569 0%, #1E293B 100%)",
    avatarText: "#F8FAFC",
    editionLabel: "PRECISION SPEC",
    isDark: true,
  },
  canvas: {
    cardBg: "linear-gradient(145deg, #FFFFFF 0%, #FAF7F1 55%, #EFEAE0 100%)",
    textColor: "#141820",
    mutedColor: "#57534E",
    accentColor: "#D94E3B",
    borderColor: "#DDD5C7",
    badgeBg: "rgba(217, 78, 59, 0.12)",
    badgeText: "#B93827",
    avatarBg: "linear-gradient(135deg, #D94E3B 0%, #9A2F21 100%)",
    avatarText: "#FFFFFF",
    editionLabel: "EDITION NO. 01",
    isDark: false,
  },
  "clinic-care": {
    cardBg: "linear-gradient(145deg, #FFFFFF 0%, #F4FBF9 58%, #E1F5F1 100%)",
    textColor: "#0F2B28",
    mutedColor: "#3F6460",
    accentColor: "#0F766E",
    borderColor: "#B7E4DC",
    badgeBg: "rgba(15, 118, 110, 0.12)",
    badgeText: "#0F766E",
    avatarBg: "linear-gradient(135deg, #0F766E 0%, #115E59 100%)",
    avatarText: "#FFFFFF",
    editionLabel: "VERIFIED PRACTICE",
    isDark: false,
  },
  "estate-prime": {
    cardBg: "linear-gradient(145deg, #FFFDF8 0%, #F7EFE0 56%, #E9DAC0 100%)",
    textColor: "#1C1917",
    mutedColor: "#6B5A47",
    accentColor: "#8A5A2B",
    borderColor: "#D7C2A0",
    badgeBg: "rgba(138, 90, 43, 0.12)",
    badgeText: "#7A4C20",
    avatarBg: "linear-gradient(135deg, #B98A48 0%, #7A4C20 100%)",
    avatarText: "#FFFDF8",
    editionLabel: "PRIVATE ESTATES",
    isDark: false,
  },
  scholar: {
    cardBg: "linear-gradient(145deg, #FFFDF8 0%, #FAF3E5 58%, #EFE2CA 100%)",
    textColor: "#1E1B18",
    mutedColor: "#6B5E51",
    accentColor: "#8B1E24",
    borderColor: "#DFCEB2",
    badgeBg: "rgba(139, 30, 36, 0.11)",
    badgeText: "#8B1E24",
    avatarBg: "linear-gradient(135deg, #8B1E24 0%, #5E1216 100%)",
    avatarText: "#FFFDF8",
    editionLabel: "FELLOWSHIP",
    isDark: false,
  },
  hearth: {
    cardBg: "linear-gradient(145deg, #FFF9F2 0%, #FAECE0 56%, #F2D7BD 100%)",
    textColor: "#261914",
    mutedColor: "#755547",
    accentColor: "#B5441C",
    borderColor: "#DFBFA3",
    badgeBg: "rgba(181, 68, 28, 0.12)",
    badgeText: "#9E3814",
    avatarBg: "linear-gradient(135deg, #B5441C 0%, #7C2D12 100%)",
    avatarText: "#FFF9F2",
    editionLabel: "ARTISAN HOUSE",
    isDark: false,
  },
  counsel: {
    cardBg: "linear-gradient(145deg, #4D1124 0%, #340A17 56%, #1D050C 100%)",
    textColor: "#FAF5EE",
    mutedColor: "#E8CFD5",
    accentColor: "#E2BD61",
    borderColor: "rgba(226, 189, 97, 0.42)",
    badgeBg: "rgba(226, 189, 97, 0.16)",
    badgeText: "#F3D88C",
    avatarBg: "linear-gradient(135deg, #C59B40 0%, #7C5C1C 100%)",
    avatarText: "#1D050C",
    editionLabel: "CHAMBERS",
    isDark: true,
  },
  terminal: {
    cardBg: "linear-gradient(145deg, #0D1117 0%, #151B24 60%, #090C10 100%)",
    textColor: "#F0FDF4",
    mutedColor: "#94A3B8",
    accentColor: "#34D399",
    borderColor: "rgba(52, 211, 153, 0.36)",
    badgeBg: "rgba(52, 211, 153, 0.14)",
    badgeText: "#6EE7B7",
    avatarBg: "linear-gradient(135deg, #059669 0%, #064E3B 100%)",
    avatarText: "#ECFDF5",
    editionLabel: "SYS::ACTIVE",
    isDark: true,
  },
  ledger: {
    cardBg: "linear-gradient(135deg, #074233 0%, #063327 52%, #031D16 100%)",
    textColor: "#ECFDF5",
    mutedColor: "#A7F3D0",
    accentColor: "#D8B663",
    borderColor: "rgba(216, 182, 99, 0.38)",
    badgeBg: "rgba(216, 182, 99, 0.16)",
    badgeText: "#F3DCA0",
    avatarBg: "linear-gradient(135deg, #D8B663 0%, #947228 100%)",
    avatarText: "#031D16",
    editionLabel: "TREASURY",
    isDark: true,
  },
  "studio-folio": {
    cardBg: "linear-gradient(145deg, #FFFFFF 0%, #F7F5EE 56%, #EAE6DC 100%)",
    textColor: "#14162E",
    mutedColor: "#525573",
    accentColor: "#3730A3",
    borderColor: "#D5D1C8",
    badgeBg: "rgba(55, 48, 163, 0.11)",
    badgeText: "#3730A3",
    avatarBg: "linear-gradient(135deg, #4338CA 0%, #312E81 100%)",
    avatarText: "#FFFFFF",
    editionLabel: "DIR. CUT",
    isDark: false,
  },
  zen: {
    cardBg: "linear-gradient(145deg, #FCFBF8 0%, #F3F2EC 58%, #E6E3DA 100%)",
    textColor: "#1C241E",
    mutedColor: "#5A655D",
    accentColor: "#4A6B57",
    borderColor: "#CFCBC0",
    badgeBg: "rgba(74, 107, 87, 0.12)",
    badgeText: "#3C5947",
    avatarBg: "linear-gradient(135deg, #4A6B57 0%, #2F4839 100%)",
    avatarText: "#FCFBF8",
    editionLabel: "STILLNESS",
    isDark: false,
  },
  verve: {
    cardBg: "linear-gradient(135deg, #831843 0%, #6B175A 48%, #410F48 100%)",
    textColor: "#FFF7ED",
    mutedColor: "#FBCFE8",
    accentColor: "#F4C58E",
    borderColor: "rgba(244, 197, 142, 0.36)",
    badgeBg: "rgba(244, 197, 142, 0.16)",
    badgeText: "#FED7AA",
    avatarBg: "linear-gradient(135deg, #FB923C 0%, #BE185D 100%)",
    avatarText: "#FFFFFF",
    editionLabel: "CAMPAIGN",
    isDark: true,
  },
  atelier: {
    cardBg: "linear-gradient(145deg, #FAF7F0 0%, #F2E7D4 58%, #E6D5B8 100%)",
    textColor: "#382719",
    mutedColor: "#827464",
    accentColor: "#B18A4A",
    borderColor: "#C6A46A",
    badgeBg: "rgba(177, 138, 74, 0.14)",
    badgeText: "#382719",
    avatarBg: "linear-gradient(135deg, #C6A46A 0%, #B18A4A 100%)",
    avatarText: "#FAF7F0",
    editionLabel: "HAUTE ATELIER",
    isDark: false,
  },
};

const MATERIAL_SURFACE_OVERRIDES: Record<string, Partial<OgTemplatePalette>> = {
  "matte-black": {
    cardBg: "linear-gradient(145deg, #1E2430 0%, #10141C 58%, #07090E 100%)",
    textColor: "#FAF6EE",
    mutedColor: "#CBD5E1",
    borderColor: "rgba(226, 232, 240, 0.24)",
    isDark: true,
  },
  "metallic-gold": {
    cardBg: "linear-gradient(135deg, #E7C76E 0%, #C69A43 52%, #8A661F 100%)",
    textColor: "#101F3C",
    mutedColor: "#2C2412",
    accentColor: "#101F3C",
    borderColor: "rgba(16, 31, 60, 0.28)",
    badgeBg: "rgba(16, 31, 60, 0.14)",
    badgeText: "#101F3C",
    isDark: false,
  },
  silver: {
    cardBg: "linear-gradient(135deg, #F1F5F9 0%, #CBD5E1 55%, #94A3B8 100%)",
    textColor: "#0F172A",
    mutedColor: "#334155",
    accentColor: "#1E293B",
    borderColor: "rgba(15, 23, 42, 0.22)",
    badgeBg: "rgba(15, 23, 42, 0.1)",
    badgeText: "#0F172A",
    isDark: false,
  },
  "pearl-white": {
    cardBg: "linear-gradient(145deg, #FFFFFF 0%, #F5F7FA 60%, #E7EBF2 100%)",
    textColor: "#101F3C",
    mutedColor: "#475569",
    borderColor: "#CBD5E1",
    isDark: false,
  },
};

export function isValidOgSlug(slug: string): boolean {
  const trimmed = slug.trim();
  return trimmed.length >= 1 && trimmed.length <= 120 && SLUG_REGEX.test(trimmed);
}

export function truncateOgText(value: string | undefined, maxLen: number): string {
  const clean = (value ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

/**
 * Computes a deterministic 8-hex version token solely from published card snapshot fields.
 * Draft edits do not affect this version until the card is republished.
 */
export function computeCardOgVersion(card: CardPublicView, side: CardOgSide = "front"): string {
  const baseFields = [
    card.slug,
    card.publishedAt ?? "",
    card.templateId,
    card.templateVersion ?? "1.0.0",
    card.profile.fullName,
    card.profile.designation,
    card.profile.photoUrl ?? "",
    card.business.companyName,
    card.business.logoUrl ?? "",
    card.business.tagline ?? "",
    card.theme.primaryColor ?? "",
    card.theme.accentColor ?? "",
    card.theme.cardFinish ?? "",
    card.theme.cardMaterialPreset ?? "",
  ];

  const sourcePayload =
    side === "back"
      ? [
          "back",
          ...baseFields,
          card.contact.phone ?? "",
          card.contact.whatsapp ?? "",
          card.contact.email ?? "",
          card.contact.website ?? "",
          card.contact.address ?? "",
          card.contact.mapQuery ?? "",
          card.socials
            .filter((s) => Boolean(toSafeWebUrl(s.url)))
            .map((s) => s.platform)
            .slice(0, 4),
        ]
      : baseFields;

  const source = JSON.stringify(sourcePayload);

  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function normalizeBaseOrigin(originOverride?: string): string {
  const raw = originOverride?.trim() || siteConfig.url;
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

export function buildCardOgImageUrl(
  card: CardPublicView,
  originOverride?: string,
  side: CardOgSide = "front",
): string {
  const base = normalizeBaseOrigin(originOverride);
  const version = computeCardOgVersion(card, side);
  const pathSuffix = side === "back" ? "/back" : "";
  return `${base}/api/og/card/${encodeURIComponent(card.slug)}${pathSuffix}?v=${version}`;
}

export function buildCardMetaDescription(card: CardPublicView): string {
  const fullName = truncateOgText(card.profile.fullName, 60) || "Digital Business Card";
  const designation = truncateOgText(card.profile.designation, 50);
  const company = truncateOgText(card.business.companyName, 50);
  const tagline = truncateOgText(card.business.tagline, 70);

  let lead = "";
  if (designation && company) {
    lead = `${designation} at ${company}.`;
  } else if (designation) {
    lead = `${designation}.`;
  } else if (company) {
    lead = `${company}.`;
  } else if (tagline) {
    lead = tagline.endsWith(".") ? tagline : `${tagline}.`;
  }

  const cta = `View ${fullName}'s business profile, save contact and connect instantly.`;
  const combined = lead ? `${lead} ${cta}` : cta;
  if (combined.length <= 160) return combined;

  const shortCta = "View profile, save contact and connect instantly.";
  const withShortCta = lead ? `${lead} ${shortCta}` : shortCta;
  if (withShortCta.length <= 160) return withShortCta;

  return `${withShortCta.slice(0, 159).trimEnd()}…`;
}

export function buildPublicCardMetadata(card: CardPublicView, originOverride?: string): Metadata {
  const base = normalizeBaseOrigin(originOverride);
  const fullName = truncateOgText(card.profile.fullName, 70) || card.name || "Business Smart Card";
  const title = `${fullName} | Digital Business Card`;
  const description = buildCardMetaDescription(card);
  const canonicalUrl = publicCardUrl(card.slug, base);
  const ogImageUrl = buildCardOgImageUrl(card, base);
  const imageAlt = `${fullName} digital business card preview`;

  return {
    title: { absolute: title },
    description,
    alternates: card.visibility === "public" ? { canonical: canonicalUrl } : undefined,
    robots: card.visibility === "public" ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "profile",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: imageAlt,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          alt: imageAlt,
        },
      ],
    },
  };
}

function isIpOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  // IPv4 literal
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return true;
  }
  // IPv6 literal
  if (host.includes(":")) {
    return true;
  }
  return false;
}

/**
 * Validates external asset URLs before server-side fetch inside OG image generation.
 * Enforces HTTPS + explicit allowlist to prevent SSRF.
 */
export function getSafeOgImageAssetUrl(
  rawUrl?: string,
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase();
  if (!host || isIpOrLocalHostname(host)) return null;

  if (host === "images.unsplash.com") {
    return parsed.toString();
  }

  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (supabaseUrl) {
    try {
      const sbParsed = new URL(supabaseUrl);
      if (
        sbParsed.protocol === "https:" &&
        host === sbParsed.hostname.toLowerCase() &&
        parsed.pathname.startsWith("/storage/v1/object/")
      ) {
        return parsed.toString();
      }
    } catch {
      // Ignore malformed env URL
    }
  }

  const configuredSiteUrl = resolveConfiguredSiteUrl(env);
  try {
    const siteParsed = new URL(configuredSiteUrl);
    if (
      siteParsed.protocol === "https:" &&
      !isIpOrLocalHostname(siteParsed.hostname) &&
      host === siteParsed.hostname.toLowerCase()
    ) {
      return parsed.toString();
    }
  } catch {
    // Ignore malformed site URL
  }

  return null;
}

function sanitizeHexColor(hex?: string): string | null {
  if (!hex) return null;
  const trimmed = hex.trim();
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed : null;
}

export function resolveOgTemplatePalette(card: CardPublicView): OgTemplatePalette {
  const basePalette = TEMPLATE_PALETTES[card.templateId] ?? TEMPLATE_PALETTES["slate-pro"];
  const materialOverride =
    card.theme.cardMaterialPreset && card.theme.cardMaterialPreset !== "brand"
      ? MATERIAL_SURFACE_OVERRIDES[card.theme.cardMaterialPreset]
      : undefined;

  const customPrimary = sanitizeHexColor(card.theme.primaryColor);
  const customAccent = sanitizeHexColor(card.theme.accentColor);

  const merged: OgTemplatePalette = {
    ...basePalette,
    ...materialOverride,
  };

  if (customAccent) {
    merged.accentColor = customAccent;
  }
  if (customPrimary && !materialOverride) {
    merged.avatarBg = `linear-gradient(135deg, ${customPrimary} 0%, ${customAccent ?? customPrimary} 100%)`;
  }

  return merged;
}
