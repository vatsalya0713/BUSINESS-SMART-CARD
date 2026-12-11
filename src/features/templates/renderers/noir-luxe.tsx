"use client";

import Image from "next/image";
import { LuAward as Award } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Noir Luxe — Dark champagne-gold editorial aesthetic with full-bleed hero. */
export function NoirLuxeTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div className="relative h-52 w-full overflow-hidden border-b" style={{ borderColor: tokens.borderColor }}>
        {card.business.coverImageUrl && (
          <Image src={card.business.coverImageUrl} alt={card.business.companyName} fill sizes="640px" className="object-cover opacity-50" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, ${tokens.backgroundColor} 5%, transparent 80%)`,
          }}
        />
        <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] tracking-[0.2em] uppercase" style={{ borderColor: tokens.primaryColor, color: tokens.primaryColor }}>
          <Award className="size-3" /> Atelier
        </div>
      </div>

      <div className="mx-auto max-w-xl px-5">
        <div className="-mt-12 flex items-end gap-4 border-b pb-5" style={{ borderColor: tokens.borderColor }}>
          <CardAvatar card={card} tokens={tokens} size={82} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] tracking-[0.18em] uppercase" style={{ color: tokens.primaryColor }}>
              {card.business.companyName}
            </p>
            <h1 style={headingStyleFromTokens(tokens)} className="mt-1 text-2xl font-medium tracking-tight">
              {card.profile.fullName}
            </h1>
            <p className="text-xs" style={{ color: tokens.mutedTextColor }}>
              {card.profile.designation}
            </p>
          </div>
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
export default NoirLuxeTemplate;
