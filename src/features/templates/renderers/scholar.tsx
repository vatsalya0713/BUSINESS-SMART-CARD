"use client";

import { LuGraduationCap as GraduationCap } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Scholar — Warm academic design with credential ribbon and serif display. */
export function ScholarTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="overflow-hidden border"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderRadius: "0.75rem",
          }}
        >
          <div
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white"
            style={{ backgroundColor: tokens.primaryColor }}
          >
            <GraduationCap className="size-4" />
            <span>{card.business.companyName}</span>
          </div>
          <div className="flex flex-col items-center p-5 text-center sm:flex-row sm:text-left">
            <CardAvatar card={card} tokens={tokens} size={82} />
            <div className="mt-3 sm:mt-0 sm:ml-4">
              <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-semibold">
                {card.profile.fullName}
              </h1>
              <p className="mt-0.5 text-sm font-medium" style={{ color: tokens.accentColor }}>
                {card.profile.designation}
              </p>
              {card.business.tagline && (
                <p className="mt-1.5 text-xs italic" style={{ color: tokens.mutedTextColor }}>
                  &ldquo;{card.business.tagline}&rdquo;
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
export default ScholarTemplate;
