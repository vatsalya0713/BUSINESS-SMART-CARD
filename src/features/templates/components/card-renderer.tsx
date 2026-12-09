"use client";

import type { BusinessCard } from "@/types";
import { TEMPLATE_REGISTRY, getTemplateById } from "../registry";
import { resolveTokens } from "../tokens";
import { TEMPLATE_RENDERERS } from "../renderers";

/**
 * Renders any `BusinessCard` using its registered, trusted template component.
 * Falls back cleanly to `aurora` if a custom/unknown templateId is passed.
 */
export function BusinessCardRenderer({
  card,
  interactive = true,
  compact = false,
}: {
  card: BusinessCard;
  interactive?: boolean;
  compact?: boolean;
}) {
  const template = getTemplateById(card.templateId) ?? TEMPLATE_REGISTRY[0];
  const tokens = resolveTokens(template, card.theme);
  const Renderer = TEMPLATE_RENDERERS[template.id] ?? TEMPLATE_RENDERERS.aurora;

  return <Renderer card={card} tokens={tokens} interactive={interactive} compact={compact} />;
}
