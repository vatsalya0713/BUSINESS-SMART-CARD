import {
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Geist,
  Geist_Mono,
  Inter,
  Manrope,
  Playfair_Display,
  Space_Grotesk,
} from "next/font/google";

/**
 * Font registry.
 *
 * - Geist (sans + mono) is the product UI font and is preloaded.
 * - The remaining families are used only by business-card templates. They are
 *   declared with `preload: false` so the browser downloads a file only when a
 *   rendered template actually uses that family.
 *
 * Templates reference these through CSS variables (see `TEMPLATE_FONTS`).
 */
export const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
export const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap", preload: false });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], display: "swap", preload: false });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], display: "swap", preload: false });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap", preload: false });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap", preload: false });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], display: "swap", preload: false });

export const fontVariables = [
  geistSans.variable,
  geistMono.variable,
  inter.variable,
  playfair.variable,
  cormorant.variable,
  spaceGrotesk.variable,
  manrope.variable,
  dmSans.variable,
  fraunces.variable,
].join(" ");

/** Font families selectable in card templates and the advanced editor. */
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
