"use client";

import { LuBuilding2 as Building2 } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Meridian — Structured corporate masthead with left-aligned company identity. */
export function MeridianTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div className="px-5 pt-6 pb-8 text-white" style={{ backgroundColor: tokens.primaryColor }}>
        <div className="mx-auto max-w-xl">
          <div className="flex items-center gap-2 text-xs font-medium tracking-wide uppercase opacity-85">
            <Building2 className="size-3.5" />
            <span>{card.business.companyName}</span>
            {card.business.yearsInBusiness && <span className="ml-auto opacity-75">Est. {2026 - card.business.yearsInBusiness}</span>}
          </div>
          <div className="mt-5 flex items-center gap-4">
            <CardAvatar card={card} tokens={tokens} size={76} />
            <div className="min-w-0">
              <h1 style={headingStyleFromTokens(tokens)} className="text-xl font-semibold tracking-tight sm:text-2xl">
                {card.profile.fullName}
              </h1>
              <p className="mt-0.5 text-sm opacity-90">{card.profile.designation}</p>
              {card.business.tagline && <p className="mt-1 text-xs opacity-75">{card.business.tagline}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-4 max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <div
          className="border p-4"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderRadius: "0.625rem",
          }}
        >
          <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        </div>
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default MeridianTemplate;
