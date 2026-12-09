"use client";

import Image from "next/image";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Atelier — Ivory & bronze gallery composition with asymmetric split header. */
export function AtelierTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-6 pb-10">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="overflow-hidden border"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderRadius: "0.375rem",
          }}
        >
          <div className="grid sm:grid-cols-[0.85fr_1.15fr]">
            <div className="relative min-h-40 bg-black/5">
              {card.business.coverImageUrl && (
                <Image src={card.business.coverImageUrl} alt={card.business.companyName} fill sizes="320px" className="object-cover" />
              )}
            </div>
            <div className="flex flex-col justify-center p-5">
              <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: tokens.accentColor }}>
                {card.business.companyName}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <CardAvatar card={card} tokens={tokens} size={62} />
                <div>
                  <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-medium">
                    {card.profile.fullName}
                  </h1>
                  <p className="text-xs" style={{ color: tokens.mutedTextColor }}>
                    {card.profile.designation}
                  </p>
                </div>
              </div>
              {card.business.tagline && (
                <p className="mt-3 text-xs italic" style={{ color: tokens.mutedTextColor }}>
                  {card.business.tagline}
                </p>
              )}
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
export default AtelierTemplate;
