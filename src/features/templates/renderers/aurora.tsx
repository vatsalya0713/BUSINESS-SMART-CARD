"use client";

import Image from "next/image";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Aurora — Calm centred cover with soft gradient band & floating avatar. */
export function AuroraTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div className="relative h-32 w-full overflow-hidden">
        {card.business.coverImageUrl ? (
          <Image src={card.business.coverImageUrl} alt={card.business.companyName} fill sizes="640px" className="object-cover" />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${tokens.primaryColor}cc, ${tokens.accentColor}aa)`,
          }}
        />
      </div>

      <div className="mx-auto max-w-xl px-4">
        <div className="-mt-11 flex flex-col items-center text-center">
          <CardAvatar card={card} tokens={tokens} size={88} />
          <h1 style={headingStyleFromTokens(tokens)} className="mt-3 text-2xl font-semibold tracking-tight">
            {card.profile.fullName}
          </h1>
          <p className="mt-0.5 text-sm font-medium" style={{ color: tokens.primaryColor }}>
            {card.profile.designation}
          </p>
          <p className="text-xs" style={{ color: tokens.mutedTextColor }}>
            {card.business.companyName}
          </p>
          {card.business.tagline && (
            <p className="mt-2 max-w-sm text-xs italic" style={{ color: tokens.mutedTextColor }}>
              {card.business.tagline}
            </p>
          )}
        </div>

        <div className="mt-5" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
          <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
          <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
          <CardFooterBar tokens={tokens} />
        </div>
      </div>
    </div>
  );
}
export default AuroraTemplate;
