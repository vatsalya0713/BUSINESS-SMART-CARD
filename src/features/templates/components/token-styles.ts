import type { CSSProperties } from "react";
import { TEMPLATE_FONTS } from "@/lib/fonts";
import type { TemplateDesignTokens } from "@/types";

export const RADIUS_MAP: Record<TemplateDesignTokens["radius"], string> = {
  none: "0px",
  sm: "0.375rem",
  md: "0.625rem",
  lg: "0.875rem",
  full: "1.35rem",
};

export const BUTTON_RADIUS_MAP: Record<TemplateDesignTokens["radius"], string> = {
  none: "0px",
  sm: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
  full: "9999px",
};

export const SHADOW_MAP: Record<TemplateDesignTokens["shadow"], string> = {
  none: "none",
  soft: "0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.05)",
  elevated: "0 12px 32px -10px rgb(15 23 42 / 0.14), 0 4px 10px -4px rgb(15 23 42 / 0.06)",
};

export const SPACING_GAP: Record<TemplateDesignTokens["spacing"], string> = {
  compact: "0.75rem",
  comfortable: "1.125rem",
  spacious: "1.625rem",
};

export const SPACING_PAD: Record<TemplateDesignTokens["spacing"], string> = {
  compact: "0.875rem",
  comfortable: "1.25rem",
  spacious: "1.5rem",
};

export function rootStyleFromTokens(tokens: TemplateDesignTokens): CSSProperties {
  const bg =
    tokens.backgroundStyle === "gradient"
      ? `linear-gradient(160deg, ${tokens.backgroundColor} 0%, color-mix(in oklab, ${tokens.primaryColor} 18%, ${tokens.backgroundColor}) 55%, ${tokens.backgroundColor} 100%)`
      : tokens.backgroundColor;

  return {
    background: bg,
    color: tokens.textColor,
    fontFamily: TEMPLATE_FONTS[tokens.bodyFont]?.family ?? TEMPLATE_FONTS.geist.family,
    ...(tokens.backgroundStyle === "pattern"
      ? {
          backgroundImage: `radial-gradient(color-mix(in oklab, ${tokens.textColor} 10%, transparent) 1px, transparent 1px)`,
          backgroundSize: "18px 18px",
        }
      : {}),
  };
}

export function headingStyleFromTokens(tokens: TemplateDesignTokens): CSSProperties {
  return {
    fontFamily: TEMPLATE_FONTS[tokens.headingFont]?.family ?? TEMPLATE_FONTS.geist.family,
  };
}

export function cardSurfaceStyle(tokens: TemplateDesignTokens): CSSProperties {
  return {
    backgroundColor: tokens.surfaceColor,
    borderRadius: RADIUS_MAP[tokens.radius],
    borderColor: tokens.borderColor,
    borderWidth: tokens.borderStyle === "none" ? "0px" : tokens.borderStyle === "bold" ? "2px" : "1px",
    borderStyle: "solid",
    boxShadow: tokens.borderStyle === "bold" ? `4px 4px 0 0 ${tokens.borderColor}` : SHADOW_MAP[tokens.shadow],
    padding: SPACING_PAD[tokens.spacing],
  };
}

export function actionButtonStyle(tokens: TemplateDesignTokens, primary = false): CSSProperties {
  const radius = tokens.buttonStyle === "pill" ? "9999px" : BUTTON_RADIUS_MAP[tokens.radius];
  if (primary) {
    if (tokens.buttonStyle === "outline") {
      return {
        borderRadius: radius,
        border: `1.5px solid ${tokens.primaryColor}`,
        color: tokens.primaryColor,
        backgroundColor: "transparent",
      };
    }
    if (tokens.buttonStyle === "soft") {
      return {
        borderRadius: radius,
        backgroundColor: `color-mix(in oklab, ${tokens.primaryColor} 14%, transparent)`,
        color: tokens.primaryColor,
        border: `1px solid color-mix(in oklab, ${tokens.primaryColor} 25%, transparent)`,
      };
    }
    return {
      borderRadius: radius,
      backgroundColor: tokens.primaryColor,
      color: "#FFFFFF",
      border: `1px solid ${tokens.primaryColor}`,
    };
  }
  return {
    borderRadius: radius,
    backgroundColor: tokens.surfaceColor,
    color: tokens.textColor,
    border: `${tokens.borderStyle === "bold" ? "2px" : "1px"} solid ${tokens.borderColor}`,
  };
}
