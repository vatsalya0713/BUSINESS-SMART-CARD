import type {
  CardThemeOverrides,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  TemplateDesignTokens,
} from "@/types";

export const PHYSICAL_FINISH_OPTIONS: {
  id: PhysicalCardFinish;
  label: string;
  description: string;
}[] = [
  { id: "matte", label: "Velvet Matte", description: "Soft-touch anodized cotton stock with debossed lettering" },
  { id: "glossy", label: "Piano Glossy", description: "Mirror-clear UV lacquer coat with deep optical reflections" },
  { id: "metallic", label: "Satin Metallic", description: "Anodized alloy sheen with crisp chamfer highlights" },
  { id: "brushed-metal", label: "Brushed Titanium", description: "Fine directional horizontal metal grain & anisotropic glint" },
  { id: "gold-foil", label: "24K Gold Foil", description: "Hot-stamped metallic gold foil typography & filigree rim" },
];

export const PHYSICAL_MATERIAL_OPTIONS: {
  id: PhysicalCardMaterialPreset;
  label: string;
  swatch: string;
}[] = [
  { id: "brand", label: "Template Brand Colors", swatch: "linear-gradient(135deg, #2563EB, #0F172A)" },
  { id: "matte-black", label: "Obsidian Matte Black", swatch: "linear-gradient(135deg, #1E2430, #090C12)" },
  { id: "metallic-gold", label: "Champagne Metallic Gold", swatch: "linear-gradient(135deg, #E5C158, #8A661F)" },
  { id: "silver", label: "Brushed Sterling Silver", swatch: "linear-gradient(135deg, #E2E8F0, #94A3B8)" },
  { id: "pearl-white", label: "Archival Pearl White", swatch: "linear-gradient(135deg, #FFFFFF, #E7EBF2)" },
];

export type Template3DLayoutVariant =
  | "aurora-prism"
  | "noir-luxe-foil"
  | "meridian-band"
  | "slate-precision"
  | "canvas-editorial"
  | "clinic-care-seal"
  | "estate-prime-crest"
  | "scholar-archive"
  | "hearth-craft"
  | "counsel-monogram"
  | "terminal-cli"
  | "ledger-vault"
  | "studio-folio-frame"
  | "zen-minimal"
  | "verve-gradient"
  | "atelier-couture";

interface Template3DProfile {
  finish: PhysicalCardFinish;
  material: PhysicalCardMaterialPreset;
  finishLabel: string;
  layoutVariant: Template3DLayoutVariant;
  badgeTag: string;
  customFrontBg?: string;
  customBackBg?: string;
  customAccent?: string;
  customEdge?: string;
  customEdgeHighlight?: string;
}

