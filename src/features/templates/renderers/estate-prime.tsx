"use client";

import Image from "next/image";
import { LuMapPin as MapPin } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Estate Prime — Photo-led real estate hero designed to showcase listings. */
export function EstatePrimeTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div className="relative h-60 w-full overflow-hidden">
        {card.business.coverImageUrl && (
          <Image src={card.business.coverImageUrl} alt={card.business.companyName} fill sizes="640px" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-xl p-5 text-white">
          <div className="flex items-end gap-3.5">
            <CardAvatar card={card} tokens={tokens} size={74} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: "#FCD34D" }}>
                {card.business.companyName}
              </p>
              <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-semibold">
                {card.profile.fullName}
              </h1>
              <p className="flex items-center gap-1 text-xs text-white/80">
                <MapPin className="size-3" /> {card.profile.designation}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-5 max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <CardActionStrip card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardSectionsList card={card} tokens={tokens} interactive={interactive} compact={compact} />
        <CardFooterBar tokens={tokens} />
      </div>
    </div>
  );
}
export default EstatePrimeTemplate;
