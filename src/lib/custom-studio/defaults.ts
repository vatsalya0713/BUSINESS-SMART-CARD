import type { CardThemeOverrides, StudioCategory } from "@/types";
import {
  CARD_DESIGN_SCHEMA_VERSION,
  type CardDesignDocument,
  type CardDesignElement,
  type StudioBackLayoutPreset,
  type StudioEdgeStyle,
  type StudioFrontLayoutPreset,
} from "@/types/custom-studio";

const DEFAULT_FONT_PAIR = {
  heading: "cormorant" as const,
  body: "manrope" as const,
};

export function createBlankDesignDocument(options: {
  designName?: string;
  category?: StudioCategory;
  frontLayout?: StudioFrontLayoutPreset;
  backLayout?: StudioBackLayoutPreset;
  surfaceMode?: "ivory" | "obsidian" | "navy" | "porcelain";
  logoUrl?: string;
} = {}): CardDesignDocument {
  const mode = options.surfaceMode ?? "ivory";
  const palette =
    mode === "obsidian"
      ? {
          bg: "#101114",
          bg2: "#191A1E",
          primary: "#C6A15A",
          accent: "#F1D58D",
          text: "#F7F4EC",
          muted: "#B9B4AA",
          border: "#9F793D",
          material: "matte-black" as const,
          finish: "gold-foil" as const,
          edge: "metallic-gold" as StudioEdgeStyle,
          baseTemplateId: "noir-luxe",
        }
      : mode === "navy"
        ? {
            bg: "#0F1C36",
            bg2: "#182B4E",
            primary: "#C69A43",
            accent: "#E5CB91",
            text: "#F8FAFC",
            muted: "#CBD5E1",
            border: "#3B5998",
            material: "brand" as const,
            finish: "metallic" as const,
            edge: "silver-bevel" as StudioEdgeStyle,
            baseTemplateId: "meridian",
          }
        : mode === "porcelain"
          ? {
              bg: "#FAF8F4",
              bg2: "#FFFFFF",
              primary: "#101F3C",
              accent: "#C69A43",
              text: "#101F3C",
              muted: "#64748B",
              border: "#D8CEBE",
              material: "pearl-white" as const,
              finish: "matte" as const,
              edge: "pearl-edge" as StudioEdgeStyle,
              baseTemplateId: "canvas",
            }
          : {
              bg: "#F2E7D4",
              bg2: "#FAF7F0",
              primary: "#B18A4A",
              accent: "#E5CB91",
              text: "#382719",
              muted: "#827464",
              border: "#C6A46A",
              material: "brand" as const,
              finish: "gold-foil" as const,
              edge: "bronze-gilt" as StudioEdgeStyle,
              baseTemplateId: "atelier",
            };

  const frontElements: CardDesignElement[] = [
    {
      id: "el_front_frame",
      type: "shape",
      x: 3,
      y: 4,
      width: 94,
      height: 92,
      rotation: 0,
      opacity: 0.55,
      zIndex: 1,
      visible: true,
      style: {
        backgroundColor: "transparent",
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 10,
        shapeKind: "rectangle",
      },
    },
    {
      id: "el_front_logo",
      type: "company_logo",
      binding: "logo",
      assetUrl: options.logoUrl,
      x: 7,
      y: 10,
      width: 11,
      height: 17,
      rotation: 0,
      opacity: 1,
      zIndex: 5,
      visible: true,
      style: {
        color: palette.primary,
        borderColor: palette.border,
        borderRadius: 8,
      },
    },
    {
      id: "el_front_company",
      type: "subheading",
      label: "YOUR STUDIO",
      binding: "companyName",
      x: 20,
      y: 11,
      width: 58,
      height: 10,
      rotation: 0,
      opacity: 0.95,
      zIndex: 6,
      visible: true,
      style: {
        color: palette.primary,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "heading",
        letterSpacing: 0.18,
        uppercase: true,
      },
    },
    {
      id: "el_front_nfc",
      type: "nfc_icon",
      x: 86,
      y: 10,
      width: 8,
      height: 12,
      rotation: 0,
      opacity: 0.85,
      zIndex: 6,
      visible: true,
      style: { color: palette.primary },
    },
    {
      id: "el_front_monogram",
      type: "monogram",
      binding: "photo",
      x: 7,
      y: 38,
      width: 16,
      height: 27,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: {
        color: palette.primary,
        backgroundColor: palette.bg2,
        borderColor: palette.border,
        borderWidth: 1.5,
        borderRadius: 999,
        fontFamily: "heading",
      },
    },
    {
      id: "el_front_name",
      type: "heading",
      label: "Your Full Name",
      binding: "fullName",
      x: 27,
      y: 37,
      width: 65,
      height: 14,
      rotation: 0,
      opacity: 1,
      zIndex: 8,
      visible: true,
      style: {
        color: palette.text,
        fontSize: 22,
        fontWeight: 600,
        fontFamily: "heading",
      },
    },
    {
      id: "el_front_role",
      type: "text",
      label: "Title or Designation",
      binding: "designation",
      x: 27,
      y: 52,
      width: 65,
      height: 10,
      rotation: 0,
      opacity: 0.92,
      zIndex: 8,
      visible: true,
      style: {
        color: palette.muted,
        fontSize: 12,
        fontWeight: 500,
        fontFamily: "body",
      },
    },
    {
      id: "el_front_tagline",
      type: "text",
      label: "Refined signature value proposition",
      binding: "tagline",
      x: 27,
      y: 63,
      width: 65,
      height: 12,
      rotation: 0,
      opacity: 0.82,
      zIndex: 7,
      visible: true,
      style: {
        color: palette.muted,
        fontSize: 10,
        fontWeight: 400,
        fontFamily: "body",
      },
    },
    {
      id: "el_front_divider",
      type: "divider",
      x: 7,
      y: 80,
      width: 86,
      height: 1,
      rotation: 0,
      opacity: 0.45,
      zIndex: 4,
      visible: true,
      style: { backgroundColor: palette.border },
    },
    {
      id: "el_front_slug",
      type: "slug_badge",
      label: "/your-card-slug",
      binding: "slug",
      x: 7,
      y: 84,
      width: 48,
      height: 8,
      rotation: 0,
      opacity: 0.88,
      zIndex: 7,
      visible: true,
      style: {
        color: palette.muted,
        fontSize: 9,
        fontFamily: "mono",
        letterSpacing: 0.14,
        uppercase: true,
      },
    },
    {
      id: "el_front_city",
      type: "address",
      label: "City, Country",
      binding: "address",
      x: 56,
      y: 84,
      width: 37,
      height: 8,
      rotation: 0,
      opacity: 0.9,
      zIndex: 7,
      visible: true,
      style: {
        color: palette.primary,
        fontSize: 9,
        fontWeight: 600,
        textAlign: "right",
        letterSpacing: 0.14,
        uppercase: true,
      },
    },
  ];

  const backElements: CardDesignElement[] = [
    {
      id: "el_back_frame",
      type: "shape",
      x: 3,
      y: 4,
      width: 94,
      height: 92,
      rotation: 0,
      opacity: 0.5,
      zIndex: 1,
      visible: true,
      style: {
        backgroundColor: "transparent",
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 10,
        shapeKind: "rectangle",
      },
    },
    {
      id: "el_back_header",
      type: "subheading",
      label: "YOUR STUDIO",
      binding: "companyName",
      x: 7,
      y: 10,
      width: 72,
      height: 10,
      rotation: 0,
      opacity: 0.95,
      zIndex: 5,
      visible: true,
      style: {
        color: palette.primary,
        fontSize: 10,
        fontWeight: 600,
        fontFamily: "heading",
        letterSpacing: 0.18,
        uppercase: true,
      },
    },
    {
      id: "el_back_divider",
      type: "divider",
      x: 7,
      y: 22,
      width: 86,
      height: 1,
      rotation: 0,
      opacity: 0.45,
      zIndex: 4,
      visible: true,
      style: { backgroundColor: palette.border },
    },
    {
      id: "el_back_qr",
      type: "qr_code",
      binding: "qr",
      x: 8,
      y: 30,
      width: 24,
      height: 41,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: {
        backgroundColor: "#FFFFFF",
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 10,
      },
    },
    {
      id: "el_back_phone",
      type: "phone",
      label: "+91 98000 00000",
      binding: "phone",
      x: 38,
      y: 30,
      width: 54,
      height: 9,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: { color: palette.text, fontSize: 11, fontFamily: "body" },
    },
    {
      id: "el_back_whatsapp",
      type: "whatsapp",
      label: "WhatsApp Available",
      binding: "whatsapp",
      x: 38,
      y: 41,
      width: 54,
      height: 9,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: { color: palette.text, fontSize: 11, fontFamily: "body" },
    },
    {
      id: "el_back_email",
      type: "email",
      label: "hello@yourcompany.com",
      binding: "email",
      x: 38,
      y: 52,
      width: 54,
      height: 9,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: { color: palette.text, fontSize: 11, fontFamily: "body" },
    },
    {
      id: "el_back_website",
      type: "website",
      label: "yourcompany.com",
      binding: "website",
      x: 38,
      y: 63,
      width: 54,
      height: 9,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: { color: palette.text, fontSize: 11, fontFamily: "body" },
    },
    {
      id: "el_back_socials",
      type: "social_icons",
      binding: "socials",
      x: 38,
      y: 76,
      width: 50,
      height: 12,
      rotation: 0,
      opacity: 1,
      zIndex: 6,
      visible: true,
      style: { color: palette.primary, borderColor: palette.border },
    },
  ];

  return {
    schemaVersion: CARD_DESIGN_SCHEMA_VERSION,
    designName: options.designName?.trim() || "Custom Studio Card",
    category: options.category ?? "luxury",
    description: "Custom declarative front and reverse visiting card architecture.",
    baseTemplateId: palette.baseTemplateId,
    front: {
      background: palette.bg,
      backgroundSecondary: palette.bg2,
      layout: options.frontLayout ?? "executive-minimal",
      elements: frontElements,
    },
    back: {
      background: palette.bg,
      backgroundSecondary: palette.bg2,
      layout: options.backLayout ?? "contact-qr",
      elements: backElements,
    },
    theme: {
      primary: palette.primary,
      accent: palette.accent,
      surface: palette.bg2,
      text: palette.text,
      mutedText: palette.muted,
      border: palette.border,
    },
    typography: DEFAULT_FONT_PAIR,
    material: {
      surface: palette.material,
      finish: palette.finish,
      edge: palette.edge,
    },
    physical: {
      cornerRadius: 16,
      thickness: 0.9,
    },
  };
}

