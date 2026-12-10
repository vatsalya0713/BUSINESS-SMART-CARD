"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { PhysicalCardFrontFace } from "@/features/card-3d/card-front-face";
import { CardMaterialRenderer } from "@/features/card-3d/card-material-renderer";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { resolveTokens } from "@/features/templates/tokens";
import type { CardPublicView, TemplateDefinition } from "@/types";

const SHOWCASE_IDS = ["noir-luxe", "clinic-care", "estate-prime", "aurora"] as const;

export function TemplateMarketplaceDemo({
  templates,
  sampleCards,
}: {
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedIdx, setSelectedIdx] = useState(0);

  const selectedTemplates = SHOWCASE_IDS.map(
    (id) => templates.find((t) => t.id === id),
  ).filter((t): t is TemplateDefinition => Boolean(t));

  if (selectedTemplates.length === 0) return null;

  const activeTemplate = selectedTemplates[selectedIdx] ?? selectedTemplates[0];
  const activeTokens = resolveTokens(activeTemplate);
  const activeAppearance = resolvePhysicalCardAppearance(activeTemplate.id, activeTokens);

  return (
    <div
      data-testid="demo-template-marketplace"
      className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#FFFDF9] via-[#F7F4ED] to-[#EDE2D0] p-3.5 dark:border-border dark:from-secondary/50 dark:to-background"
    >
      {/* Fanned 3D card stack */}
      <div
        className="relative mx-auto flex h-[154px] w-full max-w-[330px] items-center justify-center"
        style={{ perspective: "1000px" }}
      >
        {selectedTemplates.map((tpl, idx) => {
          const card = getMarketplaceSampleCard(tpl, sampleCards);
          const tokens = resolveTokens(tpl, card.theme);
          const appearance = resolvePhysicalCardAppearance(tpl.id, tokens, card.theme);
          const offset = (idx - selectedIdx + selectedTemplates.length) % selectedTemplates.length;
          const isFront = offset === 0;

          return (
            <motion.button
              key={tpl.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-label={`Select ${tpl.name} template preview`}
              initial={false}
              animate={{
                x: -offset * 22 + 32,
                y: -offset * 4 + 4,
                rotateY: isFront ? -8 : -16,
                scale: 1 - offset * 0.065,
                zIndex: 20 - offset,
              }}
              whileHover={prefersReducedMotion ? undefined : { y: -offset * 4 - 4 }}
              transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 24 }}
              className="absolute aspect-[1.75/1] w-[205px] overflow-hidden rounded-[13px] text-left shadow-[0_14px_26px_-12px_rgba(16,31,60,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A43]"
            >
              <PhysicalCardFrontFace
                card={card}
                tokens={tokens}
                appearance={appearance}
                compactPreview
                surfaceMode="exhibition"
              />
              <CardMaterialRenderer
                appearance={appearance}
                reducedMotion={prefersReducedMotion}
                roundedClass="rounded-[13px]"
                insetRoundedClass="rounded-[9px]"
                insetPaddingClass="inset-[5px]"
              />
            </motion.button>
          );
        })}
      </div>

      {/* Template selector strip */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E9DDCC]/90 pt-2.5 dark:border-border">
        <div className="flex flex-wrap gap-1">
          {selectedTemplates.map((tpl, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                  active
                    ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "border-[#E9DDCC] bg-white text-[#252525] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-medium text-[#81786D] dark:text-muted-foreground">
          {activeAppearance.finishLabel}
        </span>
      </div>
    </div>
  );
}
