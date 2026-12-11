"use client";

import { LuBadgeCheck as BadgeCheck } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Ledger — Emerald left accent rail & structured financial advisory card. */
export function LedgerTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="border border-l-4 p-5"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderLeftColor: tokens.primaryColor,
            borderRadius: "0.625rem",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: tokens.borderColor }}>
            <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: tokens.primaryColor }}>
              {card.business.companyName}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 14%, transparent)`,
                color: tokens.primaryColor,
              }}
            >
              <BadgeCheck className="size-3.5" /> Fiduciary Advisory
            </span>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <CardAvatar card={card} tokens={tokens} size={78} />
            <div>
              <h1 style={headingStyleFromTokens(tokens)} className="text-xl font-bold tracking-tight sm:text-2xl">
                {card.profile.fullName}
              </h1>
              <p className="text-sm font-medium" style={{ color: tokens.mutedTextColor }}>
                {card.profile.designation}
              </p>
              {card.business.yearsInBusiness && (
                <p className="mt-1 text-xs font-medium" style={{ color: tokens.primaryColor }}>
                  {card.business.yearsInBusiness} years advising clients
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
export default LedgerTemplate;
