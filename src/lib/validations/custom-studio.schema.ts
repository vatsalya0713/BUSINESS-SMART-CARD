import { z } from "zod";

import {
  CARD_DESIGN_SCHEMA_VERSION,
  MAX_AI_PROMPT_LENGTH,
  MAX_DESIGN_ELEMENTS_PER_SIDE,
  MAX_DESIGN_JSON_BYTES,
} from "@/types/custom-studio";

import { hexColorSchema, idSchema } from "./common.schema";

export const APPROVED_BASE_TEMPLATE_IDS = [
  "aurora",
  "noir-luxe",
  "meridian",
  "slate-pro",
  "canvas",
  "clinic-care",
  "estate-prime",
  "scholar",
  "hearth",
  "counsel",
  "terminal",
  "ledger",
  "studio-folio",
  "zen",
  "verve",
  "atelier",
] as const;

export const APPROVED_STUDIO_CATEGORIES = [
  "minimal",
  "luxury",
  "corporate",
  "medical",
  "real-estate",
  "education",
  "legal",
  "restaurant",
  "creative",
  "developer",
  "finance",
  "agency",
  "consultant",
  "freelancer",
  "personal",
] as const;

export const studioCategorySchema = z.enum(APPROVED_STUDIO_CATEGORIES);

const STUDIO_FONT_KEYS = [
  "geist",
  "inter",
  "manrope",
  "dmSans",
  "spaceGrotesk",
  "playfair",
  "cormorant",
  "fraunces",
  "mono",
] as const;

const STUDIO_MATERIALS = [
  "brand",
  "matte-black",
  "metallic-gold",
  "silver",
  "pearl-white",
] as const;

const STUDIO_FINISHES = [
  "matte",
  "glossy",
  "metallic",
  "brushed-metal",
  "gold-foil",
] as const;

const STUDIO_EDGE_STYLES = [
  "metallic-gold",
  "silver-bevel",
  "bronze-gilt",
  "matte-edge",
  "pearl-edge",
] as const;

const STUDIO_ELEMENT_TYPES = [
  "heading",
  "subheading",
  "text",
  "company_logo",
  "profile_image",
  "monogram",
  "shape",
  "divider",
  "qr_code",
  "phone",
  "whatsapp",
  "email",
  "website",
  "address",
  "social_icons",
  "custom_link",
  "nfc_icon",
  "slug_badge",
] as const;

const STUDIO_BINDINGS = [
  "fullName",
  "designation",
  "companyName",
  "tagline",
  "phone",
  "whatsapp",
  "email",
  "website",
  "address",
  "slug",
  "qr",
  "logo",
  "photo",
  "socials",
] as const;

const STUDIO_SHAPE_KINDS = [
  "rectangle",
  "circle",
  "line",
  "corner-frame",
  "wave",
  "diamond",
] as const;

const STUDIO_FRONT_LAYOUTS = [
  "executive-minimal",
  "editorial-split",
  "centered-monogram",
  "signature-stripe",
  "modern-diagonal",
] as const;

const STUDIO_BACK_LAYOUTS = [
  "contact-qr",
  "minimal-qr",
  "split-luxury",
  "centered-seal",
] as const;

