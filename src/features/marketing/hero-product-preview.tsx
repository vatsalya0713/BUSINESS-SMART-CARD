"use client";

import { useEffect, useMemo, useState } from "react";

import { FloatingCardScene } from "@/features/card-3d/floating-card-scene";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { services } from "@/services";
import type { CardPublicView, TemplateDefinition } from "@/types";

const HERO_PRESETS = [
  { id: "card_doctor", fallbackTemplateId: "clinic-care", label: "Doctor · Clinic Care" },
  {
    id: "card_realestate",
    fallbackTemplateId: "estate-prime",
    label: "Real Estate · Estate Prime",
    fallbackName: "Vikram Malhotra — Prime Estates",
  },
  { id: "card_freelancer", fallbackTemplateId: "noir-luxe", label: "Luxury · Noir Luxe" },
] as const;

export function HeroProductPreview({
  sampleCards: initialSampleCards,
  templates: initialTemplates,
}: {
  sampleCards?: CardPublicView[];
  templates?: TemplateDefinition[];
}) {
  const [cards, setCards] = useState<CardPublicView[]>(initialSampleCards ?? []);
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [selectedId, setSelectedId] = useState<string>(HERO_PRESETS[0].id);

  useEffect(() => {
    let active = true;
    if (!initialSampleCards || initialSampleCards.length === 0) {
      services.cards.listSamplePreviewCards().then((c) => {
        if (active && c.length > 0) setCards(c);
      });
    }
    if (!initialTemplates || initialTemplates.length === 0) {
      services.templates.list().then((t) => {
        if (active && t.length > 0) setTemplates(t);
      });
    }
    return () => {
      active = false;
    };
  }, [initialSampleCards, initialTemplates]);

  const activePreset = HERO_PRESETS.find((p) => p.id === selectedId) ?? HERO_PRESETS[0];

  const { card, template } = useMemo(() => {
    const matchedLive = cards.find((c) => c.id === activePreset.id);
    const tpl =
      templates.find((t) => t.id === (matchedLive?.templateId ?? activePreset.fallbackTemplateId)) ??
      templates[0];

    if (matchedLive) {
      return { card: matchedLive, template: tpl };
    }

    if (tpl) {
      const sample = getMarketplaceSampleCard(tpl, cards);
      return {
        card:
          "fallbackName" in activePreset && activePreset.fallbackName
            ? {
                ...sample,
                name: activePreset.fallbackName,
                profile: {
                  ...sample.profile,
                  fullName: "Vikram Malhotra",
                },
                business: {
                  ...sample.business,
                  companyName: "Prime Estates",
                },
              }
            : sample,
        template: tpl,
      };
    }

    return {
      card: cards[0] ?? null,
      template: undefined,
    };
  }, [activePreset, cards, templates]);

  if (!card) {
    return null;
  }

  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      {/* Identity preset switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
        {HERO_PRESETS.map((p) => {
          const isSelected = selectedId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                isSelected
                  ? "border-navy bg-navy text-white shadow-xs dark:border-gold dark:bg-gold dark:text-navy"
                  : "border-border bg-card text-muted-foreground hover:border-gold/60 hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <FloatingCardScene card={card} template={template} />
    </div>
  );
}
