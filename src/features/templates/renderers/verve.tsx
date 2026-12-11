"use client";

import { LuBriefcase as Briefcase } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Verve — Energetic dark violet-to-pink gradient badge header & pill buttons. */
export function VerveTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="relative overflow-hidden rounded-3xl p-6 text-white"
          style={{
            background: `linear-gradient(135deg, ${tokens.primaryColor}, ${tokens.accentColor})`,
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium backdrop-blur-xs">
              <Briefcase className="size-3" /> {card.business.companyName}
            </span>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <CardAvatar card={card} tokens={tokens} size={78} />
            <div>
              <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-bold tracking-tight">
                {card.profile.fullName}
              </h1>
              <p className="text-sm text-white/90">{card.profile.designation}</p>
              {card.business.tagline && <p className="mt-1 text-xs text-white/75">{card.business.tagline}</p>}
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
export default VerveTemplate;