const DANGEROUS_TEXT_RE =
  /<\s*\/?\s*(?:script|iframe|object|embed|style|svg|link|meta|form)|javascript:|vbscript:|data:text\/html|on\w+\s*=|expression\s*\(/i;

function safePlainString(maxLen: number, minLen = 0) {
  return z
    .string()
    .trim()
    .min(minLen)
    .max(maxLen)
    .refine((val) => !DANGEROUS_TEXT_RE.test(val), "Unsupported HTML or script syntax detected.");
}

/**
 * Blocks SSRF (loopback, RFC1918 private networks, metadata IP, localhost), SVG images,
 * and dangerous protocols while allowing approved HTTPS URLs and local paths.
 */
export function isSafeStudioAssetUrl(raw: string): boolean {
  const val = raw.trim();
  if (!val || val.length > 2048 || DANGEROUS_TEXT_RE.test(val)) return false;
  if (val.startsWith("/") && !val.startsWith("//")) {
    return !/\.svg(?:$|\?)/i.test(val) && !/[\s"'<>\\]/.test(val);
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("[") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    if (/\.svg(?:$|\?)/i.test(parsed.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSafeCustomHref(raw: string): boolean {
  const val = raw.trim();
  if (!val || val.length > 2048 || DANGEROUS_TEXT_RE.test(val)) return false;
  if (/^(?:tel:|mailto:)/i.test(val)) return true;
  return isSafeStudioAssetUrl(val);
}

const elementStyleSchema = z
  .object({
    color: hexColorSchema.optional(),
    backgroundColor: z.union([hexColorSchema, z.literal("transparent")]).optional(),
    borderColor: hexColorSchema.optional(),
    borderWidth: z.number().min(0).max(6).optional(),
    borderRadius: z.number().min(0).max(999).optional(),
    fontSize: z.number().min(8).max(42).optional(),
    fontWeight: z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700)]).optional(),
    fontFamily: z.enum(["heading", "body", "mono"]).optional(),
    textAlign: z.enum(["left", "center", "right"]).optional(),
    letterSpacing: z.number().min(-0.05).max(0.35).optional(),
    uppercase: z.boolean().optional(),
    shapeKind: z.enum(STUDIO_SHAPE_KINDS).optional(),
  })
  .strict();

export const cardDesignElementSchema = z
  .object({
    id: z.string().trim().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
    type: z.enum(STUDIO_ELEMENT_TYPES),
    label: safePlainString(180).optional(),
    binding: z.enum(STUDIO_BINDINGS).optional(),
    assetUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(isSafeStudioAssetUrl, "Unsafe or non-HTTPS asset URL rejected.")
      .optional(),
    href: z
      .string()
      .trim()
      .max(2048)
      .refine(isSafeCustomHref, "Unsafe custom link rejected.")
      .optional(),
    x: z.number().min(0).max(92),
    y: z.number().min(0).max(92),
    width: z.number().min(2).max(100),
    height: z.number().min(1).max(100),
    rotation: z.number().min(-180).max(180),
    opacity: z.number().min(0.05).max(1),
    zIndex: z.number().int().min(0).max(50),
    visible: z.boolean(),
    locked: z.boolean().optional(),
    style: elementStyleSchema,
  })
  .strict();

export const cardDesignDocumentSchema = z
  .object({
    schemaVersion: z.literal(CARD_DESIGN_SCHEMA_VERSION),
    designName: safePlainString(80, 2),
    category: studioCategorySchema,
    description: safePlainString(280, 4),
    baseTemplateId: z.enum(APPROVED_BASE_TEMPLATE_IDS),
    front: z
      .object({
        background: hexColorSchema,
        backgroundSecondary: hexColorSchema.optional(),
        layout: z.enum(STUDIO_FRONT_LAYOUTS),
        elements: z.array(cardDesignElementSchema).max(MAX_DESIGN_ELEMENTS_PER_SIDE),
      })
      .strict(),
    back: z
      .object({
        background: hexColorSchema,
        backgroundSecondary: hexColorSchema.optional(),
        layout: z.enum(STUDIO_BACK_LAYOUTS),
        elements: z.array(cardDesignElementSchema).max(MAX_DESIGN_ELEMENTS_PER_SIDE),
      })
      .strict(),
    theme: z
      .object({
        primary: hexColorSchema,
        accent: hexColorSchema,
        surface: hexColorSchema,
        text: hexColorSchema,
        mutedText: hexColorSchema,
        border: hexColorSchema,
      })
      .strict(),
    typography: z
      .object({
        heading: z.enum(STUDIO_FONT_KEYS),
        body: z.enum(STUDIO_FONT_KEYS),
      })
      .strict(),
    material: z
      .object({
        surface: z.enum(STUDIO_MATERIALS),
        finish: z.enum(STUDIO_FINISHES),
        edge: z.enum(STUDIO_EDGE_STYLES),
      })
      .strict(),
    physical: z
      .object({
        cornerRadius: z.number().min(0).max(28),
        thickness: z.number().min(0.4).max(1.4),
      })
      .strict(),
  })
  .strict()
  .refine(
    (doc) => JSON.stringify(doc).length <= MAX_DESIGN_JSON_BYTES,
    `Design payload exceeds ${MAX_DESIGN_JSON_BYTES} bytes.`,
  );

export const aiDesignPreferencesSchema = z
  .object({
    industry: safePlainString(80).optional(),
    style: safePlainString(80).optional(),
    primaryColor: hexColorSchema.optional(),
    material: z.enum(STUDIO_MATERIALS).optional(),
    finish: z.enum(STUDIO_FINISHES).optional(),
    frontLayout: z.enum(STUDIO_FRONT_LAYOUTS).optional(),
    backLayout: z.enum(STUDIO_BACK_LAYOUTS).optional(),
    logoUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(isSafeStudioAssetUrl, "Logo URL must be a safe HTTPS image.")
      .optional(),
    referenceImageUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(isSafeStudioAssetUrl, "Reference image URL must be a safe HTTPS image.")
      .optional(),
  })
  .strict();

export const generateAIDesignRequestSchema = z
  .object({
    prompt: safePlainString(MAX_AI_PROMPT_LENGTH, 8),
    preferences: aiDesignPreferencesSchema.optional(),
  })
  .strict();

export const createVariationRequestSchema = z
  .object({
    baseDesign: cardDesignDocumentSchema,
    instruction: safePlainString(500, 3).optional(),
  })
  .strict();

export const saveCustomTemplateSchema = z
  .object({
    name: safePlainString(100, 2),
    description: safePlainString(400).default(""),
    category: studioCategorySchema,
    ownerType: z.enum(["individual", "organization"]),
    organizationId: z.string().uuid().optional(),
    visibility: z.enum(["private", "organization"]),
    includeSampleContent: z.boolean().default(false),
    sourcePrompt: safePlainString(MAX_AI_PROMPT_LENGTH).optional(),
    designConfig: cardDesignDocumentSchema,
  })
  .strict()
  .refine(
    (v) =>
      (v.ownerType === "individual" && !v.organizationId && v.visibility === "private") ||
      (v.ownerType === "organization" && Boolean(v.organizationId) && v.visibility === "organization"),
    "Invalid template ownership or visibility combination.",
  );

export const updateCustomTemplateSchema = z
  .object({
    name: safePlainString(100, 2).optional(),
    description: safePlainString(400).optional(),
    category: studioCategorySchema.optional(),
    designConfig: cardDesignDocumentSchema.optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .strict();

export const applyCustomTemplateSchema = z
  .object({
    customTemplateId: idSchema,
    cardName: safePlainString(120, 2),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    ownershipType: z.enum(["individual", "organization"]).default("individual"),
    organizationId: z.string().uuid().optional(),
    fullName: safePlainString(120, 2),
    designation: safePlainString(120).default(""),
    companyName: safePlainString(160).default(""),
    phone: safePlainString(40).optional(),
    email: safePlainString(160).optional(),
    website: safePlainString(240).optional(),
    address: safePlainString(300).optional(),
  })
  .strict();
