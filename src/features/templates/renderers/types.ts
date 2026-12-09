import type { BusinessCard, CardPublicView, TemplateDesignTokens } from "@/types";

export interface TemplateRendererProps {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  interactive?: boolean;
  compact?: boolean;
}
