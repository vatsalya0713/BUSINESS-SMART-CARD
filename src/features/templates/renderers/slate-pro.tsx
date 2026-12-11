"use client";

import Image from "next/image";
import { LuWifi as Wifi } from "react-icons/lu";

import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { cardSurfaceStyle, headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Slate Pro — Graphite architectural split card with brushed metallic side panel and crisp typography. */
export function SlateProTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          style={{
            ...cardSurfaceStyle(tokens),
            boxShadow: "0 18px 40px -20px rgba(15, 23, 42, 0.24)",
          }}
          className="overflow-hidden p-0!"
        >
          <div className={`grid ${compact ? "grid-cols-[1.3fr_0.85fr]" : "sm:grid-cols-[1.32fr_0.88fr]"}`}>
            <div className="flex flex-col justify-between p-5">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                  style={{
                    borderColor: `color-mix(in oklab, ${tokens.accentColor} 28%, transparent)`,
                    backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 8%, transparent)`,
                    color: tokens.primaryColor,
                  }}
                >
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: tokens.accentColor }}
                  />
                  <span className="truncate max-w-[180px]">{card.business.companyName}</span>
                </span>
                <h1
                  style={headingStyleFromTokens(tokens)}
                  className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl"
                >
                  {card.profile.fullName}
                </h1>
                <p className="mt-1 text-xs font-medium sm:text-sm" style={{ color: tokens.mutedTextColor }}>
                  {card.profile.designation}
                </p>
              </div>
              {card.business.tagline && (
                <p
                  className="mt-4 border-t pt-3 text-[11px] leading-snug sm:text-xs"
                  style={{ borderColor: tokens.borderColor, color: tokens.mutedTextColor }}
                >
                  {card.business.tagline}
                </p>
              )}
            </div>

            <div
              className="relative flex min-h-40 items-center justify-center overflow-hidden p-4 sm:min-h-44 sm:p-5"
              style={{
                background: `radial-gradient(circle at 25% 20%, rgba(255,255,255,0.12), transparent 55%), linear-gradient(150deg, color-mix(in oklab, ${tokens.primaryColor} 88%, #334155) 0%, ${tokens.primaryColor} 58%, #070B14 100%)`,
              }}
            >
              {/* Subtle brushed coordinate dots + contactless NFC indicator */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 0.7px, transparent 0.7px)",
                  backgroundSize: "12px 12px",
                }}
              />
              <Wifi
                aria-hidden
                className="pointer-events-none absolute top-3 right-3 size-3.5 rotate-90 text-white/55"
              />
              {card.business.coverImageUrl && (
                <Image src={card.business.coverImageUrl} alt="" fill sizes="320px" className="object-cover opacity-25" />
              )}
              <div className="relative z-10">
                <CardAvatar card={card} tokens={tokens} size={compact ? 78 : 92} />
              </div>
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
export default SlateProTemplate;
