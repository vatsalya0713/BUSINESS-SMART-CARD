import type { TemplateFontKey } from "@/config/template-fonts";
import type { PhysicalCardFinish, PhysicalCardMaterialPreset } from "./card";

export type StudioCategory =
  | "minimal"
  | "luxury"
  | "corporate"
  | "medical"
  | "real-estate"
  | "education"
  | "legal"
  | "restaurant"
  | "creative"
  | "developer"
  | "finance"
  | "agency"
  | "consultant"
  | "freelancer"
  | "personal";

export const CARD_DESIGN_SCHEMA_VERSION = 1 as const;
export const MAX_DESIGN_ELEMENTS_PER_SIDE = 18;
export const MAX_AI_PROMPT_LENGTH = 1500;
export const MAX_DESIGN_JSON_BYTES = 48_000;

export type CardDesignElementType =
  | "heading"
  | "subheading"
  | "text"
  | "company_logo"
  | "profile_image"
  | "monogram"
  | "shape"
  | "divider"
  | "qr_code"
  | "phone"
  | "whatsapp"
  | "email"
  | "website"
  | "address"
  | "social_icons"
  | "custom_link"
  | "nfc_icon"
  | "slug_badge";

export type CardDesignDataBinding =
  | "fullName"
  | "designation"
  | "companyName"
  | "tagline"
  | "phone"
  | "whatsapp"
  | "email"
  | "website"
  | "address"
  | "slug"
  | "qr"
  | "logo"
  | "photo"
  | "socials";

export type CardDesignShapeKind =
  | "rectangle"
  | "circle"
  | "line"
  | "corner-frame"
  | "wave"
  | "diamond";

export type StudioFrontLayoutPreset =
  | "executive-minimal"
  | "editorial-split"
  | "centered-monogram"
  | "signature-stripe"
  | "modern-diagonal";

export type StudioBackLayoutPreset =
  | "contact-qr"
  | "minimal-qr"
  | "split-luxury"
  | "centered-seal";

export type StudioEdgeStyle =
  | "metallic-gold"
  | "silver-bevel"
  | "bronze-gilt"
  | "matte-edge"
  | "pearl-edge";

export interface CardDesignElementStyle {
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700;
  fontFamily?: "heading" | "body" | "mono";
  textAlign?: "left" | "center" | "right";
  letterSpacing?: number;
  uppercase?: boolean;
  shapeKind?: CardDesignShapeKind;
}

export interface CardDesignElement {
  id: string;
  type: CardDesignElementType;
  /** Optional static text or caption when no dynamic binding overrides it. */
  label?: string;
  /** Optional dynamic card field binding so saved templates stay reusable across users. */
  binding?: CardDesignDataBinding;
  /** Approved HTTPS/local media path for logo or image elements (SSRF/script checked). */
  assetUrl?: string;
  /** Safe external link for custom_link elements. */
  href?: string;
  /** Percentage left offset (0..92) relative to 3.5:2 landscape card canvas. */
  x: number;
  /** Percentage top offset (0..92) relative to 3.5:2 landscape card canvas. */
  y: number;
  /** Percentage width (2..100). */
  width: number;
  /** Percentage height (1..100). */
  height: number;
  rotation: number;
  opacity: number;
  zIndex: number;
  visible: boolean;
  locked?: boolean;
  style: CardDesignElementStyle;
}

export interface CardDesignFrontSide {
  background: string;
  backgroundSecondary?: string;
  layout: StudioFrontLayoutPreset;
  elements: CardDesignElement[];
}

export interface CardDesignBackSide {
  background: string;
  backgroundSecondary?: string;
  layout: StudioBackLayoutPreset;
  elements: CardDesignElement[];
}

export interface CardDesignDocument {
  schemaVersion: typeof CARD_DESIGN_SCHEMA_VERSION;
  designName: string;
  category: StudioCategory;
  description: string;
  /** Registered built-in template ID used as base renderer & profile fallback. */
  baseTemplateId: string;
  front: CardDesignFrontSide;
  back: CardDesignBackSide;
  theme: {
    primary: string;
    accent: string;
    surface: string;
    text: string;
    mutedText: string;
    border: string;
  };
  typography: {
    heading: TemplateFontKey;
    body: TemplateFontKey;
  };
  material: {
    surface: PhysicalCardMaterialPreset;
    finish: PhysicalCardFinish;
    edge: StudioEdgeStyle;
  };
  physical: {
    cornerRadius: number;
    thickness: number;
  };
}

export type CustomTemplateOwnerType = "individual" | "organization";
export type CustomTemplateVisibility = "private" | "organization";
export type CustomTemplateStatus = "active" | "archived";

export interface CustomCardTemplate {
  id: string;
  ownerType: CustomTemplateOwnerType;
  ownerUserId?: string;
  organizationId?: string;
  createdByUserId: string;
  name: string;
  description: string;
  category: StudioCategory;
  visibility: CustomTemplateVisibility;
  status: CustomTemplateStatus;
  version: number;
  schemaVersion: number;
  baseRendererKey: string;
  designConfig: CardDesignDocument;
  previewStoragePath?: string;
  sourcePrompt?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface AIDesignPreferencesInput {
  industry?: string;
  style?: string;
  primaryColor?: string;
  material?: PhysicalCardMaterialPreset;
  finish?: PhysicalCardFinish;
  frontLayout?: StudioFrontLayoutPreset;
  backLayout?: StudioBackLayoutPreset;
  logoUrl?: string;
  referenceImageUrl?: string;
}

export interface AIGeneratedDesignPayload {
  design: CardDesignDocument;
  provider: string;
  model: string;
  generatedAt: string;
  variationSeed?: string;
}

export interface AIGenerationStatus {
  configured: boolean;
  provider: "openai" | "gemini" | "none";
  model: string | null;
  message: string;
}
