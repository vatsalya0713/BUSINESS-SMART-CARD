import { z } from "zod";

import { TEMPLATE_FONTS, type TemplateFontKey } from "@/config/template-fonts";

import { hexColorSchema, idSchema, optionalApprovedImageUrlSchema } from "./common.schema";
import { cardDesignDocumentSchema } from "./custom-studio.schema";

const FONT_KEYS = Object.keys(TEMPLATE_FONTS) as [TemplateFontKey, ...TemplateFontKey[]];

export const templateFontKeySchema = z.enum(FONT_KEYS);
export const themeRadiusSchema = z.enum(["none", "sm", "md", "lg", "full"]);
export const themeButtonStyleSchema = z.enum(["solid", "outline", "soft", "pill"]);
export const themeSpacingSchema = z.enum(["compact", "comfortable", "spacious"]);
export const themeBackgroundStyleSchema = z.enum(["plain", "gradient", "pattern", "image"]);
export const themeShadowSchema = z.enum(["none", "soft", "elevated"]);
export const themeBorderStyleSchema = z.enum(["none", "hairline", "bold"]);
export const physicalCardFinishSchema = z.enum([
  "matte",
  "glossy",
  "metallic",
  "brushed-metal",
  "gold-foil",
]);
export const physicalCardMaterialPresetSchema = z.enum([
  "brand",
  "matte-black",
  "metallic-gold",
  "silver",
  "pearl-white",
]);

export const cardThemeOverridesSchema = z
  .object({
    primaryColor: hexColorSchema.optional(),
    accentColor: hexColorSchema.optional(),
    backgroundColor: hexColorSchema.optional(),
    surfaceColor: hexColorSchema.optional(),
    textColor: hexColorSchema.optional(),
    headingFont: templateFontKeySchema.optional(),
    bodyFont: templateFontKeySchema.optional(),
    radius: themeRadiusSchema.optional(),
    buttonStyle: themeButtonStyleSchema.optional(),
    spacing: themeSpacingSchema.optional(),
    backgroundStyle: themeBackgroundStyleSchema.optional(),
    backgroundImageUrl: optionalApprovedImageUrlSchema,
    shadow: themeShadowSchema.optional(),
    borderStyle: themeBorderStyleSchema.optional(),
    cardFinish: physicalCardFinishSchema.optional(),
    cardMaterialPreset: physicalCardMaterialPresetSchema.optional(),
    customTemplateId: idSchema.optional(),
    customDesign: cardDesignDocumentSchema.optional(),
  })
  .strict();

export type ValidatedCardThemeOverrides = z.infer<typeof cardThemeOverridesSchema>;
