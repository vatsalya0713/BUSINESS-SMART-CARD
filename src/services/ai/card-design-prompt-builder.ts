import {
  APPROVED_BASE_TEMPLATE_IDS,
  APPROVED_STUDIO_CATEGORIES,
} from "@/lib/validations/custom-studio.schema";
import type { AIDesignPreferencesInput, CardDesignDocument } from "@/types/custom-studio";

const ALLOWED_FONT_LIST =
  "geist, inter, manrope, dmSans, spaceGrotesk, playfair, cormorant, fraunces, mono";
const ALLOWED_MATERIALS = "brand, matte-black, metallic-gold, silver, pearl-white";
const ALLOWED_FINISHES = "matte, glossy, metallic, brushed-metal, gold-foil";
const ALLOWED_EDGES = "metallic-gold, silver-bevel, bronze-gilt, matte-edge, pearl-edge";
const ALLOWED_ELEMENTS =
  "heading, subheading, text, company_logo, profile_image, monogram, shape, divider, qr_code, phone, whatsapp, email, website, address, social_icons, custom_link, nfc_icon, slug_badge";
const ALLOWED_BINDINGS =
  "fullName, designation, companyName, tagline, phone, whatsapp, email, website, address, slug, qr, logo, photo, socials";

export class CardDesignPromptBuilder {
  buildSystemPrompt(): string {
    return [
      "You are an expert luxury physical & digital business card art director.",
      "Output ONLY a single valid JSON object matching schemaVersion 1 — never output HTML, CSS strings, scripts, SVG markup, or markdown prose.",
      "",
      "CRITICAL CONTRACT RULES:",
      `- schemaVersion MUST be 1`,
      `- category MUST be one of: ${APPROVED_STUDIO_CATEGORIES.join(", ")}`,
      `- baseTemplateId MUST be one of: ${APPROVED_BASE_TEMPLATE_IDS.join(", ")}`,
      `- typography.heading & typography.body MUST be one of: ${ALLOWED_FONT_LIST}`,
      `- material.surface MUST be one of: ${ALLOWED_MATERIALS}`,
      `- material.finish MUST be one of: ${ALLOWED_FINISHES}`,
      `- material.edge MUST be one of: ${ALLOWED_EDGES}`,
      `- front.layout MUST be one of: executive-minimal, editorial-split, centered-monogram, signature-stripe, modern-diagonal`,
      `- back.layout MUST be one of: contact-qr, minimal-qr, split-luxury, centered-seal`,
      `- Every color (front.background, back.background, theme.*, element styles) MUST be #RGB or #RRGGBB hex only (or "transparent" for shape backgroundColor).`,
      `- physical.cornerRadius: 0..28, physical.thickness: 0.4..1.4`,
      `- Element coordinates are 0..92 percentages on a 3.5:2 landscape card; keep <= 14 elements per side; prevent overlapping text.`,
      `- Allowed element types: ${ALLOWED_ELEMENTS}`,
      `- Allowed bindings (so saved templates reuse dynamic card fields safely without private data): ${ALLOWED_BINDINGS}`,
      `- Always put essential identity on front (brand/logo, fullName binding, designation binding, slug_badge) and QR + contact matrix on back (qr_code binding=qr, phone, whatsapp, email, website, social_icons).`,
      `- Do NOT hardcode real private phone numbers, emails, or external unapproved URLs; use clean placeholder labels alongside bindings.`,
      `- Ensure strong readability/contrast between text colors and card background colors.`,
    ].join("\n");
  }

  buildGenerationPrompt(prompt: string, preferences?: AIDesignPreferencesInput): string {
    const prefs: string[] = [];
    if (preferences?.industry) prefs.push(`Industry: ${preferences.industry}`);
    if (preferences?.style) prefs.push(`Style direction: ${preferences.style}`);
    if (preferences?.primaryColor) prefs.push(`Preferred primary/foil hex: ${preferences.primaryColor}`);
    if (preferences?.material) prefs.push(`Material preset: ${preferences.material}`);
    if (preferences?.finish) prefs.push(`Physical finish: ${preferences.finish}`);
    if (preferences?.frontLayout) prefs.push(`Preferred front layout: ${preferences.frontLayout}`);
    if (preferences?.backLayout) prefs.push(`Preferred back layout: ${preferences.backLayout}`);
    if (preferences?.logoUrl) {
      prefs.push(`Include uploaded company_logo element with assetUrl: ${preferences.logoUrl}`);
    }

    return [
      `Design Prompt:\n"${prompt.trim()}"`,
      prefs.length > 0 ? `\nUser Design Preferences:\n- ${prefs.join("\n- ")}` : "",
      "\nReturn the complete JSON object with top-level keys: schemaVersion, designName, category, description, baseTemplateId, front, back, theme, typography, material, physical.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  buildVariationPrompt(baseDesign: CardDesignDocument, instruction?: string): string {
    const minimalSummary = JSON.stringify({
      designName: baseDesign.designName,
      category: baseDesign.category,
      frontLayout: baseDesign.front.layout,
      backLayout: baseDesign.back.layout,
      theme: baseDesign.theme,
      material: baseDesign.material,
      typography: baseDesign.typography,
    });

    return [
      "Create a fresh, distinct artistic variation of the following business card design while keeping its core brand feel and full readability:",
      minimalSummary,
      instruction?.trim()
        ? `\nSpecific variation instruction: "${instruction.trim()}"`
        : "\nVary the layout arrangement, secondary gold/accent hierarchy, divider geometry, or typography pairing meaningfully without degrading contrast.",
      "\nReturn the full valid schemaVersion 1 JSON design object.",
    ].join("\n");
  }
}
