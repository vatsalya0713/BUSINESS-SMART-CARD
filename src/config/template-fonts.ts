/** Pure CSS font-family metadata (no `next/font/google` runtime instantiation). */
export const TEMPLATE_FONTS = {
  geist: { label: "Geist", family: "var(--font-geist-sans), system-ui, sans-serif", kind: "sans" },
  inter: { label: "Inter", family: "var(--font-inter), system-ui, sans-serif", kind: "sans" },
  manrope: { label: "Manrope", family: "var(--font-manrope), system-ui, sans-serif", kind: "sans" },
  dmSans: { label: "DM Sans", family: "var(--font-dm-sans), system-ui, sans-serif", kind: "sans" },
  spaceGrotesk: { label: "Space Grotesk", family: "var(--font-space-grotesk), system-ui, sans-serif", kind: "display" },
  playfair: { label: "Playfair Display", family: "var(--font-playfair), Georgia, serif", kind: "serif" },
  cormorant: { label: "Cormorant Garamond", family: "var(--font-cormorant), Georgia, serif", kind: "serif" },
  fraunces: { label: "Fraunces", family: "var(--font-fraunces), Georgia, serif", kind: "serif" },
  mono: { label: "Geist Mono", family: "var(--font-geist-mono), ui-monospace, monospace", kind: "mono" },
} as const;

export type TemplateFontKey = keyof typeof TEMPLATE_FONTS;
