"use client";

import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Studio Folio — Freelancer & designer identity with availability status dot. */
export function StudioFolioTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-6 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
              style={{ borderColor: tokens.borderColor, backgroundColor: tokens.surfaceColor }}
            >
              <span className="size-2 rounded-full bg-emerald-500" />
              Available for projects
            </span>
            <span className="text-xs font-medium" style={{ color: tokens.mutedTextColor }}>
              {card.business.companyName}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <CardAvatar card={card} tokens={tokens} size={82} />
            <div>
              <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-bold tracking-tight sm:text-3xl">
                {card.profile.fullName}
              </h1>
              <p className="mt-0.5 text-sm font-medium" style={{ color: tokens.primaryColor }}>
                {card.profile.designation}
              </p>
              {card.profile.pronouns && (
                <p className="text-xs" style={{ color: tokens.mutedTextColor }}>
                  {card.profile.pronouns}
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
export default StudioFolioTemplate;
