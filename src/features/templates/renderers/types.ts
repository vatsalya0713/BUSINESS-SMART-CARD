import type { BusinessCard, TemplateDesignTokens } from "@/types";

export interface TemplateRendererProps {
  card: BusinessCard;
  tokens: TemplateDesignTokens;
  interactive?: boolean;
  compact?: boolean;
}
