import { TEMPLATE_FONTS, type TemplateFontKey } from "@/config/template-fonts";
import { isApprovedImageUrl } from "@/lib/validations/common.schema";
import type {
  CardThemeOverrides,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  TemplateDefinition,
  TemplateDesignTokens,
} from "@/types";

const ALLOWED_RADII = new Set<TemplateDesignTokens["radius"]>(["none", "sm", "md", "lg", "full"]);
const ALLOWED_BUTTON_STYLES = new Set<TemplateDesignTokens["buttonStyle"]>(["solid", "outline", "soft", "pill"]);
const ALLOWED_SPACINGS = new Set<TemplateDesignTokens["spacing"]>(["compact", "comfortable", "spacious"]);
const ALLOWED_BACKGROUNDS = new Set<TemplateDesignTokens["backgroundStyle"]>([
  "plain",
  "gradient",
  "pattern",
  "image",
]);
const ALLOWED_SHADOWS = new Set<TemplateDesignTokens["shadow"]>(["none", "soft", "elevated"]);
const ALLOWED_BORDERS = new Set<TemplateDesignTokens["borderStyle"]>(["none", "hairline", "bold"]);
const ALLOWED_FINISHES = new Set<PhysicalCardFinish>([
  "matte",
  "glossy",
  "metallic",
  "brushed-metal",
  "gold-foil",
]);
const ALLOWED_MATERIALS = new Set<PhysicalCardMaterialPreset>([
  "brand",
  "matte-black",
  "metallic-gold",
  "silver",
  "pearl-white",
]);

/** Verify hex color so user overrides can never inject arbitrary CSS or properties. */
export function isSafeHexColor(value: string | undefined): value is string {
  return typeof value === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

function safeColor(candidate: string | undefined, fallback: string): string {
  return isSafeHexColor(candidate) ? candidate.trim() : fallback;
}

function safeFont(candidate: unknown, fallback: TemplateFontKey): TemplateFontKey {
  return typeof candidate === "string" && candidate in TEMPLATE_FONTS
    ? (candidate as TemplateFontKey)
    : fallback;
}

function safeEnum<T extends string>(candidate: unknown, allowlist: Set<T>, fallback: T): T {
  return typeof candidate === "string" && allowlist.has(candidate as T) ? (candidate as T) : fallback;
}

/** Safe fallback tokens used only when a template definition is unavailable. */
export const DEFAULT_TEMPLATE_TOKENS: TemplateDesignTokens = {
  primaryColor: "#2563EB",
  accentColor: "#6366F1",
  backgroundColor: "#F8FAFC",
  surfaceColor: "#FFFFFF",
  textColor: "#0F172A",
  mutedTextColor: "#64748B",
  borderColor: "#E2E8F0",
  headingFont: "inter",
  bodyFont: "inter",
  radius: "lg",
  buttonStyle: "solid",
  spacing: "comfortable",
  backgroundStyle: "plain",
  shadow: "soft",
  borderStyle: "hairline",
};

/**
 * Merge a template's design tokens with sanitized user overrides.
 * Invalid colors, fonts, spacing/layout enums, or unsafe background URLs
 * silently fall back to the template's trusted defaults.
 */
export function resolveTokens(
  template: TemplateDefinition,
  overrides: CardThemeOverrides = {},
): TemplateDesignTokens & {
  backgroundImageUrl?: string;
  cardFinish?: PhysicalCardFinish;
  cardMaterialPreset?: PhysicalCardMaterialPreset;
} {
  const t = template.tokens;
  const safeBgUrl =
    overrides.backgroundImageUrl && isApprovedImageUrl(overrides.backgroundImageUrl)
      ? overrides.backgroundImageUrl.trim()
      : undefined;
  const safeFinish =
    overrides.cardFinish && ALLOWED_FINISHES.has(overrides.cardFinish)
      ? overrides.cardFinish
      : undefined;
  const safeMaterial =
    overrides.cardMaterialPreset && ALLOWED_MATERIALS.has(overrides.cardMaterialPreset)
      ? overrides.cardMaterialPreset
      : undefined;

  return {
    ...t,
    primaryColor: safeColor(overrides.primaryColor, t.primaryColor),
    accentColor: safeColor(overrides.accentColor, t.accentColor),
    backgroundColor: safeColor(overrides.backgroundColor, t.backgroundColor),
    surfaceColor: safeColor(overrides.surfaceColor, t.surfaceColor),
    textColor: safeColor(overrides.textColor, t.textColor),
    headingFont: safeFont(overrides.headingFont, t.headingFont),
    bodyFont: safeFont(overrides.bodyFont, t.bodyFont),
    radius: safeEnum(overrides.radius, ALLOWED_RADII, t.radius),
    buttonStyle: safeEnum(overrides.buttonStyle, ALLOWED_BUTTON_STYLES, t.buttonStyle),
    spacing: safeEnum(overrides.spacing, ALLOWED_SPACINGS, t.spacing),
    backgroundStyle: safeEnum(overrides.backgroundStyle, ALLOWED_BACKGROUNDS, t.backgroundStyle),
    shadow: safeEnum(overrides.shadow, ALLOWED_SHADOWS, t.shadow),
    borderStyle: safeEnum(overrides.borderStyle, ALLOWED_BORDERS, t.borderStyle),
    ...(safeBgUrl ? { backgroundImageUrl: safeBgUrl } : {}),
    ...(safeFinish ? { cardFinish: safeFinish } : {}),
    ...(safeMaterial ? { cardMaterialPreset: safeMaterial } : {}),
  };
}
