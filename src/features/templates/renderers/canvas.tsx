"use client";

import { LuArrowUpRight as ArrowUpRight } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Canvas — Neo-brutalist bold ink borders, hard offset shadow & oversized headline. */
export function CanvasTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="border-2 p-5"
          style={{
            backgroundColor: tokens.primaryColor,
            color: "#FFFFFF",
            borderColor: tokens.borderColor,
            boxShadow: `5px 5px 0 0 ${tokens.borderColor}`,
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <CardAvatar card={card} tokens={tokens} size={74} />
            <span className="inline-flex items-center gap-1 border-2 border-black bg-white px-2.5 py-1 text-[11px] font-bold text-black uppercase">
              {card.business.category} <ArrowUpRight className="size-3.5" />
            </span>
          </div>
          <h1 style={headingStyleFromTokens(tokens)} className="mt-4 text-3xl leading-none font-bold tracking-tight">
            {card.profile.fullName}
          </h1>
          <p className="mt-2 text-sm font-semibold opacity-95">{card.profile.designation}</p>
          <p className="mt-0.5 text-xs opacity-85">{card.business.companyName}</p>
        </header>

        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default CanvasTemplate;