/**
 * Strips explicit personal labels/assets from template elements that rely on dynamic
 * card bindings unless user explicitly opted to bundle sample placeholders.
 */
export function sanitizeDesignForReusableTemplate(
  doc: CardDesignDocument,
  includeSampleContent: boolean,
): CardDesignDocument {
  if (includeSampleContent) return doc;

  const sanitizeElements = (els: CardDesignElement[]): CardDesignElement[] =>
    els.map((el) => {
      if (el.binding === "phone") return { ...el, label: "Phone" };
      if (el.binding === "whatsapp") return { ...el, label: "WhatsApp" };
      if (el.binding === "email") return { ...el, label: "Email" };
      if (el.binding === "website") return { ...el, label: "Website" };
      if (el.binding === "address") return { ...el, label: "Business Address" };
      if (el.binding === "fullName") return { ...el, label: "Full Name" };
      if (el.binding === "designation") return { ...el, label: "Designation" };
      if (el.binding === "companyName") return { ...el, label: "Company Name" };
      if (el.binding === "tagline") return { ...el, label: "Brand Tagline" };
      if (el.binding === "slug") return { ...el, label: "/card-slug" };
      return el;
    });

  return {
    ...doc,
    front: { ...doc.front, elements: sanitizeElements(doc.front.elements) },
    back: { ...doc.back, elements: sanitizeElements(doc.back.elements) },
  };
}

export function designDocumentToThemeOverrides(
  doc: CardDesignDocument,
  customTemplateId?: string,
): CardThemeOverrides {
  return {
    primaryColor: doc.theme.primary,
    accentColor: doc.theme.accent,
    backgroundColor: doc.front.background,
    surfaceColor: doc.theme.surface,
    textColor: doc.theme.text,
    headingFont: doc.typography.heading,
    bodyFont: doc.typography.body,
    cardFinish: doc.material.finish,
    cardMaterialPreset: doc.material.surface,
    ...(customTemplateId ? { customTemplateId } : {}),
    customDesign: doc,
  };
}
