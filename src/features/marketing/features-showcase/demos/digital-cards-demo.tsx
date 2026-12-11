"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCheck as Check, LuDownload as Download, LuGlobe as Globe, LuMail as Mail, LuPhone as Phone, LuRotateCw as RotateCw } from "react-icons/lu";

import { PhysicalCardBackFace } from "@/features/card-3d/card-back-face";
import { PhysicalCardFrontFace } from "@/features/card-3d/card-front-face";
import { CardMaterialRenderer } from "@/features/card-3d/card-material-renderer";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { resolveTokens } from "@/features/templates/tokens";
import type { CardPublicView, TemplateDefinition } from "@/types";

export function DigitalCardsDemo({
  templates,
  sampleCards,
}: {
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [flipped, setFlipped] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const tpl = templates.find((t) => t.id === "meridian") ?? templates[0];
  if (!tpl) return null;

  const card = getMarketplaceSampleCard(tpl, sampleCards);
  const tokens = resolveTokens(tpl, card.theme);
  const appearance = resolvePhysicalCardAppearance(tpl.id, tokens, card.theme);

  function triggerSave() {
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  }

  return (
    <div
      data-testid="demo-digital-cards"
      className="relative flex flex-col justify-between gap-3 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EFE7D8] p-3.5 sm:flex-row sm:items-center dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Left: Interactive flippable 3D physical card */}
      <div className="flex flex-1 flex-col items-center">
        <div
          onClick={() => setFlipped((p) => !p)}
          role="button"
          tabIndex={0}
          aria-label="Flip Digital Business Card preview"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFlipped((p) => !p);
            }
          }}
          style={{ perspective: "900px" }}
          className="relative aspect-[1.75/1] w-full max-w-[218px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A43]"
        >
          <motion.div
            data-preserve-3d-volume="true"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 24 }}
            style={{ transformStyle: "preserve-3d" }}
            className="relative h-full w-full"
          >
            <div
              className="absolute inset-0 overflow-hidden rounded-[14px]"
              style={{
                transform: "translateZ(2px)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                boxShadow: "0 14px 26px -12px rgba(16, 31, 60, 0.28)",
              }}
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
                roundedClass="rounded-[14px]"
                insetRoundedClass="rounded-[10px]"
                insetPaddingClass="inset-[5px]"
              />
            </div>

            <div
              className="absolute inset-0 overflow-hidden rounded-[14px]"
              style={{
                transform: "rotateY(180deg) translateZ(2px)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                boxShadow: "0 14px 26px -12px rgba(16, 31, 60, 0.28)",
              }}
            >
              <PhysicalCardBackFace
                card={card}
                tokens={tokens}
                appearance={appearance}
                interactive={false}
                qrDataUrl={null}
                compactPreview
              />
            </div>
          </motion.div>
        </div>

        <button
          type="button"
          onClick={() => setFlipped((p) => !p)}
          className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#E9DDCC] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#101F3C] transition hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
        >
          <RotateCw className="size-2.5 text-[#C69A43]" />
          {flipped ? "Show Front" : "Flip Card"}
        </button>
      </div>

      {/* Right: Compact Mobile Profile Shell */}
      <div className="mx-auto w-full max-w-[178px] rounded-[18px] border border-[#101F3C]/15 bg-white p-2.5 shadow-sm dark:border-border dark:bg-card">
        <div className="flex items-center justify-between border-b border-[#E9DDCC]/80 pb-1.5 text-[9px] text-[#81786D]">
          <span className="inline-flex items-center gap-1 font-mono text-[#101F3C] dark:text-foreground">
            <Globe className="size-2.5 text-[#C69A43]" />
            /v/rohan-kapoor
          </span>
          <span className="rounded bg-emerald-500/10 px-1 py-0.2 font-semibold text-emerald-700 dark:text-emerald-400">
            Live
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#101F3C] text-[10px] font-bold text-[#E4C57A]">
            RK
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-[#101F3C] dark:text-foreground">
              {card.profile.fullName}
            </p>
            <p className="truncate text-[9px] text-[#81786D]">{card.business.companyName}</p>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1">
          <span className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E9DDCC] bg-[#F7F4ED] py-1 text-[9px] font-medium text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
            <Phone className="size-2.5 text-[#C69A43]" /> Call
          </span>
          <span className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E9DDCC] bg-[#F7F4ED] py-1 text-[9px] font-medium text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
            <Mail className="size-2.5 text-[#C69A43]" /> Email
          </span>
        </div>

        <button
          type="button"
          onClick={triggerSave}
          className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#101F3C] px-2 py-1.5 text-[10px] font-semibold text-white transition hover:bg-[#19305C] dark:bg-[#C69A43] dark:text-[#101F3C]"
        >
          {savedToast ? <Check className="size-3" /> : <Download className="size-3 text-[#C69A43] dark:text-[#101F3C]" />}
          {savedToast ? "Saved .vcf Preview" : "Save Contact"}
        </button>
      </div>
    </div>
  );
}
