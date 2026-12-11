"use client";

import { LuCalendarCheck2 as CalendarCheck2, LuShieldCheck as ShieldCheck } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Clinic Care — Reassuring healthcare layout with verified practitioner badge. */
export function ClinicCareTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full pb-8">
      <div className="border-b px-4 pt-6 pb-6" style={{ backgroundColor: tokens.surfaceColor, borderColor: tokens.borderColor }}>
        <div className="mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor: `color-mix(in oklab, ${tokens.primaryColor} 12%, transparent)`,
                color: tokens.primaryColor,
              }}
            >
              <ShieldCheck className="size-3.5" /> Verified Practitioner
            </span>
            {card.business.yearsInBusiness && (
              <span className="text-xs font-medium" style={{ color: tokens.mutedTextColor }}>
                {card.business.yearsInBusiness}+ yrs experience
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <CardAvatar card={card} tokens={tokens} size={82} />
            <div className="min-w-0">
              <h1 style={headingStyleFromTokens(tokens)} className="text-xl font-semibold tracking-tight sm:text-2xl">
                {card.profile.fullName}
              </h1>
              <p className="text-sm font-medium" style={{ color: tokens.primaryColor }}>
                {card.profile.designation}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: tokens.mutedTextColor }}>
                {card.business.companyName}
              </p>
            </div>
          </div>

          <div
            className="mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 12%, transparent)`,
              color: tokens.primaryColor,
            }}
          >
            <CalendarCheck2 className="size-4 shrink-0" />
            <span>Accepting new appointments &amp; teleconsultations</span>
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
export default ClinicCareTemplate;
