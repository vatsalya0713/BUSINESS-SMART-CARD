import { type RGB, rgb } from "pdf-lib";

import type { CardPublicView } from "@/types";

export type PdfFontFamily = "serif" | "sans" | "mono";

export type PdfMotifStyle =
  | "foil-wave"
  | "side-band"
  | "heritage-frame"
  | "precision-ticks"
  | "terminal-bar"
  | "editorial-rule"
  | "minimal-arc";

export interface PdfTemplateTheme {
  templateId: string;
  editionLabel: string;
  fontFamily: PdfFontFamily;
  motif: PdfMotifStyle;
  isDark: boolean;
  surface: RGB;
  surfaceSecondary: RGB;
  accent: RGB;
  text: RGB;
  muted: RGB;
  border: RGB;
  pillBg: RGB;
  pillText: RGB;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, "0").slice(0, 6);
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return [r, g, b];
}

function hexRgb(hex: string): RGB {
  const [r, g, b] = hexToRgbTuple(hex);
  return rgb(r / 255, g / 255, b / 255);
}

const SANITIZED_HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const PDF_TEMPLATE_THEMES: Record<string, PdfTemplateTheme> = {
  aurora: {
    templateId: "aurora",
    editionLabel: "AURORA BLACK GOLD",
    fontFamily: "serif",
    motif: "foil-wave",
    isDark: true,
    surface: hexRgb("#101114"),
    surfaceSecondary: hexRgb("#191A1E"),
    accent: hexRgb("#C6A15A"),
    text: hexRgb("#F7F4EC"),
    muted: hexRgb("#B9B4AA"),
    border: hexRgb("#9F793D"),
    pillBg: hexRgb("#191A1E"),
    pillText: hexRgb("#F1D58D"),
  },
  "noir-luxe": {
    templateId: "noir-luxe",
    editionLabel: "NOIR ATELIER",
    fontFamily: "serif",
    motif: "foil-wave",
    isDark: true,
    surface: hexRgb("#11141B"),
    surfaceSecondary: hexRgb("#1B202C"),
    accent: hexRgb("#E8C66A"),
    text: hexRgb("#FAF6EE"),
    muted: hexRgb("#D1C6B2"),
    border: hexRgb("#4D4024"),
    pillBg: hexRgb("#221E17"),
    pillText: hexRgb("#F3D98B"),
  },
  meridian: {
    templateId: "meridian",
    editionLabel: "EXECUTIVE",
    fontFamily: "sans",
    motif: "side-band",
    isDark: true,
    surface: hexRgb("#0C1C36"),
    surfaceSecondary: hexRgb("#132B52"),
    accent: hexRgb("#93C5FD"),
    text: hexRgb("#F8FAFC"),
    muted: hexRgb("#BFDBFE"),
    border: hexRgb("#274775"),
    pillBg: hexRgb("#142C52"),
    pillText: hexRgb("#DBEAFE"),
  },
  "slate-pro": {
    templateId: "slate-pro",
    editionLabel: "PRECISION SPEC",
    fontFamily: "sans",
    motif: "precision-ticks",
    isDark: true,
    surface: hexRgb("#1F2A3A"),
    surfaceSecondary: hexRgb("#2E3B4E"),
    accent: hexRgb("#E2E8F0"),
    text: hexRgb("#F8FAFC"),
    muted: hexRgb("#CBD5E1"),
    border: hexRgb("#475569"),
    pillBg: hexRgb("#2B394D"),
    pillText: hexRgb("#F1F5F9"),
  },
  canvas: {
    templateId: "canvas",
    editionLabel: "EDITION NO. 01",
    fontFamily: "sans",
    motif: "editorial-rule",
    isDark: false,
    surface: hexRgb("#FAF7F1"),
    surfaceSecondary: hexRgb("#EFEAE0"),
    accent: hexRgb("#D94E3B"),
    text: hexRgb("#141820"),
    muted: hexRgb("#57534E"),
    border: hexRgb("#DDD5C7"),
    pillBg: hexRgb("#F4E4DF"),
    pillText: hexRgb("#B93827"),
  },
  "clinic-care": {
    templateId: "clinic-care",
    editionLabel: "VERIFIED PRACTICE",
    fontFamily: "sans",
    motif: "minimal-arc",
    isDark: false,
    surface: hexRgb("#F5FCFA"),
    surfaceSecondary: hexRgb("#E2F5F0"),
    accent: hexRgb("#0F766E"),
    text: hexRgb("#0F2B28"),
    muted: hexRgb("#3F6460"),
    border: hexRgb("#B7E4DC"),
    pillBg: hexRgb("#DFF4EF"),
    pillText: hexRgb("#0F766E"),
  },
  "estate-prime": {
    templateId: "estate-prime",
    editionLabel: "PRIVATE ESTATES",
    fontFamily: "serif",
    motif: "foil-wave",
    isDark: false,
    surface: hexRgb("#F9F3E7"),
    surfaceSecondary: hexRgb("#ECE0CB"),
    accent: hexRgb("#8A5A2B"),
    text: hexRgb("#1C1917"),
    muted: hexRgb("#6B5A47"),
    border: hexRgb("#D7C2A0"),
    pillBg: hexRgb("#EFE2CC"),
    pillText: hexRgb("#7A4C20"),
  },
  scholar: {
    templateId: "scholar",
    editionLabel: "FELLOWSHIP",
    fontFamily: "serif",
    motif: "heritage-frame",
    isDark: false,
    surface: hexRgb("#FAF3E4"),
    surfaceSecondary: hexRgb("#EFE2CA"),
    accent: hexRgb("#8B1E24"),
    text: hexRgb("#1E1B18"),
    muted: hexRgb("#6B5E51"),
    border: hexRgb("#D9C4A3"),
    pillBg: hexRgb("#F3DFDD"),
    pillText: hexRgb("#8B1E24"),
  },
  hearth: {
    templateId: "hearth",
    editionLabel: "ARTISAN HOUSE",
    fontFamily: "serif",
    motif: "minimal-arc",
    isDark: false,
    surface: hexRgb("#FAF0E4"),
    surfaceSecondary: hexRgb("#F2D9C2"),
    accent: hexRgb("#B5441C"),
    text: hexRgb("#261914"),
    muted: hexRgb("#755547"),
    border: hexRgb("#DFBFA3"),
    pillBg: hexRgb("#F5E2D4"),
    pillText: hexRgb("#9E3814"),
  },
  counsel: {
    templateId: "counsel",
    editionLabel: "CHAMBERS",
    fontFamily: "serif",
    motif: "heritage-frame",
    isDark: true,
    surface: hexRgb("#360B18"),
    surfaceSecondary: hexRgb("#4D1124"),
    accent: hexRgb("#E2BD61"),
    text: hexRgb("#FAF5EE"),
    muted: hexRgb("#E8CFD5"),
    border: hexRgb("#7A4A3A"),
    pillBg: hexRgb("#491727"),
    pillText: hexRgb("#F3D88C"),
  },
  terminal: {
    templateId: "terminal",
    editionLabel: "SYS::ACTIVE",
    fontFamily: "mono",
    motif: "terminal-bar",
    isDark: true,
    surface: hexRgb("#0F141B"),
    surfaceSecondary: hexRgb("#18202B"),
    accent: hexRgb("#34D399"),
    text: hexRgb("#F0FDF4"),
    muted: hexRgb("#94A3B8"),
    border: hexRgb("#224943"),
    pillBg: hexRgb("#132B27"),
    pillText: hexRgb("#6EE7B7"),
  },
  ledger: {
    templateId: "ledger",
    editionLabel: "TREASURY",
    fontFamily: "sans",
    motif: "heritage-frame",
    isDark: true,
    surface: hexRgb("#063327"),
    surfaceSecondary: hexRgb("#094837"),
    accent: hexRgb("#D8B663"),
    text: hexRgb("#ECFDF5"),
    muted: hexRgb("#A7F3D0"),
    border: hexRgb("#2A624B"),
    pillBg: hexRgb("#0D4232"),
    pillText: hexRgb("#F3DCA0"),
  },
  "studio-folio": {
    templateId: "studio-folio",
    editionLabel: "DIR. CUT",
    fontFamily: "sans",
    motif: "side-band",
    isDark: false,
    surface: hexRgb("#F8F6F0"),
    surfaceSecondary: hexRgb("#EAE6DC"),
    accent: hexRgb("#3730A3"),
    text: hexRgb("#14162E"),
    muted: hexRgb("#525573"),
    border: hexRgb("#D5D1C8"),
    pillBg: hexRgb("#E5E4F6"),
    pillText: hexRgb("#3730A3"),
  },
  zen: {
    templateId: "zen",
    editionLabel: "STILLNESS",
    fontFamily: "serif",
    motif: "minimal-arc",
    isDark: false,
    surface: hexRgb("#F4F3EE"),
    surfaceSecondary: hexRgb("#E6E3DA"),
    accent: hexRgb("#4A6B57"),
    text: hexRgb("#1C241E"),
    muted: hexRgb("#5A655D"),
    border: hexRgb("#CFCBC0"),
    pillBg: hexRgb("#E3EAE4"),
    pillText: hexRgb("#3C5947"),
  },
  verve: {
    templateId: "verve",
    editionLabel: "CAMPAIGN",
    fontFamily: "sans",
    motif: "foil-wave",
    isDark: true,
    surface: hexRgb("#5C165B"),
    surfaceSecondary: hexRgb("#7D1F5A"),
    accent: hexRgb("#F4C58E"),
    text: hexRgb("#FFF7ED"),
    muted: hexRgb("#FBCFE8"),
    border: hexRgb("#8A437A"),
    pillBg: hexRgb("#6D1E63"),
    pillText: hexRgb("#FED7AA"),
  },
  atelier: {
    templateId: "atelier",
    editionLabel: "HAUTE ATELIER",
    fontFamily: "serif",
    motif: "foil-wave",
    isDark: false,
    surface: hexRgb("#F2E7D4"),
    surfaceSecondary: hexRgb("#FAF7F0"),
    accent: hexRgb("#B18A4A"),
    text: hexRgb("#382719"),
    muted: hexRgb("#827464"),
    border: hexRgb("#C6A46A"),
    pillBg: hexRgb("#FAF7F0"),
    pillText: hexRgb("#382719"),
  },
};

