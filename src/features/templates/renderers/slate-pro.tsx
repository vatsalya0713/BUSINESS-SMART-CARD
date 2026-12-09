"use client";

import Image from "next/image";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { cardSurfaceStyle, headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Slate Pro — Graphite split header card with crisp structured sections. */
export function SlateProTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header style={cardSurfaceStyle(tokens)} className="overflow-hidden p-0!">
          <div className="grid sm:grid-cols-[1.25fr_0.9fr]">
            <div className="flex flex-col justify-between p-5">
              <div>
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 12%, transparent)`,
                    color: tokens.accentColor,
                  }}
                >
                  {card.business.companyName}
                </span>
                <h1 style={headingStyleFromTokens(tokens)} className="mt-3 text-2xl font-semibold tracking-tight">
                  {card.profile.fullName}
                </h1>
                <p className="mt-1 text-sm" style={{ color: tokens.mutedTextColor }}>
                  {card.profile.designation}
                </p>
              </div>
              {card.business.tagline && (
                <p className="mt-4 border-t pt-3 text-xs" style={{ borderColor: tokens.borderColor, color: tokens.mutedTextColor }}>
                  {card.business.tagline}
                </p>
              )}
            </div>
            <div className="relative flex min-h-44 items-center justify-center p-5" style={{ backgroundColor: tokens.primaryColor }}>
              {card.business.coverImageUrl && (
                <Image src={card.business.coverImageUrl} alt="" fill sizes="320px" className="object-cover opacity-25" />
              )}
              <div className="relative z-10">
                <CardAvatar card={card} tokens={tokens} size={92} />
              </div>
            </div>
          </div>
        </header>

        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default SlateProTemplate;
