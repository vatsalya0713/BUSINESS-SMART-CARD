"use client";

import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Zen — Monochrome, typographic and quiet with hairline rules. */
export function ZenTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-8 pb-10">
      <div className="mx-auto max-w-xl px-5" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header className="border-b pb-6" style={{ borderColor: tokens.borderColor }}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase" style={{ color: tokens.mutedTextColor }}>
                {card.business.companyName}
              </p>
              <h1 style={headingStyleFromTokens(tokens)} className="mt-2 text-3xl font-semibold tracking-tight">
                {card.profile.fullName}
              </h1>
              <p className="mt-1 text-sm" style={{ color: tokens.mutedTextColor }}>
                {card.profile.designation}
              </p>
            </div>
            <CardAvatar card={card} tokens={tokens} size={74} />
          </div>
        </header>

        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default ZenTemplate;
