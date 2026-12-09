"use client";

import { useEffect, useState } from "react";

import { services } from "@/services";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { resolveTemplateRendererKey, TEMPLATE_RENDERERS } from "../renderers";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "../tokens";

function fallbackTemplateFor(card: BusinessCard | CardPublicView): TemplateDefinition {
  return {
    id: card.templateId || "aurora",
    slug: card.templateId || "aurora",
    name: "Aurora",
    category: "minimal",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "aurora",
    tier: "free",
    layout: "cover-centered",
    recommendedFor: ["consultant", "other"],
    supportedSections: [
      "about",
      "contact",
      "social",
      "services",
      "products",
      "gallery",
      "portfolio",
      "testimonials",
      "location",
      "hours",
      "enquiry",
    ],
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
      description: "Default fallback template layout",
      tags: ["Fallback"],
    },
    popularity: 80,
    createdAt: "2026-01-01",
    status: "published",
  };
}

/**
 * Renders any `BusinessCard` or `CardPublicView` using its trusted, registered template component.
 * Resolves template metadata via `services.templates` when not supplied by parent props.
 */
export function BusinessCardRenderer({
  card,
  template: providedTemplate,
  interactive = true,
  compact = false,
}: {
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
  interactive?: boolean;
  compact?: boolean;
}) {
  const [fetchedTemplate, setFetchedTemplate] = useState<TemplateDefinition | null>(null);

  useEffect(() => {
    if (providedTemplate && providedTemplate.id === card.templateId) return;
    let active = true;
    services.templates
      .getById(card.templateId, card.templateVersion)
      .then((tpl) => {
        if (active && tpl) setFetchedTemplate(tpl);
      })
      .catch(() => {
        /* fallback template handles missing/unknown entries cleanly */
      });
    return () => {
      active = false;
    };
  }, [card.templateId, card.templateVersion, providedTemplate]);

  const matched =
    (providedTemplate && providedTemplate.id === card.templateId ? providedTemplate : null) ??
    (fetchedTemplate && fetchedTemplate.id === card.templateId ? fetchedTemplate : null) ??
    fallbackTemplateFor(card);

  const tokens = resolveTokens(matched, card.theme);
  const rendererKey = resolveTemplateRendererKey(
    matched.id,
    matched.baseRendererKey ?? matched.id,
    card.templateVersion ?? matched.version,
  );
  const Renderer = TEMPLATE_RENDERERS[rendererKey] ?? TEMPLATE_RENDERERS.aurora;

  return <Renderer card={card} tokens={tokens} interactive={interactive} compact={compact} />;
}