export const TEMPLATE_3D_PROFILES: Record<string, Template3DProfile> = {
  aurora: {
    finish: "metallic",
    material: "brand",
    finishLabel: "Aurora Violet Metallic",
    layoutVariant: "aurora-prism",
    badgeTag: "AURORA EDITION",
    customFrontBg:
      "radial-gradient(circle at 18% 15%, rgba(167,139,250,0.42), transparent 46%), linear-gradient(135deg, #2E1065 0%, #4C1D95 48%, #312E81 100%)",
    customBackBg:
      "radial-gradient(circle at 82% 85%, rgba(139,92,246,0.34), transparent 50%), linear-gradient(155deg, #1E1B4B 0%, #3B0764 55%, #1E1B4B 100%)",
    customAccent: "#C4B5FD",
    customEdge: "#1E1B4B",
    customEdgeHighlight: "#DDD6FE",
  },
  "noir-luxe": {
    finish: "gold-foil",
    material: "matte-black",
    finishLabel: "Obsidian Matte · 24K Gold Foil",
    layoutVariant: "noir-luxe-foil",
    badgeTag: "NOIR ATELIER",
    customAccent: "#E5C158",
    customEdge: "#07090E",
    customEdgeHighlight: "#E5C158",
  },
  meridian: {
    finish: "brushed-metal",
    material: "brand",
    finishLabel: "Midnight Navy · Brushed Alloy",
    layoutVariant: "meridian-band",
    badgeTag: "EXECUTIVE",
    customFrontBg:
      "linear-gradient(135deg, #0B1930 0%, #102A4C 54%, #091324 100%)",
    customBackBg:
      "linear-gradient(155deg, #081222 0%, #132F54 60%, #091426 100%)",
    customAccent: "#93C5FD",
    customEdge: "#060D1A",
    customEdgeHighlight: "#BAE6FD",
  },
  "slate-pro": {
    finish: "brushed-metal",
    material: "brand",
    finishLabel: "Graphite & Sterling Silver",
    layoutVariant: "slate-precision",
    badgeTag: "PRECISION SPEC",
    customFrontBg:
      "linear-gradient(140deg, #334155 0%, #1E293B 55%, #0F172A 100%)",
    customBackBg:
      "linear-gradient(160deg, #0F172A 0%, #1E293B 50%, #334155 100%)",
    customAccent: "#E2E8F0",
    customEdge: "#0F172A",
    customEdgeHighlight: "#F1F5F9",
  },
  canvas: {
    finish: "matte",
    material: "pearl-white",
    finishLabel: "600gsm Archival Cotton",
    layoutVariant: "canvas-editorial",
    badgeTag: "EDITION NO. 01",
    customAccent: "#18181B",
  },
  "clinic-care": {
    finish: "glossy",
    material: "pearl-white",
    finishLabel: "Clinical Pearl Gloss",
    layoutVariant: "clinic-care-seal",
    badgeTag: "VERIFIED PRACTICE",
    customFrontBg:
      "linear-gradient(145deg, #FFFFFF 0%, #F0FDFA 58%, #CCFBF1 100%)",
    customBackBg:
      "linear-gradient(160deg, #F0FDFA 0%, #FFFFFF 65%, #E6FFFA 100%)",
    customAccent: "#0D9488",
    customEdge: "#5EEAD4",
    customEdgeHighlight: "#FFFFFF",
  },
  "estate-prime": {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Champagne Bronze & Marble",
    layoutVariant: "estate-prime-crest",
    badgeTag: "PRIVATE ESTATES",
    customFrontBg:
      "radial-gradient(circle at 80% 15%, rgba(217,119,6,0.22), transparent 50%), linear-gradient(140deg, #1C1917 0%, #292524 55%, #181412 100%)",
    customBackBg:
      "linear-gradient(160deg, #181412 0%, #292524 55%, #1C1917 100%)",
    customAccent: "#FBBF24",
    customEdge: "#120F0D",
    customEdgeHighlight: "#FDE68A",
  },
  scholar: {
    finish: "matte",
    material: "brand",
    finishLabel: "Oxford Parchment Matte",
    layoutVariant: "scholar-archive",
    badgeTag: "FELLOWSHIP",
    customFrontBg:
      "linear-gradient(145deg, #FFFDF7 0%, #FEF7E8 60%, #F5EBDD 100%)",
    customBackBg:
      "linear-gradient(160deg, #F5EBDD 0%, #FFFDF7 60%, #FEF7E8 100%)",
    customAccent: "#991B1B",
    customEdge: "#D6C5AE",
    customEdgeHighlight: "#FFFBEB",
  },
  hearth: {
    finish: "matte",
    material: "brand",
    finishLabel: "Terracotta Linen Stock",
    layoutVariant: "hearth-craft",
    badgeTag: "ARTISAN HOUSE",
    customFrontBg:
      "linear-gradient(145deg, #FFF7ED 0%, #FFEDD5 55%, #FED7AA 100%)",
    customBackBg:
      "linear-gradient(160deg, #FFEDD5 0%, #FFF7ED 60%, #FEEBC8 100%)",
    customAccent: "#C2410C",
    customEdge: "#EA580C",
    customEdgeHighlight: "#FFF7ED",
  },
  counsel: {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Oxblood Burgundy · Brass Foil",
    layoutVariant: "counsel-monogram",
    badgeTag: "CHAMBERS",
    customFrontBg:
      "radial-gradient(circle at 20% 18%, rgba(212,175,55,0.16), transparent 48%), linear-gradient(145deg, #521327 0%, #360B18 55%, #20060E 100%)",
    customBackBg:
      "linear-gradient(160deg, #20060E 0%, #360B18 55%, #521327 100%)",
    customAccent: "#E5C158",
    customEdge: "#1A040B",
    customEdgeHighlight: "#E5C158",
  },
  terminal: {
    finish: "brushed-metal",
    material: "matte-black",
    finishLabel: "Anodized Carbon · Matrix Grid",
    layoutVariant: "terminal-cli",
    badgeTag: "SYS::ACTIVE",
    customFrontBg:
      "radial-gradient(circle at 85% 20%, rgba(16,185,129,0.18), transparent 45%), linear-gradient(145deg, #0D1117 0%, #161B22 60%, #090C10 100%)",
    customBackBg:
      "linear-gradient(160deg, #090C10 0%, #161B22 58%, #0D1117 100%)",
    customAccent: "#34D399",
    customEdge: "#05070A",
    customEdgeHighlight: "#34D399",
  },
  ledger: {
    finish: "metallic",
    material: "brand",
    finishLabel: "Emerald Vault Metallic",
    layoutVariant: "ledger-vault",
    badgeTag: "TREASURY",
    customFrontBg:
      "radial-gradient(circle at 20% 20%, rgba(52,211,153,0.22), transparent 50%), linear-gradient(135deg, #064E3B 0%, #065F46 48%, #022C22 100%)",
    customBackBg:
      "linear-gradient(160deg, #022C22 0%, #064E3B 55%, #04382A 100%)",
    customAccent: "#6EE7B7",
    customEdge: "#022C22",
    customEdgeHighlight: "#A7F3D0",
  },
  "studio-folio": {
    finish: "glossy",
    material: "brand",
    finishLabel: "Gallery Obsidian Gloss",
    layoutVariant: "studio-folio-frame",
    badgeTag: "DIR. CUT",
    customFrontBg:
      "linear-gradient(135deg, #18181B 0%, #27272A 55%, #09090B 100%)",
    customBackBg:
      "linear-gradient(160deg, #09090B 0%, #27272A 50%, #18181B 100%)",
    customAccent: "#F43F5E",
    customEdge: "#09090B",
    customEdgeHighlight: "#FB7185",
  },
  zen: {
    finish: "matte",
    material: "pearl-white",
    finishLabel: "Washi Stone Matte",
    layoutVariant: "zen-minimal",
    badgeTag: "STILLNESS",
    customFrontBg:
      "linear-gradient(145deg, #F8FAFC 0%, #F1F5F9 55%, #E7ECEF 100%)",
    customBackBg:
      "linear-gradient(160deg, #E7ECEF 0%, #F8FAFC 65%, #F1F5F9 100%)",
    customAccent: "#4D7C5F",
    customEdge: "#CBD5E1",
    customEdgeHighlight: "#FFFFFF",
  },
  verve: {
    finish: "glossy",
    material: "brand",
    finishLabel: "Coral Magenta Piano Gloss",
    layoutVariant: "verve-gradient",
    badgeTag: "CAMPAIGN",
    customFrontBg:
      "radial-gradient(circle at 82% 20%, rgba(251,146,60,0.45), transparent 48%), linear-gradient(135deg, #9D174D 0%, #BE185D 48%, #701A75 100%)",
    customBackBg:
      "linear-gradient(160deg, #701A75 0%, #9D174D 55%, #831843 100%)",
    customAccent: "#FDBA74",
    customEdge: "#500724",
    customEdgeHighlight: "#FED7AA",
  },
  atelier: {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Champagne Silk & Gold Foil",
    layoutVariant: "atelier-couture",
    badgeTag: "HAUTE ATELIER",
    customFrontBg:
      "radial-gradient(circle at 22% 20%, rgba(253,230,138,0.45), transparent 50%), linear-gradient(145deg, #FFFBF2 0%, #F9EFE0 55%, #EFE0C6 100%)",
    customBackBg:
      "linear-gradient(160deg, #EFE0C6 0%, #FFFBF2 60%, #F9EFE0 100%)",
    customAccent: "#7C2D12",
    customEdge: "#C5A87E",
    customEdgeHighlight: "#FFFBEB",
  },
};

