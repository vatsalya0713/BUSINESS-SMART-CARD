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

export type TemplateMaterialType =
  | "cotton-paper"
  | "soft-touch-matte"
  | "uncoated-paper"
  | "metallic-satin"
  | "brushed-metal"
  | "pearl-finish"
  | "linen-texture"
  | "embossed-paper"
  | "anodized-matte";

export type TemplateMaterialTexture =
  | "fine-grain"
  | "cotton-fiber"
  | "silk-cotton"
  | "linen-weave"
  | "brushed-horizontal"
  | "velvet-matte"
  | "pearl-silk"
  | "dot-matrix";

export type TemplateEdgeFinish =
  | "cotton-layered"
  | "painted-edge"
  | "gold-foil-gilt"
  | "silver-bevel"
  | "bronze-gilt";

export type TemplateLayoutArchetype =
  | "luxury-crest"
  | "editorial-split"
  | "modern-satin"
  | "heritage-letterpress";

export interface TemplateMaterialConfig {
  materialType: TemplateMaterialType;
  baseColor: string;
  roughness: number;
  metallic: number;
  texture: TemplateMaterialTexture;
  edgeFinish: TemplateEdgeFinish;
  edgeLayerColors: [string, string, string];
  foilColor?: string;
  embossStyle: "debossed" | "embossed" | "foil-stamped" | "letterpress";
  reflectionStrength: number;
  layoutArchetype: TemplateLayoutArchetype;
}

const SVG_PAPER_GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Cg fill='%230f172a' fill-opacity='0.032'%3E%3Ccircle cx='7' cy='11' r='0.7'/%3E%3Ccircle cx='21' cy='5' r='0.6'/%3E%3Ccircle cx='39' cy='14' r='0.8'/%3E%3Ccircle cx='53' cy='9' r='0.6'/%3E%3Ccircle cx='14' cy='27' r='0.7'/%3E%3Ccircle cx='31' cy='23' r='0.55'/%3E%3Ccircle cx='47' cy='31' r='0.7'/%3E%3Ccircle cx='59' cy='25' r='0.6'/%3E%3Ccircle cx='9' cy='45' r='0.6'/%3E%3Ccircle cx='26' cy='41' r='0.75'/%3E%3Ccircle cx='42' cy='48' r='0.6'/%3E%3Ccircle cx='56' cy='44' r='0.7'/%3E%3Ccircle cx='17' cy='57' r='0.65'/%3E%3Ccircle cx='36' cy='59' r='0.6'/%3E%3Ccircle cx='51' cy='56' r='0.7'/%3E%3C/g%3E%3Cg fill='%23ffffff' fill-opacity='0.045'%3E%3Ccircle cx='12' cy='18' r='0.6'/%3E%3Ccircle cx='29' cy='35' r='0.65'/%3E%3Ccircle cx='48' cy='19' r='0.6'/%3E%3Ccircle cx='22' cy='51' r='0.6'/%3E%3C/g%3E%3C/svg%3E\")";

const SVG_COTTON_FIBER =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Cg stroke='%230f172a' stroke-opacity='0.036' stroke-width='0.6' fill='none'%3E%3Cpath d='M4 8l6-2M19 14l5 2M34 6l7 1M9 26l6 3M26 24l6-2M39 29l5-2M6 40l7-1M22 39l6 3M36 43l5-3'/%3E%3C/g%3E%3Cg stroke='%23ffffff' stroke-opacity='0.05' stroke-width='0.5' fill='none'%3E%3Cpath d='M12 10l4 3M30 16l4-3M16 32l5-2M33 36l4 2'/%3E%3C/g%3E%3C/svg%3E\")";

const SVG_SILK_COTTON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Cg stroke='%23382719' stroke-opacity='0.028' stroke-width='0.55' fill='none'%3E%3Cpath d='M4 10q8-3 15 0M26 8q7 2 14-1M8 24q9 3 17-1M31 27q8-2 16 1M5 42q8-2 16 1M29 45q7 2 15-1M46 15q4 5 2 12'/%3E%3C/g%3E%3Cg stroke='%23FAF7F0' stroke-opacity='0.14' stroke-width='0.55' fill='none'%3E%3Cpath d='M0 14h56M0 32h56M0 49h56M14 0v56M38 0v56'/%3E%3C/g%3E%3Cg fill='%23B18A4A' fill-opacity='0.03'%3E%3Ccircle cx='12' cy='19' r='0.6'/%3E%3Ccircle cx='34' cy='11' r='0.55'/%3E%3Ccircle cx='44' cy='38' r='0.6'/%3E%3Ccircle cx='21' cy='46' r='0.55'/%3E%3C/g%3E%3C/svg%3E\")";

