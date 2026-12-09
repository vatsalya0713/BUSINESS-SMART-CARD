import type { BusinessCard, TemplateDefinition, TemplateDesignTokens } from "@/types";

/** Merge a template's design tokens with the card's user overrides. */
export function resolveTokens(template: TemplateDefinition, overrides: BusinessCard["theme"] = {}): TemplateDesignTokens {
  const t = template.tokens;
  return {
    ...t,
    primaryColor: overrides.primaryColor ?? t.primaryColor,
    accentColor: overrides.accentColor ?? t.accentColor,
    backgroundColor: overrides.backgroundColor ?? t.backgroundColor,
    surfaceColor: overrides.surfaceColor ?? t.surfaceColor,
    textColor: overrides.textColor ?? t.textColor,
    headingFont: overrides.headingFont ?? t.headingFont,
    bodyFont: overrides.bodyFont ?? t.bodyFont,
    radius: overrides.radius ?? t.radius,
    buttonStyle: overrides.buttonStyle ?? t.buttonStyle,
    spacing: overrides.spacing ?? t.spacing,
    backgroundStyle: overrides.backgroundStyle ?? t.backgroundStyle,
    shadow: overrides.shadow ?? t.shadow,
    borderStyle: overrides.borderStyle ?? t.borderStyle,
  };
}

/** Only allow plain hex colours from user input (prevents CSS injection). */
export function isSafeHexColor(value: string): boolean {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
}