export const DEFAULT_TEMPLATE_PHYSICAL_STYLE: Record<
  string,
  { finish: PhysicalCardFinish; material: PhysicalCardMaterialPreset }
> = Object.fromEntries(
  Object.entries(TEMPLATE_3D_PROFILES).map(([id, profile]) => [
    id,
    { finish: profile.finish, material: profile.material },
  ]),
);

export interface PhysicalCardAppearance {
  finish: PhysicalCardFinish;
  finishLabel: string;
  material: PhysicalCardMaterialPreset;
  layoutVariant: Template3DLayoutVariant;
  badgeTag: string;
  isDark: boolean;
  frontBackground: string;
  backBackground: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  foilGradient?: string;
  edgeColor: string;
  edgeHighlightColor: string;
  innerBorderColor: string;
  embossShadow: string;
  textureOverlay: string;
  specularIntensity: number;
  qrPlateBg: string;
  qrPlateBorder: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [17, 24, 39];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function adjustHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n + delta)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function buildFinishTexture(finish: PhysicalCardFinish, isDark: boolean): {
  textureOverlay: string;
  specularIntensity: number;
} {
  if (finish === "brushed-metal") {
    const lineA = isDark ? "rgba(255,255,255,0.035)" : "rgba(15,23,42,0.035)";
    const lineB = isDark ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.22)";
    return {
      textureOverlay: `repeating-linear-gradient(90deg, ${lineA} 0px, ${lineA} 1px, transparent 1px, transparent 3px), repeating-linear-gradient(180deg, ${lineB} 0px, transparent 2px, transparent 4px)`,
      specularIntensity: 0.42,
    };
  }
  if (finish === "metallic") {
    return {
      textureOverlay: `linear-gradient(125deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(255,255,255,0.09) 100%)`,
      specularIntensity: 0.48,
    };
  }
  if (finish === "glossy") {
    return {
      textureOverlay: `linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 38%, transparent 52%, rgba(255,255,255,0.08) 100%)`,
      specularIntensity: 0.62,
    };
  }
  if (finish === "gold-foil") {
    return {
      textureOverlay: `radial-gradient(circle at 22% 18%, rgba(246,211,101,0.14), transparent 55%), repeating-linear-gradient(135deg, rgba(212,175,55,0.04) 0px, transparent 2px, transparent 6px)`,
      specularIntensity: 0.45,
    };
  }
  // Matte cotton stock micro-weave
  const grain = isDark ? "rgba(255,255,255,0.02)" : "rgba(15,23,42,0.025)";
  return {
    textureOverlay: `repeating-linear-gradient(45deg, ${grain} 0px, ${grain} 1px, transparent 1px, transparent 4px)`,
    specularIntensity: 0.2,
  };
}

