"use client";

import Image from "next/image";
import { LuCoffee as Coffee } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Hearth — Cosy, rounded hospitality stack ideal for cafés, dining & stays. */
export function HearthTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="overflow-hidden border"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderRadius: "1.5rem",
          }}
        >
          {card.business.coverImageUrl && (
            <div className="relative h-44 w-full">
              <Image src={card.business.coverImageUrl} alt={card.business.companyName} fill sizes="640px" className="object-cover" />
            </div>
          )}
          <div className="px-5 pb-5 text-center">
            <div className="-mt-10 flex justify-center">
              <CardAvatar card={card} tokens={tokens} size={80} />
            </div>
            <span
              className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 18%, transparent)`,
                color: tokens.primaryColor,
              }}
            >
              <Coffee className="size-3" /> {card.business.companyName}
            </span>
            <h1 style={headingStyleFromTokens(tokens)} className="mt-2 text-2xl font-semibold">
              {card.profile.fullName}
            </h1>
            <p className="text-xs font-medium" style={{ color: tokens.mutedTextColor }}>
              {card.profile.designation}
            </p>
            {card.business.tagline && (
              <p className="mt-2 text-xs italic" style={{ color: tokens.primaryColor }}>
                {card.business.tagline}
              </p>
            )}
          </div>
        </header>

        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default HearthTemplate;
