const FALLBACK_SITE_URL = "https://businesssmartcard.in";

function normalizeOrigin(rawValue: string | undefined): string | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol.replace(/\/+$/, "");
}

/**
 * Resolves the canonical public origin from configured environment variables.
 * Priority: explicit NEXT_PUBLIC_SITE_URL -> Vercel production URL -> Vercel preview URL -> fallback.
 */
export function resolveConfiguredSiteUrl(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): string {
  const candidates = [
    env.NEXT_PUBLIC_SITE_URL,
    env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.NEXT_PUBLIC_VERCEL_URL,
    env.VERCEL_URL,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) return normalized;
  }

  return FALLBACK_SITE_URL;
}

export const siteConfig = {
  name: "Business Smart Card",
  shortName: "SmartCard",
  description:
    "Create, customize and share your digital business identity. Connect with customers, showcase your work and grow your professional network.",
  tagline: "Your Business Identity. One Smart Card.",
  /** Canonical origin. Replace via NEXT_PUBLIC_SITE_URL per environment. */
  url: resolveConfiguredSiteUrl(),
  /** Base path used for stable public card URLs (QR codes must encode this). */
  publicCardBasePath: "/v",
  locale: "en_IN",
  defaultCurrency: "INR",
  supportEmail: "support@businesssmartcard.in",
  salesEmail: "sales@businesssmartcard.in",
  phone: "+91 80 4718 2290",
  address: "WeWork Galaxy, 43 Residency Road, Bengaluru, Karnataka 560025",
  social: {
    twitter: "https://twitter.com/",
    linkedin: "https://www.linkedin.com/",
    instagram: "https://www.instagram.com/",
    youtube: "https://www.youtube.com/",
  },
} as const;

/** Relative public path for a business card slug. */
export function publicCardPath(slug: string): string {
  return `${siteConfig.publicCardBasePath}/${encodeURIComponent(slug)}`;
}

/** Absolute, stable public URL for a card slug (never a preview URL). */
export function publicCardUrl(slug: string, originOverride?: string): string {
  const base = normalizeOrigin(originOverride) ?? siteConfig.url;
  return `${base}${publicCardPath(slug)}`;
}

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