export function resolvePhysicalCardAppearance(
  templateId: string,
  tokens: TemplateDesignTokens,
  overrides?: CardThemeOverrides,
): PhysicalCardAppearance {
  const profile: Template3DProfile = TEMPLATE_3D_PROFILES[templateId] ?? {
    finish: "metallic",
    material: "brand",
    finishLabel: "Satin Metallic",
    layoutVariant: "aurora-prism",
    badgeTag: "SMART IDENTITY",
  };

  const finish: PhysicalCardFinish = overrides?.cardFinish ?? profile.finish;
  const material: PhysicalCardMaterialPreset = overrides?.cardMaterialPreset ?? profile.material;
  const hasMaterialOverride = Boolean(overrides?.cardMaterialPreset);
  const finishOption = PHYSICAL_FINISH_OPTIONS.find((item) => item.id === finish);
  const finishLabel = overrides?.cardFinish
    ? (finishOption?.label ?? profile.finishLabel)
    : profile.finishLabel;

  let baseTop: string;
  let baseBottom: string;
  let textColor: string;
  let mutedTextColor: string;
  let accentColor: string;
  let edgeColor: string;
  let edgeHighlightColor: string;
  let isDark: boolean;

  switch (material) {
    case "matte-black":
      isDark = true;
      baseTop = "#1D232E";
      baseBottom = "#0B0E14";
      textColor = "#F8FAFC";
      mutedTextColor = "#A3B1C6";
      accentColor =
        finish === "gold-foil"
          ? "#E5C158"
          : !hasMaterialOverride && profile.customAccent
            ? profile.customAccent
            : tokens.accentColor;
      edgeColor = profile.customEdge ?? "#090B10";
      edgeHighlightColor =
        finish === "gold-foil"
          ? "#D4AF37"
          : !hasMaterialOverride && profile.customEdgeHighlight
            ? profile.customEdgeHighlight
            : "#475569";
      break;
    case "metallic-gold":
      isDark = false;
      baseTop = "#F3DC92";
      baseBottom = "#B88A32";
      textColor = "#1F1606";
      mutedTextColor = "#4D3910";
      accentColor = "#2E2007";
      edgeColor = "#8B6520";
      edgeHighlightColor = "#FFF1BA";
      break;
    case "silver":
      isDark = false;
      baseTop = "#F1F5F9";
      baseBottom = "#CBD5E1";
      textColor = "#0F172A";
      mutedTextColor = "#475569";
      accentColor = tokens.primaryColor;
      edgeColor = "#94A3B8";
      edgeHighlightColor = "#FFFFFF";
      break;
    case "pearl-white":
      isDark = false;
      baseTop = "#FFFFFF";
      baseBottom = "#EDF1F7";
      textColor = "#0F172A";
      mutedTextColor = "#64748B";
      accentColor = !hasMaterialOverride && profile.customAccent ? profile.customAccent : tokens.primaryColor;
      edgeColor = !hasMaterialOverride && profile.customEdge ? profile.customEdge : "#CBD5E1";
      edgeHighlightColor = "#FFFFFF";
      break;
    case "brand":
    default: {
      const surfaceLum = luminance(tokens.surfaceColor);
      const bgLum = luminance(tokens.backgroundColor);
      const primaryLum = luminance(tokens.primaryColor);
      const darkBrandIds = new Set(["aurora", "meridian", "slate-pro", "estate-prime", "counsel", "ledger", "studio-folio", "verve"]);
      isDark =
        (!hasMaterialOverride && darkBrandIds.has(templateId)) ||
        surfaceLum < 0.25 ||
        (bgLum < 0.25 && surfaceLum < 0.45);
      if (isDark) {
        baseTop = adjustHex(tokens.surfaceColor, 16);
        baseBottom = adjustHex(tokens.backgroundColor, -8);
        textColor = darkBrandIds.has(templateId) && !overrides?.textColor ? "#F8FAFC" : tokens.textColor;
        mutedTextColor = darkBrandIds.has(templateId) && !overrides?.textColor ? "#CBD5E1" : tokens.mutedTextColor;
        accentColor =
          profile.customAccent ??
          (finish === "gold-foil" ? "#E8C766" : tokens.accentColor);
        edgeColor = profile.customEdge ?? adjustHex(tokens.backgroundColor, -18);
        edgeHighlightColor = profile.customEdgeHighlight ?? adjustHex(tokens.primaryColor, 35);
      } else {
        baseTop = adjustHex(tokens.surfaceColor, 0);
        baseBottom = primaryLum < 0.25 ? adjustHex(tokens.backgroundColor, -10) : adjustHex(tokens.surfaceColor, -14);
        textColor = tokens.textColor;
        mutedTextColor = tokens.mutedTextColor;
        accentColor = profile.customAccent ?? tokens.primaryColor;
        edgeColor = profile.customEdge ?? adjustHex(tokens.primaryColor, -24);
        edgeHighlightColor = profile.customEdgeHighlight ?? "#FFFFFF";
      }
      break;
    }
  }

  const { textureOverlay, specularIntensity } = buildFinishTexture(finish, isDark);
  const foilGradient =
    finish === "gold-foil"
      ? "linear-gradient(135deg, #FFF0B3 0%, #E5C158 32%, #B88728 65%, #FCE694 100%)"
      : finish === "metallic" || finish === "brushed-metal"
        ? isDark
          ? "linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 52%, #F8FAFC 100%)"
          : undefined
        : undefined;

  const embossShadow = isDark
    ? "0 1px 0 rgba(255,255,255,0.16), 0 -1px 1px rgba(0,0,0,0.65)"
    : "0 1px 0 rgba(255,255,255,0.85), 0 -1px 1px rgba(15,23,42,0.12)";

  const useCustomGradient =
    !overrides?.backgroundColor &&
    !overrides?.surfaceColor &&
    !overrides?.cardMaterialPreset &&
    Boolean(profile.customFrontBg);

  return {
    finish,
    finishLabel,
    material,
    layoutVariant: profile.layoutVariant,
    badgeTag: profile.badgeTag,
    isDark,
    frontBackground: useCustomGradient
      ? (profile.customFrontBg as string)
      : `linear-gradient(145deg, ${baseTop} 0%, ${baseBottom} 100%)`,
    backBackground: useCustomGradient
      ? (profile.customBackBg ?? (profile.customFrontBg as string))
      : `linear-gradient(160deg, ${baseBottom} 0%, ${baseTop} 100%)`,
    textColor,
    mutedTextColor,
    accentColor,
    foilGradient,
    edgeColor,
    edgeHighlightColor,
    innerBorderColor:
      finish === "gold-foil"
        ? "rgba(229, 193, 88, 0.52)"
        : isDark
          ? "rgba(255, 255, 255, 0.16)"
          : "rgba(15, 23, 42, 0.14)",
    embossShadow,
    textureOverlay,
    specularIntensity,
    qrPlateBg: "#FFFFFF",
    qrPlateBorder: finish === "gold-foil" ? "rgba(212, 175, 55, 0.65)" : "rgba(148, 163, 184, 0.45)",
  };
}
