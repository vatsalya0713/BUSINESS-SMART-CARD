import type { BusinessCategory, CardSectionType, CardThemeOverrides } from "./card";
import type { TemplateFontKey } from "@/lib/fonts";

export type TemplateCategory =
  | "minimal"
  | "luxury"
  | "corporate"
  | "professional"
  | "creative"
  | "healthcare"
  | "real-estate"
  | "education"
  | "hospitality"
  | "legal"
  | "technology"
  | "finance"
  | "freelancer";

export type TemplateTier = "free" | "premium";

/** Header / hero composition. Each template picks one and styles it its own way. */
export type TemplateLayout =
  | "cover-centered"
  | "cover-left"
  | "split"
  | "full-bleed-photo"
  | "minimal-stack"
  | "sidebar"
  | "card-stack"
  | "editorial"
  | "terminal"
  | "badge";

/** Fully resolved design tokens consumed by a template renderer. */
export interface TemplateDesignTokens {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  headingFont: TemplateFontKey;
  bodyFont: TemplateFontKey;
  radius: NonNullable<CardThemeOverrides["radius"]>;
  buttonStyle: NonNullable<CardThemeOverrides["buttonStyle"]>;
  spacing: NonNullable<CardThemeOverrides["spacing"]>;
  backgroundStyle: NonNullable<CardThemeOverrides["backgroundStyle"]>;
  shadow: NonNullable<CardThemeOverrides["shadow"]>;
  borderStyle: NonNullable<CardThemeOverrides["borderStyle"]>;
}

export interface TemplatePreviewConfig {
  /** Mock card id used for marketplace previews. */
  sampleCardId: string;
  /** Accent used for marketplace thumbnails / chips. */
  thumbnailAccent: string;
  /** Short marketing description of the template. */
  description: string;
  /** Visual tags, e.g. ["Dark", "Serif", "Photo-led"]. */
  tags: string[];
}

/** Metadata-only template definition. Renderer components are loaded separately via `baseRendererKey`. */
export interface TemplateDefinition {
  id: string;
  slug: string;
  name: string;
  category: TemplateCategory;
  version: string;
  /** Key in trusted local renderer map (`TEMPLATE_RENDERERS`). Never user-executable code. */
  baseRendererKey?: string;
  tier: TemplateTier;
  layout: TemplateLayout;
  recommendedFor: BusinessCategory[];
  supportedSections: CardSectionType[];
  tokens: TemplateDesignTokens;
  preview: TemplatePreviewConfig;
  popularity: number;
  createdAt: string;
  status: "published" | "draft";
}

export interface TemplateCategoryOption {
  value: TemplateCategory;
  label: string;
}
