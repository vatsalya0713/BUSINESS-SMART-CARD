"use client";

import Image from "next/image";
import { TemplateBrandEmblem } from "@/features/card-3d/card-brand-emblem";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Atelier — Haute couture Warm Champagne Ivory & Antique Gold gallery composition. */
export function AtelierTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  const foilColor = tokens.accentColor || "#B18A4A";
  const borderColor = tokens.borderColor || "#C6A46A";

  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-6 pb-10">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="relative overflow-hidden border shadow-[0_18px_40px_-24px_rgba(56,39,25,0.28)]"
          style={{
            background: `radial-gradient(circle at 18% 12%, ${tokens.surfaceColor} 0%, ${tokens.backgroundColor} 100%)`,
            borderColor,
            borderRadius: "0.5rem",
          }}
        >
          {/* Delicate couture inset border */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-2 rounded-[0.35rem] border opacity-55"
            style={{ borderColor }}
          />

          <div className="relative z-10 grid sm:grid-cols-[0.82fr_1.18fr]">
            <div
              className="relative flex min-h-42 flex-col items-center justify-center overflow-hidden border-b p-5 sm:border-r sm:border-b-0"
              style={{
                borderColor: `${borderColor}66`,
                background:
                  "radial-gradient(circle at 30% 25%, rgba(250,247,240,0.92) 0%, rgba(242,231,212,0.85) 65%, rgba(229,203,145,0.28) 100%)",
              }}
            >
              {card.business.coverImageUrl ? (
                <Image
                  src={card.business.coverImageUrl}
                  alt={card.business.companyName || card.profile.fullName}
                  fill
                  sizes="320px"
                  className="object-cover"
                />
              ) : (
                <>
                  <svg
                    aria-hidden
                    viewBox="0 0 220 180"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <path
                      d="M-10,165 C55,130 120,175 230,115"
                      fill="none"
                      stroke={foilColor}
                      strokeOpacity="0.34"
                      strokeWidth="1.1"
                    />
                    <path
                      d="M-10,176 C65,146 135,182 230,132"
                      fill="none"
                      stroke="#E5CB91"
                      strokeOpacity="0.65"
                      strokeWidth="0.9"
                    />
                  </svg>
                  <div className="relative flex flex-col items-center text-center">
                    <div
                      className="flex size-13 items-center justify-center rounded-full border shadow-xs"
                      style={{
                        borderColor,
                        backgroundColor: tokens.surfaceColor,
                      }}
                    >
                      <TemplateBrandEmblem variant="atelier-couture" color={foilColor} size={30} />
                    </div>
                    {card.business.companyName && (
                      <p
                        className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em]"
                        style={{ ...headingStyleFromTokens(tokens), color: foilColor }}
                      >
                        {card.business.companyName}
                      </p>
                    )}
                    <p
                      className="mt-1 text-[9px] uppercase tracking-[0.2em]"
                      style={{ color: tokens.mutedTextColor }}
                    >
                      Haute Atelier
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col justify-center p-5 sm:p-6">
              {card.business.coverImageUrl && card.business.companyName && (
                <p
                  className="mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: foilColor }}
                >
                  {card.business.companyName}
                </p>
              )}
              <div className="flex items-center gap-3.5">
                <CardAvatar card={card} tokens={tokens} size={64} />
                <div className="min-w-0">
                  <div
                    aria-hidden
                    className="mb-1.5 h-[1.5px] w-8"
                    style={{ backgroundColor: foilColor, opacity: 0.72 }}
                  />
                  <h1 style={headingStyleFromTokens(tokens)} className="text-2xl font-semibold tracking-tight">
                    {card.profile.fullName}
                  </h1>
                  {card.profile.designation && (
                    <p className="mt-0.5 text-xs font-medium" style={{ color: tokens.mutedTextColor }}>
                      {card.profile.designation}
                    </p>
                  )}
                </div>
              </div>
              {card.business.tagline && (
                <p className="mt-3.5 text-xs leading-relaxed italic" style={{ color: tokens.mutedTextColor }}>
                  {card.business.tagline}
                </p>
              )}
              {card.contact.address && (
                <p
                  className="mt-3 border-t pt-2.5 text-[10px] font-semibold uppercase tracking-[0.16em]"
                  style={{ borderColor: `${borderColor}55`, color: foilColor }}
                >
                  {card.contact.address}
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
export default AtelierTemplate;