const SVG_LINEN_WEAVE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M0 5h20M0 15h20' stroke='%23422b18' stroke-opacity='0.045' stroke-width='0.8'/%3E%3Cpath d='M5 0v20M15 0v20' stroke='%23422b18' stroke-opacity='0.032' stroke-width='0.8'/%3E%3Cpath d='M0 10h20M10 0v20' stroke='%23ffffff' stroke-opacity='0.05' stroke-width='0.6'/%3E%3C/svg%3E\")";

const SVG_BRUSHED_METAL =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='24' viewBox='0 0 80 24'%3E%3Cg stroke='%23ffffff' stroke-opacity='0.048' stroke-width='0.6'%3E%3Cline x1='0' y1='2' x2='80' y2='2'/%3E%3Cline x1='0' y1='7' x2='80' y2='7'/%3E%3Cline x1='0' y1='13' x2='80' y2='13'/%3E%3Cline x1='0' y1='19' x2='80' y2='19'/%3E%3C/g%3E%3Cg stroke='%23000000' stroke-opacity='0.06' stroke-width='0.5'%3E%3Cline x1='0' y1='4' x2='80' y2='4'/%3E%3Cline x1='0' y1='10' x2='80' y2='10'/%3E%3Cline x1='0' y1='16' x2='80' y2='16'/%3E%3Cline x1='0' y1='22' x2='80' y2='22'/%3E%3C/g%3E%3C/svg%3E\")";

const SVG_VELVET_MATTE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cg fill='%23ffffff' fill-opacity='0.032'%3E%3Ccircle cx='5' cy='7' r='0.55'/%3E%3Ccircle cx='17' cy='11' r='0.5'/%3E%3Ccircle cx='31' cy='6' r='0.55'/%3E%3Ccircle cx='9' cy='23' r='0.5'/%3E%3Ccircle cx='25' cy='21' r='0.6'/%3E%3Ccircle cx='36' cy='28' r='0.5'/%3E%3Ccircle cx='13' cy='35' r='0.55'/%3E%3Ccircle cx='29' cy='37' r='0.5'/%3E%3C/g%3E%3Cg fill='%23000000' fill-opacity='0.08'%3E%3Ccircle cx='11' cy='4' r='0.5'/%3E%3Ccircle cx='23' cy='15' r='0.5'/%3E%3Ccircle cx='4' cy='31' r='0.5'/%3E%3Ccircle cx='33' cy='18' r='0.5'/%3E%3C/g%3E%3C/svg%3E\")";

const SVG_PEARL_SILK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Cpath d='M0 18 Q9 14 18 18 T36 18' stroke='%230d9488' stroke-opacity='0.035' fill='none' stroke-width='0.7'/%3E%3Cpath d='M0 6 Q9 2 18 6 T36 6' stroke='%23ffffff' stroke-opacity='0.09' fill='none' stroke-width='0.7'/%3E%3C/svg%3E\")";

const SVG_DOT_MATRIX =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Ccircle cx='2' cy='2' r='0.65' fill='%2334d399' fill-opacity='0.14'/%3E%3Ccircle cx='10' cy='10' r='0.55' fill='%2334d399' fill-opacity='0.09'/%3E%3C/svg%3E\")";

export function getMicroTextureUrl(texture: TemplateMaterialTexture): string {
  switch (texture) {
    case "silk-cotton":
      return SVG_SILK_COTTON;
    case "cotton-fiber":
      return SVG_COTTON_FIBER;
    case "linen-weave":
      return SVG_LINEN_WEAVE;
    case "brushed-horizontal":
      return SVG_BRUSHED_METAL;
    case "velvet-matte":
      return SVG_VELVET_MATTE;
    case "pearl-silk":
      return SVG_PEARL_SILK;
    case "dot-matrix":
      return SVG_DOT_MATRIX;
    case "fine-grain":
    default:
      return SVG_PAPER_GRAIN;
  }
}

interface Template3DProfile {
  finish: PhysicalCardFinish;
  material: PhysicalCardMaterialPreset;
  finishLabel: string;
  layoutVariant: Template3DLayoutVariant;
  badgeTag: string;
  materialConfig: TemplateMaterialConfig;
  customFrontBg?: string;
  customBackBg?: string;
  customAccent?: string;
  customEdge?: string;
  customEdgeHighlight?: string;
}

