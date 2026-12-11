"use client";

import { LuTerminal as TerminalIcon } from "react-icons/lu";
import { CardActionStrip, CardAvatar, CardFooterBar, CardSectionsList } from "../components/card-sections";
import { headingStyleFromTokens, rootStyleFromTokens, SPACING_GAP } from "../components/token-styles";
import type { TemplateRendererProps } from "./types";

/** Terminal — Developer-native dark chrome with monospace command prompt header. */
export function TerminalTemplate({ card, tokens, interactive = true, compact = false }: TemplateRendererProps) {
  return (
    <div style={rootStyleFromTokens(tokens)} className="min-h-full py-5 pb-8">
      <div className="mx-auto max-w-xl px-4" style={{ display: "grid", gap: SPACING_GAP[tokens.spacing] }}>
        <header
          className="overflow-hidden border"
          style={{
            backgroundColor: tokens.surfaceColor,
            borderColor: tokens.borderColor,
            borderRadius: "0.5rem",
          }}
        >
          <div
            className="flex items-center justify-between border-b px-4 py-2 text-[11px]"
            style={{ borderColor: tokens.borderColor, color: tokens.mutedTextColor }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-red-500/80" />
              <span className="size-2.5 rounded-full bg-amber-400/80" />
              <span className="size-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="flex items-center gap-1">
              <TerminalIcon className="size-3" /> ~/{card.slug}
            </span>
          </div>
          <div className="p-5">
            <p className="text-xs" style={{ color: tokens.primaryColor }}>
              $ whoami
            </p>
            <div className="mt-3 flex items-center gap-4">
              <CardAvatar card={card} tokens={tokens} size={74} />
              <div className="min-w-0">
                <h1 style={headingStyleFromTokens(tokens)} className="text-xl font-bold tracking-tight">
                  {card.profile.fullName}
                </h1>
                <p className="mt-0.5 text-xs" style={{ color: tokens.accentColor }}>
                  {card.profile.designation}
                </p>
                <p className="mt-0.5 text-xs" style={{ color: tokens.mutedTextColor }}>
                  @{card.business.companyName}
                </p>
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
export default TerminalTemplate;
