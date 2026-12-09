export const siteConfig = {
  name: "Business Smart Card",
  shortName: "SmartCard",
  description:
    "Create, customize and share your digital business identity. Connect with customers, showcase your work and grow your professional network.",
  tagline: "Your Business Identity. One Smart Card.",
  /** Canonical origin. Replace via NEXT_PUBLIC_SITE_URL per environment. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://businesssmartcard.in",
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

/** Absolute, stable public URL for a card slug (never a preview URL). */
export function publicCardUrl(slug: string): string {
  return `${siteConfig.url}${siteConfig.publicCardBasePath}/${encodeURIComponent(slug)}`;
}

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