export const TEMPLATE_3D_PROFILES: Record<string, Template3DProfile> = {
  aurora: {
    finish: "gold-foil",
    material: "matte-black",
    finishLabel: "Matte Black · Champagne Gold Foil",
    layoutVariant: "aurora-prism",
    badgeTag: "AURORA BLACK GOLD",
    materialConfig: {
      materialType: "soft-touch-matte",
      baseColor: "#101114",
      roughness: 0.86,
      metallic: 0.28,
      texture: "velvet-matte",
      edgeFinish: "gold-foil-gilt",
      edgeLayerColors: ["#191A1E", "#C6A15A", "#08090C"],
      foilColor: "#C6A15A",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.34,
      layoutArchetype: "luxury-crest",
    },
    customFrontBg:
      "radial-gradient(ellipse 82% 68% at 18% 12%, rgba(241,213,141,0.08), transparent 52%), linear-gradient(145deg, #191A1E 0%, #101114 55%, #08090C 100%)",
    customBackBg:
      "radial-gradient(circle at 80% 82%, rgba(198,161,90,0.09), transparent 52%), linear-gradient(155deg, #08090C 0%, #101114 56%, #191A1E 100%)",
    customAccent: "#C6A15A",
    customEdge: "#08090C",
    customEdgeHighlight: "#C6A15A",
  },
  "noir-luxe": {
    finish: "gold-foil",
    material: "matte-black",
    finishLabel: "Obsidian Matte · 24K Gold Foil",
    layoutVariant: "noir-luxe-foil",
    badgeTag: "NOIR ATELIER",
    materialConfig: {
      materialType: "soft-touch-matte",
      baseColor: "#11141B",
      roughness: 0.84,
      metallic: 0.25,
      texture: "velvet-matte",
      edgeFinish: "gold-foil-gilt",
      edgeLayerColors: ["#1C2029", "#D9AF52", "#090B10"],
      foilColor: "#E8C66A",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.36,
      layoutArchetype: "luxury-crest",
    },
    customAccent: "#E8C66A",
    customEdge: "#090B10",
    customEdgeHighlight: "#E8C66A",
  },
  meridian: {
    finish: "brushed-metal",
    material: "brand",
    finishLabel: "Midnight Navy · Brushed Alloy",
    layoutVariant: "meridian-band",
    badgeTag: "EXECUTIVE",
    materialConfig: {
      materialType: "cotton-paper",
      baseColor: "#0F2342",
      roughness: 0.62,
      metallic: 0.42,
      texture: "cotton-fiber",
      edgeFinish: "silver-bevel",
      edgeLayerColors: ["#1B3560", "#CBD5E1", "#081224"],
      foilColor: "#C7DDFB",
      embossStyle: "embossed",
      reflectionStrength: 0.38,
      layoutArchetype: "editorial-split",
    },
    customFrontBg:
      "radial-gradient(ellipse 75% 65% at 22% 18%, rgba(147,197,253,0.14), transparent 55%), linear-gradient(135deg, #091529 0%, #102849 52%, #071020 100%)",
    customBackBg:
      "linear-gradient(155deg, #071020 0%, #122C50 60%, #081324 100%)",
    customAccent: "#93C5FD",
    customEdge: "#060D1A",
    customEdgeHighlight: "#CBD5E1",
  },
  "slate-pro": {
    finish: "brushed-metal",
    material: "brand",
    finishLabel: "Graphite & Sterling Silver",
    layoutVariant: "slate-precision",
    badgeTag: "PRECISION SPEC",
    materialConfig: {
      materialType: "brushed-metal",
      baseColor: "#222D3D",
      roughness: 0.38,
      metallic: 0.85,
      texture: "brushed-horizontal",
      edgeFinish: "silver-bevel",
      edgeLayerColors: ["#475569", "#E2E8F0", "#0F172A"],
      foilColor: "#E2E8F0",
      embossStyle: "debossed",
      reflectionStrength: 0.56,
      layoutArchetype: "modern-satin",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 15% 15%, rgba(226,232,240,0.14), transparent 50%), linear-gradient(140deg, #323F52 0%, #1D2736 56%, #0F1724 100%)",
    customBackBg:
      "linear-gradient(160deg, #0F1724 0%, #1D2736 52%, #303D4F 100%)",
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
    materialConfig: {
      materialType: "cotton-paper",
      baseColor: "#FBF9F4",
      roughness: 0.82,
      metallic: 0.04,
      texture: "cotton-fiber",
      edgeFinish: "painted-edge",
      edgeLayerColors: ["#EFECE4", "#D94E3B", "#DDD7CB"],
      embossStyle: "letterpress",
      reflectionStrength: 0.16,
      layoutArchetype: "editorial-split",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 18% 12%, #FFFFFF 0%, #FAF7F1 55%, #EFEAE0 100%)",
    customBackBg:
      "linear-gradient(160deg, #EFEAE0 0%, #FCFBF8 62%, #F3EFE7 100%)",
    customAccent: "#D94E3B",
    customEdge: "#D94E3B",
    customEdgeHighlight: "#FFFFFF",
  },
  "clinic-care": {
    finish: "glossy",
    material: "pearl-white",
    finishLabel: "Clinical Pearl Cotton · Teal Foil",
    layoutVariant: "clinic-care-seal",
    badgeTag: "VERIFIED PRACTICE",
    materialConfig: {
      materialType: "pearl-finish",
      baseColor: "#F7FCFB",
      roughness: 0.28,
      metallic: 0.18,
      texture: "pearl-silk",
      edgeFinish: "painted-edge",
      edgeLayerColors: ["#E4F4F1", "#0F766E", "#C8E6E0"],
      foilColor: "#0F766E",
      embossStyle: "embossed",
      reflectionStrength: 0.44,
      layoutArchetype: "editorial-split",
    },
    customFrontBg:
      "radial-gradient(ellipse 85% 75% at 15% 15%, #FFFFFF 0%, #F4FBF9 58%, #E1F5F1 100%)",
    customBackBg:
      "linear-gradient(160deg, #E8F7F4 0%, #FFFFFF 65%, #EDF9F6 100%)",
    customAccent: "#0F766E",
    customEdge: "#14B8A6",
    customEdgeHighlight: "#FFFFFF",
  },
  "estate-prime": {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Warm Ivory · Bronze Embossing",
    layoutVariant: "estate-prime-crest",
    badgeTag: "PRIVATE ESTATES",
    materialConfig: {
      materialType: "embossed-paper",
      baseColor: "#F8F1E4",
      roughness: 0.72,
      metallic: 0.26,
      texture: "fine-grain",
      edgeFinish: "bronze-gilt",
      edgeLayerColors: ["#EFE4CE", "#B98A48", "#DAC5A2"],
      foilColor: "#9A6B32",
      embossStyle: "embossed",
      reflectionStrength: 0.28,
      layoutArchetype: "luxury-crest",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 22% 16%, #FFFDF8 0%, #F7EFE0 56%, #E9DAC0 100%)",
    customBackBg:
      "linear-gradient(160deg, #EADBC3 0%, #FCF8F0 60%, #F2E6D2 100%)",
    customAccent: "#8A5A2B",
    customEdge: "#B98A48",
    customEdgeHighlight: "#FFFDF6",
  },
  scholar: {
    finish: "matte",
    material: "brand",
    finishLabel: "Oxford Parchment Uncoated",
    layoutVariant: "scholar-archive",
    badgeTag: "FELLOWSHIP",
    materialConfig: {
      materialType: "uncoated-paper",
      baseColor: "#FAF3E4",
      roughness: 0.88,
      metallic: 0.03,
      texture: "fine-grain",
      edgeFinish: "cotton-layered",
      edgeLayerColors: ["#F3E9D4", "#8B1E24", "#DFCEB2"],
      embossStyle: "letterpress",
      reflectionStrength: 0.14,
      layoutArchetype: "heritage-letterpress",
    },
    customFrontBg:
      "radial-gradient(ellipse 85% 75% at 18% 15%, #FFFDF8 0%, #FAF3E5 58%, #EFE2CA 100%)",
    customBackBg:
      "linear-gradient(160deg, #F0E3CC 0%, #FFFDF7 60%, #F8EFE0 100%)",
    customAccent: "#8B1E24",
    customEdge: "#8B1E24",
    customEdgeHighlight: "#FFFBEB",
  },
  hearth: {
    finish: "matte",
    material: "brand",
    finishLabel: "Terracotta Linen Stock",
    layoutVariant: "hearth-craft",
    badgeTag: "ARTISAN HOUSE",
    materialConfig: {
      materialType: "linen-texture",
      baseColor: "#F9EBDC",
      roughness: 0.86,
      metallic: 0.04,
      texture: "linen-weave",
      edgeFinish: "painted-edge",
      edgeLayerColors: ["#EED5BE", "#B5441C", "#DCBAA0"],
      embossStyle: "letterpress",
      reflectionStrength: 0.15,
      layoutArchetype: "heritage-letterpress",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 18% 15%, #FFF9F2 0%, #FAECE0 56%, #F2D7BD 100%)",
    customBackBg:
      "linear-gradient(160deg, #F4DEC7 0%, #FFF8F0 60%, #FAEADA 100%)",
    customAccent: "#B5441C",
    customEdge: "#C2410C",
    customEdgeHighlight: "#FFF7ED",
  },
  counsel: {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Oxblood Soft-Touch · Brass Foil",
    layoutVariant: "counsel-monogram",
    badgeTag: "CHAMBERS",
    materialConfig: {
      materialType: "soft-touch-matte",
      baseColor: "#360B18",
      roughness: 0.8,
      metallic: 0.3,
      texture: "velvet-matte",
      edgeFinish: "gold-foil-gilt",
      edgeLayerColors: ["#5B1A2E", "#D4AC50", "#1C050C"],
      foilColor: "#E2BD61",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.34,
      layoutArchetype: "luxury-crest",
    },
    customFrontBg:
      "radial-gradient(circle at 20% 18%, rgba(226,189,97,0.16), transparent 48%), linear-gradient(145deg, #4D1124 0%, #340A17 56%, #1D050C 100%)",
    customBackBg:
      "linear-gradient(160deg, #1D050C 0%, #340A17 55%, #4D1124 100%)",
    customAccent: "#E2BD61",
    customEdge: "#1A040B",
    customEdgeHighlight: "#E2BD61",
  },
  terminal: {
    finish: "brushed-metal",
    material: "matte-black",
    finishLabel: "Anodized Carbon · Dot Matrix",
    layoutVariant: "terminal-cli",
    badgeTag: "SYS::ACTIVE",
    materialConfig: {
      materialType: "anodized-matte",
      baseColor: "#0F141B",
      roughness: 0.68,
      metallic: 0.55,
      texture: "dot-matrix",
      edgeFinish: "painted-edge",
      edgeLayerColors: ["#1F2937", "#10B981", "#090D12"],
      foilColor: "#34D399",
      embossStyle: "debossed",
      reflectionStrength: 0.38,
      layoutArchetype: "modern-satin",
    },
    customFrontBg:
      "radial-gradient(circle at 86% 18%, rgba(16,185,129,0.15), transparent 48%), linear-gradient(145deg, #0D1117 0%, #151B24 60%, #090C10 100%)",
    customBackBg:
      "linear-gradient(160deg, #090C10 0%, #151B24 58%, #0D1117 100%)",
    customAccent: "#34D399",
    customEdge: "#05070A",
    customEdgeHighlight: "#34D399",
  },
  ledger: {
    finish: "metallic",
    material: "brand",
    finishLabel: "Emerald Soft-Touch · Gold Foil",
    layoutVariant: "ledger-vault",
    badgeTag: "TREASURY",
    materialConfig: {
      materialType: "soft-touch-matte",
      baseColor: "#063327",
      roughness: 0.65,
      metallic: 0.4,
      texture: "velvet-matte",
      edgeFinish: "gold-foil-gilt",
      edgeLayerColors: ["#104E3E", "#D8B663", "#041C16"],
      foilColor: "#D8B663",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.4,
      layoutArchetype: "luxury-crest",
    },
    customFrontBg:
      "radial-gradient(circle at 18% 18%, rgba(216,182,99,0.16), transparent 50%), linear-gradient(135deg, #074233 0%, #063327 52%, #031D16 100%)",
    customBackBg:
      "linear-gradient(160deg, #031D16 0%, #063327 55%, #084737 100%)",
    customAccent: "#D8B663",
    customEdge: "#022C22",
    customEdgeHighlight: "#A7F3D0",
  },
  "studio-folio": {
    finish: "glossy",
    material: "brand",
    finishLabel: "Ivory Uncoated · Indigo Print",
    layoutVariant: "studio-folio-frame",
    badgeTag: "DIR. CUT",
    materialConfig: {
      materialType: "uncoated-paper",
      baseColor: "#F9F7F1",
      roughness: 0.68,
      metallic: 0.08,
      texture: "fine-grain",
      edgeFinish: "painted-edge",
      edgeLayerColors: ["#EAE6DD", "#4338CA", "#D8D3C8"],
      embossStyle: "letterpress",
      reflectionStrength: 0.24,
      layoutArchetype: "editorial-split",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 18% 14%, #FFFFFF 0%, #F7F5EE 56%, #EAE6DC 100%)",
    customBackBg:
      "linear-gradient(160deg, #EBE7DE 0%, #FDFCF8 62%, #F2EFE7 100%)",
    customAccent: "#3730A3",
    customEdge: "#4338CA",
    customEdgeHighlight: "#FFFFFF",
  },
  zen: {
    finish: "matte",
    material: "pearl-white",
    finishLabel: "Washi Monochrome Cotton",
    layoutVariant: "zen-minimal",
    badgeTag: "STILLNESS",
    materialConfig: {
      materialType: "linen-texture",
      baseColor: "#F4F3EE",
      roughness: 0.88,
      metallic: 0.02,
      texture: "linen-weave",
      edgeFinish: "cotton-layered",
      edgeLayerColors: ["#EAE7DE", "#8F9A8E", "#D6D2C6"],
      embossStyle: "debossed",
      reflectionStrength: 0.14,
      layoutArchetype: "heritage-letterpress",
    },
    customFrontBg:
      "radial-gradient(ellipse 80% 70% at 20% 15%, #FCFBF8 0%, #F3F2EC 58%, #E6E3DA 100%)",
    customBackBg:
      "linear-gradient(160deg, #E8E5DC 0%, #F9F8F4 65%, #EFECE4 100%)",
    customAccent: "#4A6B57",
    customEdge: "#B9C0B6",
    customEdgeHighlight: "#FFFFFF",
  },
  verve: {
    finish: "glossy",
    material: "brand",
    finishLabel: "Plum Satin · Rose Foil",
    layoutVariant: "verve-gradient",
    badgeTag: "CAMPAIGN",
    materialConfig: {
      materialType: "metallic-satin",
      baseColor: "#5C165B",
      roughness: 0.3,
      metallic: 0.6,
      texture: "pearl-silk",
      edgeFinish: "gold-foil-gilt",
      edgeLayerColors: ["#7D2479", "#E8B17E", "#320C3D"],
      foilColor: "#F4C58E",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.54,
      layoutArchetype: "modern-satin",
    },
    customFrontBg:
      "radial-gradient(circle at 82% 20%, rgba(251,146,60,0.34), transparent 50%), linear-gradient(135deg, #831843 0%, #6B175A 48%, #410F48 100%)",
    customBackBg:
      "linear-gradient(160deg, #410F48 0%, #701A5C 55%, #561243 100%)",
    customAccent: "#F4C58E",
    customEdge: "#410F48",
    customEdgeHighlight: "#FED7AA",
  },
  atelier: {
    finish: "gold-foil",
    material: "brand",
    finishLabel: "Champagne Silk Cotton · Gold Foil",
    layoutVariant: "atelier-couture",
    badgeTag: "HAUTE ATELIER",
    materialConfig: {
      materialType: "cotton-paper",
      baseColor: "#F2E7D4",
      roughness: 0.72,
      metallic: 0.24,
      texture: "silk-cotton",
      edgeFinish: "bronze-gilt",
      edgeLayerColors: ["#FAF7F0", "#B18A4A", "#C6A46A"],
      foilColor: "#B18A4A",
      embossStyle: "foil-stamped",
      reflectionStrength: 0.36,
      layoutArchetype: "luxury-crest",
    },
    customFrontBg:
      "radial-gradient(circle at 22% 16%, #FAF7F0 0%, #F2E7D4 58%, #E6D5B8 100%)",
    customBackBg:
      "linear-gradient(158deg, #EAE0CC 0%, #FAF7F0 52%, #F2E7D4 100%)",
    customAccent: "#B18A4A",
    customEdge: "#C6A46A",
    customEdgeHighlight: "#E5CB91",
  },
};

export const TEMPLATE_MATERIAL_CONFIGS: Record<string, TemplateMaterialConfig> = Object.fromEntries(
  Object.entries(TEMPLATE_3D_PROFILES).map(([id, profile]) => [id, profile.materialConfig]),
);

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
  materialConfig: TemplateMaterialConfig;
  microTextureUrl: string;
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
    const lineA = isDark ? "rgba(255,255,255,0.032)" : "rgba(15,23,42,0.028)";
    const lineB = isDark ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.22)";
    return {
      textureOverlay: `repeating-linear-gradient(90deg, ${lineA} 0px, ${lineA} 1px, transparent 1px, transparent 3px), repeating-linear-gradient(180deg, ${lineB} 0px, transparent 2px, transparent 4px)`,
      specularIntensity: 0.42,
    };
  }
  if (finish === "metallic") {
    return {
      textureOverlay: `linear-gradient(125deg, rgba(255,255,255,0.12) 0%, transparent 45%, rgba(255,255,255,0.07) 100%)`,
      specularIntensity: 0.46,
    };
  }
  if (finish === "glossy") {
    return {
      textureOverlay: `linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 38%, transparent 52%, rgba(255,255,255,0.06) 100%)`,
      specularIntensity: 0.52,
    };
  }
  if (finish === "gold-foil") {
    return {
      textureOverlay: `radial-gradient(circle at 22% 18%, rgba(246,211,101,0.1), transparent 55%)`,
      specularIntensity: 0.42,
    };
  }
  const grain = isDark ? "rgba(255,255,255,0.015)" : "rgba(15,23,42,0.016)";
  return {
    textureOverlay: `linear-gradient(140deg, ${grain} 0%, transparent 48%, ${grain} 100%)`,
    specularIntensity: 0.18,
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
    materialConfig: {
      materialType: "metallic-satin",
      baseColor: "#1E293B",
      roughness: 0.45,
      metallic: 0.5,
      texture: "fine-grain",
      edgeFinish: "silver-bevel",
      edgeLayerColors: ["#334155", "#CBD5E1", "#0F172A"],
      embossStyle: "embossed",
      reflectionStrength: 0.4,
      layoutArchetype: "modern-satin",
    },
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
      baseTop = templateId === "aurora" ? "#191A1E" : "#1B202B";
      baseBottom = templateId === "aurora" ? "#08090C" : "#0A0D13";
      textColor = templateId === "aurora" ? "#F7F4EC" : "#F8FAFC";
      mutedTextColor = templateId === "aurora" ? "#B9B4AA" : "#A3B1C6";
      accentColor =
        templateId === "aurora"
          ? "#C6A15A"
          : finish === "gold-foil"
            ? "#E8C66A"
            : !hasMaterialOverride && profile.customAccent
              ? profile.customAccent
              : tokens.accentColor;
      edgeColor = profile.customEdge ?? "#08090C";
      edgeHighlightColor =
        templateId === "aurora"
          ? "#C6A15A"
          : finish === "gold-foil"
            ? "#D9AF52"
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
      const darkBrandIds = new Set(["aurora", "meridian", "slate-pro", "counsel", "ledger", "verve"]);
      const lightOverrideIds = new Set(["estate-prime", "studio-folio", "scholar", "hearth", "canvas", "clinic-care", "zen"]);
      if (!hasMaterialOverride && templateId === "atelier") {
        isDark = false;
        baseTop = "#FAF7F0";
        baseBottom = "#F2E7D4";
        textColor = "#382719";
        mutedTextColor = "#827464";
        accentColor = profile.customAccent ?? "#B18A4A";
        edgeColor = profile.customEdge ?? "#C6A46A";
        edgeHighlightColor = profile.customEdgeHighlight ?? "#E5CB91";
      } else if (!hasMaterialOverride && lightOverrideIds.has(templateId)) {
        isDark = false;
        baseTop = adjustHex(profile.materialConfig.baseColor, 6);
        baseBottom = adjustHex(profile.materialConfig.baseColor, -14);
        textColor = "#141B29";
        mutedTextColor = "#5B6472";
        accentColor = profile.customAccent ?? tokens.primaryColor;
        edgeColor = profile.customEdge ?? adjustHex(profile.materialConfig.baseColor, -26);
        edgeHighlightColor = profile.customEdgeHighlight ?? "#FFFFFF";
      } else {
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
          baseBottom = adjustHex(tokens.surfaceColor, -14);
          textColor = tokens.textColor;
          mutedTextColor = tokens.mutedTextColor;
          accentColor = profile.customAccent ?? tokens.primaryColor;
          edgeColor = profile.customEdge ?? adjustHex(tokens.primaryColor, -24);
          edgeHighlightColor = profile.customEdgeHighlight ?? "#FFFFFF";
        }
      }
      break;
    }
  }

  const effectiveMaterialConfig: TemplateMaterialConfig =
    material === "matte-black" &&
    templateId !== "noir-luxe" &&
    templateId !== "terminal" &&
    templateId !== "aurora"
      ? {
          ...profile.materialConfig,
          materialType: "soft-touch-matte",
          baseColor: "#141821",
          edgeFinish: finish === "gold-foil" ? "gold-foil-gilt" : "painted-edge",
          edgeLayerColors: ["#1E232E", finish === "gold-foil" ? "#D9AF52" : accentColor, "#090B10"],
        }
      : material === "silver"
        ? {
            ...profile.materialConfig,
            materialType: "brushed-metal",
            baseColor: "#E2E8F0",
            edgeFinish: "silver-bevel",
            edgeLayerColors: ["#F8FAFC", "#94A3B8", "#CBD5E1"],
          }
        : material === "metallic-gold"
          ? {
              ...profile.materialConfig,
              materialType: "metallic-satin",
              baseColor: "#DFBC5B",
              edgeFinish: "gold-foil-gilt",
              edgeLayerColors: ["#FCE8A6", "#B88A32", "#8B6520"],
            }
          : profile.materialConfig;

  const { textureOverlay, specularIntensity } = buildFinishTexture(finish, isDark);
  const foilGradient =
    finish === "gold-foil"
      ? isDark
        ? templateId === "aurora"
          ? "linear-gradient(135deg, #F7F4EC 0%, #F1D58D 42%, #C6A15A 78%, #8E6934 100%)"
          : "linear-gradient(135deg, #FFF2BD 0%, #E8C66A 34%, #B98727 68%, #FCE694 100%)"
        : templateId === "atelier"
          ? "linear-gradient(135deg, #241A14 0%, #382719 42%, #7D5B2B 78%, #B18A4A 100%)"
          : "linear-gradient(135deg, #6E471B 0%, #9E6E2E 42%, #7D5220 72%, #B4833E 100%)"
      : finish === "metallic" || finish === "brushed-metal"
        ? isDark
          ? "linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 52%, #F8FAFC 100%)"
          : undefined
        : undefined;

  const embossShadow = isDark
    ? "0 1px 0 rgba(255,255,255,0.14), 0 -1px 1px rgba(0,0,0,0.72)"
    : templateId === "atelier"
      ? "0 1px 0 rgba(250,247,240,0.95), 0 -0.5px 0 rgba(36,26,20,0.16)"
      : "0 1px 0 rgba(255,255,255,0.92), 0 -0.5px 0 rgba(15,23,42,0.14)";

  const useCustomGradient =
    !overrides?.backgroundColor &&
    !overrides?.surfaceColor &&
    !overrides?.cardMaterialPreset &&
    Boolean(profile.customFrontBg);

  const customDesign = overrides?.customDesign;
  const customIsDark = customDesign ? luminance(customDesign.front.background) < 0.28 : isDark;
  const customEdgePair: { edge: string; highlight: string } | null = customDesign
    ? customDesign.material.edge === "metallic-gold"
      ? { edge: "#8E6934", highlight: "#E5CB91" }
      : customDesign.material.edge === "bronze-gilt"
        ? { edge: "#B18A4A", highlight: "#FAF7F0" }
        : customDesign.material.edge === "silver-bevel"
          ? { edge: "#64748B", highlight: "#F8FAFC" }
          : customDesign.material.edge === "pearl-edge"
            ? { edge: "#D6CBB8", highlight: "#FFFFFF" }
            : { edge: "#191A1E", highlight: customDesign.theme.border }
    : null;

  return {
    finish,
    finishLabel,
    material,
    materialConfig: customEdgePair
      ? {
          ...effectiveMaterialConfig,
          edgeLayerColors: [customEdgePair.edge, customEdgePair.highlight, customEdgePair.edge],
        }
      : effectiveMaterialConfig,
    microTextureUrl: getMicroTextureUrl(effectiveMaterialConfig.texture),
    layoutVariant: profile.layoutVariant,
    badgeTag: profile.badgeTag,
    isDark: customIsDark,
    frontBackground: customDesign
      ? customDesign.front.backgroundSecondary
        ? `linear-gradient(145deg, ${customDesign.front.backgroundSecondary} 0%, ${customDesign.front.background} 100%)`
        : customDesign.front.background
      : useCustomGradient
        ? (profile.customFrontBg as string)
        : `linear-gradient(145deg, ${baseTop} 0%, ${baseBottom} 100%)`,
    backBackground: customDesign
      ? customDesign.back.backgroundSecondary
        ? `linear-gradient(155deg, ${customDesign.back.backgroundSecondary} 0%, ${customDesign.back.background} 100%)`
        : customDesign.back.background
      : useCustomGradient
        ? (profile.customBackBg ?? (profile.customFrontBg as string))
        : `linear-gradient(160deg, ${baseBottom} 0%, ${baseTop} 100%)`,
    textColor: customDesign ? customDesign.theme.text : textColor,
    mutedTextColor: customDesign ? customDesign.theme.mutedText : mutedTextColor,
    accentColor: customDesign ? customDesign.theme.primary : accentColor,
    foilGradient,
    edgeColor: customEdgePair ? customEdgePair.edge : edgeColor,
    edgeHighlightColor: customEdgePair ? customEdgePair.highlight : edgeHighlightColor,
    innerBorderColor:
      finish === "gold-foil"
        ? isDark
          ? templateId === "aurora"
            ? "rgba(159, 121, 61, 0.56)"
            : "rgba(232, 198, 106, 0.48)"
          : templateId === "atelier"
            ? "rgba(198, 164, 106, 0.52)"
            : "rgba(138, 90, 43, 0.34)"
        : isDark
          ? "rgba(255, 255, 255, 0.16)"
          : "rgba(15, 23, 42, 0.14)",
    embossShadow,
    textureOverlay,
    specularIntensity: Math.max(specularIntensity, effectiveMaterialConfig.reflectionStrength),
    qrPlateBg: templateId === "atelier" && !isDark ? "#FAF7F0" : "#FFFFFF",
    qrPlateBorder:
      finish === "gold-foil"
        ? templateId === "atelier"
          ? "rgba(198, 164, 106, 0.72)"
          : "rgba(198, 154, 67, 0.65)"
        : "rgba(148, 163, 184, 0.42)",
  };
}
