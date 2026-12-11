"use client";

import { LuScale as Scale } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Counsel — Formal ivory & oxblood legal stationery aesthetic with double rule. */
export function CounselTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-6 pb-10">
      <div className="mx-auto max-w-xl px-5" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="border-t-4 border-b py-6 text-center"
          style={{ borderTopColor: tokens.primaryColor, borderBottomColor: tokens.borderColor }}
        >
          <div className="mb-3 flex items-center justify-center gap-2 text-[11px] tracking-[0.22em] uppercase" style={{ color: tokens.primaryColor }}>
            <Scale className="size-3.5" />
            <span>{card.business.companyName}</span>
          </div>
          <div className="flex justify-center">
            <CardAvatar card={card} tokens={tokens} size={80} />
          </div>
          <h1 style={headingStyleFromTokens(tokens)} className="mt-4 text-3xl font-semibold tracking-tight">
            {card.profile.fullName}
          </h1>
          <p className="mt-1 text-sm" style={{ color: tokens.mutedTextColor }}>
            {card.profile.designation}
          </p>
          {card.business.tagline && (
            <p className="mt-2 text-xs italic" style={{ color: tokens.accentColor }}>
              {card.business.tagline}
            </p>
          )}
        </header>

        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default CounselTemplate;
