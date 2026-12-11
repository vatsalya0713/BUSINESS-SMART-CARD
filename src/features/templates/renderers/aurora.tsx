"use client";

import Image from "next/image";
import { TemplateBrandEmblem } from "@/features/card-3d/card-brand-emblem";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Aurora Black Gold — Matte black & champagne gold architectural identity composition. */
export function AuroraTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  const goldAccent = tokens.primaryColor || "#C6A15A";
  const highlightGold = tokens.accentColor || "#F1D58D";
  const borderGold = tokens.borderColor || "#9F793D";

  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div
        className="relative h-36 w-full overflow-hidden border-b"
        style={{
          borderColor: `${borderGold}66`,
          background:
            "radial-gradient(ellipse 80% 75% at 18% 12%, rgba(241,213,141,0.12), transparent 55%), linear-gradient(145deg, #191A1E 0%, #101114 55%, #08090C 100%)",
        }}
      >
        {card.business.coverImageUrl ? (
          <>
            <Image
              src={card.business.coverImageUrl}
              alt={card.business.companyName || card.profile.fullName}
              fill
              sizes="640px"
              className="object-cover opacity-55"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(8,9,12,0.35) 0%, rgba(16,17,20,0.88) 100%)",
              }}
            />
          </>
        ) : (
          <svg
            aria-hidden
            viewBox="0 0 640 160"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d="M0 142 C180 96 360 154 640 72"
              fill="none"
              stroke={goldAccent}
              strokeOpacity="0.34"
              strokeWidth="1.35"
            />
            <path
              d="M0 156 C205 112 395 162 640 94"
              fill="none"
              stroke={highlightGold}
              strokeOpacity="0.22"
              strokeWidth="0.95"
            />
          </svg>
        )}

        <div className="relative z-10 mx-auto flex max-w-xl items-center justify-between px-4 pt-4">
          <div className="flex items-center gap-2">
            <TemplateBrandEmblem variant="aurora-prism" color={goldAccent} size={22} />
            {card.business.companyName && (
              <span
                className="text-[11px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: goldAccent }}
              >
                {card.business.companyName}
              </span>
            )}
          </div>
          <span
            className="rounded-full border px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.18em] uppercase"
            style={{ borderColor: `${borderGold}88`, color: highlightGold }}
          >
            Aurora Black Gold
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4">
        <div className="-mt-11 flex flex-col items-center text-center">
          <div
            className="rounded-full p-1 shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
            style={{
              backgroundColor: "#101114",
              border: `1.5px solid ${goldAccent}`,
            }}
          >
            <CardAvatar card={card} tokens={tokens} size={84} />
          </div>
          <div
            aria-hidden
            className="mt-3 h-[1.5px] w-10"
            style={{ backgroundColor: goldAccent, opacity: 0.78 }}
          />
          <h1 style={headingStyleFromTokens(tokens)} className="mt-2.5 text-2xl font-semibold tracking-tight">
            {card.profile.fullName}
          </h1>
          {card.profile.designation && (
            <p className="mt-0.5 text-sm font-medium" style={{ color: goldAccent }}>
              {card.profile.designation}
            </p>
          )}
          {card.business.companyName && (
            <p className="mt-0.5 text-xs tracking-[0.12em] uppercase" style={{ color: tokens.mutedTextColor }}>
              {card.business.companyName}
            </p>
          )}
          {card.business.tagline && (
            <p className="mt-2 max-w-sm text-xs leading-relaxed" style={{ color: tokens.mutedTextColor }}>
              {card.business.tagline}
            </p>
          )}
        </div>

        <div className="mt-5" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
          <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
          <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
          <CardFooterBar tokens={tokens} />
        </div>
      </div>
    </div>
  );
}
export default AuroraTemplate;