const MATERIAL_PDF_OVERRIDES: Record<string, Partial<PdfTemplateTheme>> = {
  "matte-black": {
    surface: hexRgb("#11141B"),
    surfaceSecondary: hexRgb("#1C212D"),
    text: hexRgb("#FAF6EE"),
    muted: hexRgb("#CBD5E1"),
    border: hexRgb("#374151"),
    isDark: true,
  },
  "metallic-gold": {
    surface: hexRgb("#D8B256"),
    surfaceSecondary: hexRgb("#B88E34"),
    accent: hexRgb("#101F3C"),
    text: hexRgb("#101F3C"),
    muted: hexRgb("#2C2412"),
    border: hexRgb("#8A661F"),
    pillBg: hexRgb("#E7CA7E"),
    pillText: hexRgb("#101F3C"),
    isDark: false,
  },
  silver: {
    surface: hexRgb("#E2E8F0"),
    surfaceSecondary: hexRgb("#CBD5E1"),
    accent: hexRgb("#1E293B"),
    text: hexRgb("#0F172A"),
    muted: hexRgb("#334155"),
    border: hexRgb("#94A3B8"),
    pillBg: hexRgb("#D2DBE6"),
    pillText: hexRgb("#0F172A"),
    isDark: false,
  },
  "pearl-white": {
    surface: hexRgb("#FFFFFF"),
    surfaceSecondary: hexRgb("#F1F5F9"),
    text: hexRgb("#101F3C"),
    muted: hexRgb("#475569"),
    border: hexRgb("#CBD5E1"),
    isDark: false,
  },
};

export function resolvePdfTemplateTheme(card: CardPublicView): PdfTemplateTheme {
  const base = PDF_TEMPLATE_THEMES[card.templateId] ?? PDF_TEMPLATE_THEMES["slate-pro"];
  const matPreset = card.theme.cardMaterialPreset;
  const materialOverride =
    matPreset && matPreset !== "brand" ? MATERIAL_PDF_OVERRIDES[matPreset] : undefined;

  const resolved: PdfTemplateTheme = {
    ...base,
    ...materialOverride,
  };

  if (card.theme.accentColor && SANITIZED_HEX_RE.test(card.theme.accentColor.trim())) {
    resolved.accent = hexRgb(card.theme.accentColor);
  }
  if (card.theme.primaryColor && !materialOverride && SANITIZED_HEX_RE.test(card.theme.primaryColor.trim())) {
    resolved.surfaceSecondary = hexRgb(card.theme.primaryColor);
  }

  return resolved;
}
