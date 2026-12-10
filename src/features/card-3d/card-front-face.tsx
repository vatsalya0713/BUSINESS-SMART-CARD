"use client";

import { Wifi } from "lucide-react";

import { TEMPLATE_FONTS } from "@/config/template-fonts";
import { initials } from "@/lib/format";
import { isApprovedImageUrl } from "@/lib/validations/common.schema";
import type { BusinessCard, CardPublicView, TemplateDesignTokens } from "@/types";

import type { PhysicalCardAppearance, Template3DLayoutVariant } from "./materials";

function TemplateSurfaceMotif({
  variant,
  accentColor,
  borderColor,
}: {
  variant: Template3DLayoutVariant;
  accentColor: string;
  borderColor: string;
}) {
  switch (variant) {
    case "noir-luxe-foil":
    case "atelier-couture":
      return (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[10px] rounded-[11px] border border-dashed opacity-45"
            style={{ borderColor: accentColor }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-2.5 right-10 size-2 rotate-45 border opacity-60"
            style={{ borderColor: accentColor }}
          />
        </>
      );
    case "meridian-band":
    case "studio-folio-frame":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1.5 opacity-90"
          style={{ backgroundColor: accentColor }}
        />
      );
    case "terminal-cli":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(${accentColor} 0.75px, transparent 0.75px)`,
            backgroundSize: "12px 12px",
          }}
        />
      );
    case "ledger-vault":
    case "slate-precision":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(90deg, transparent 94%, ${borderColor} 95%)`,
            backgroundSize: "18px 18px",
          }}
        />
      );
    case "zen-minimal":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute -right-6 -bottom-6 size-28 rounded-full border-2 opacity-20"
          style={{ borderColor: accentColor }}
        />
      );
    case "verve-gradient":
    case "aurora-prism":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute -top-12 -right-8 size-36 rounded-full opacity-25 blur-xl"
          style={{ backgroundColor: accentColor }}
        />
      );
    case "clinic-care-seal":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute right-4 bottom-8 text-2xl font-bold leading-none opacity-15"
          style={{ color: accentColor }}
        >
          +
        </div>
      );
    default:
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 right-6 h-0.5 w-16 opacity-60"
          style={{ backgroundColor: accentColor }}
        />
      );
  }
}

export function PhysicalCardFrontFace({
  card,
  tokens,
  appearance,
  compactPreview = false,
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  appearance: PhysicalCardAppearance;
  compactPreview?: boolean;
}) {
  const safePhoto =
    card.profile.photoUrl && isApprovedImageUrl(card.profile.photoUrl)
      ? card.profile.photoUrl
      : undefined;
  const safeLogo =
    card.business.logoUrl && isApprovedImageUrl(card.business.logoUrl)
      ? card.business.logoUrl
      : undefined;

  const headingFont = TEMPLATE_FONTS[tokens.headingFont]?.family ?? TEMPLATE_FONTS.inter.family;
  const bodyFont = TEMPLATE_FONTS[tokens.bodyFont]?.family ?? TEMPLATE_FONTS.inter.family;

  const nameStyle: React.CSSProperties = appearance.foilGradient
    ? {
        fontFamily: headingFont,
        backgroundImage: appearance.foilGradient,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
        filter: appearance.isDark
          ? "drop-shadow(0 1px 1px rgba(0,0,0,0.55))"
          : "drop-shadow(0 1px 0 rgba(255,255,255,0.45))",
      }
    : {
        fontFamily: headingFont,
        color: appearance.textColor,
        textShadow: appearance.embossShadow,
      };

  const isTerminal = appearance.layoutVariant === "terminal-cli";

  return (
    <div
      data-layout-variant={appearance.layoutVariant}
      data-finish={appearance.finish}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[16px] select-none ${
        compactPreview ? "p-3.5 sm:p-4" : "rounded-[18px] p-5 sm:p-6"
      }`}
      style={{
        background: appearance.frontBackground,
        fontFamily: isTerminal ? "ui-monospace, SFMono-Regular, Menlo, monospace" : bodyFont,
        color: appearance.textColor,
      }}
    >
      {/* Surface texture, template motif & subtle chamfer frame */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: appearance.textureOverlay }}
      />
      <TemplateSurfaceMotif
        variant={appearance.layoutVariant}
        accentColor={appearance.accentColor}
        borderColor={appearance.innerBorderColor}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute border ${
          compactPreview ? "inset-[5px] rounded-[11px]" : "inset-[7px] rounded-[13px]"
        }`}
        style={{ borderColor: appearance.innerBorderColor }}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 ${compactPreview ? "rounded-[16px]" : "rounded-[18px]"}`}
        style={{
          boxShadow: `inset 1px 1px 0 ${appearance.edgeHighlightColor}55, inset -1px -1px 0 ${appearance.edgeColor}88`,
        }}
      />

      {/* Top row: Brand Logo + Company + NFC Emblem */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className={`flex min-w-0 items-center ${compactPreview ? "gap-2" : "gap-2.5"}`}>
          {safeLogo ? (
            // eslint-disable-next-line @next/next/no-img-element -- approved uploaded card logo URL
            <img
              src={safeLogo}
              alt={`${card.business.companyName || card.name} logo`}
              draggable={false}
              className={`shrink-0 rounded-lg border object-cover shadow-xs ${compactPreview ? "size-7" : "size-9"}`}
              style={{ borderColor: appearance.innerBorderColor }}
            />
          ) : (
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg border font-bold tracking-wider ${
                compactPreview ? "size-7 text-[10px]" : "size-9 text-xs"
              }`}
              style={{
                borderColor: appearance.innerBorderColor,
                backgroundColor: `${appearance.accentColor}22`,
                color: appearance.accentColor,
                boxShadow: "inset 0 1px 1px rgba(255,255,255,0.22)",
              }}
            >
              {initials(card.business.companyName || card.profile.fullName)}
            </div>
          )}
          <div className="min-w-0">
            {card.business.companyName && (
              <p
                className={`truncate font-semibold uppercase tracking-[0.14em] ${
                  compactPreview ? "text-[10px]" : "text-xs"
                }`}
                style={{ color: appearance.accentColor, textShadow: appearance.embossShadow }}
              >
                {card.business.companyName}
              </p>
            )}
            <p
              className={`truncate uppercase tracking-[0.16em] ${compactPreview ? "text-[8px]" : "text-[10px]"}`}
              style={{ color: appearance.mutedTextColor }}
            >
              {isTerminal ? "$ whoami --card" : appearance.badgeTag}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 opacity-80" title="NFC & QR Enabled">
          <Wifi className={`rotate-90 ${compactPreview ? "size-3.5" : "size-4"}`} style={{ color: appearance.accentColor }} />
        </div>
      </div>

      {/* Bottom Identity Block */}
      <div className={`relative z-10 flex items-end ${compactPreview ? "gap-2.5" : "gap-3.5 sm:gap-4"}`}>
        {safePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- approved uploaded profile photo URL
          <img
            src={safePhoto}
            alt={card.profile.fullName}
            draggable={false}
            className={`shrink-0 rounded-xl border-2 object-cover shadow-md ${
              compactPreview ? "size-10" : "size-14 sm:size-16"
            }`}
            style={{ borderColor: appearance.accentColor }}
          />
        ) : (
          <div
            className={`flex shrink-0 items-center justify-center rounded-xl border font-bold tracking-tight shadow-inner ${
              compactPreview ? "size-10 text-xs" : "size-14 text-lg sm:size-16"
            }`}
            style={{
              borderColor: appearance.innerBorderColor,
              background: `linear-gradient(135deg, ${appearance.accentColor}30, ${appearance.accentColor}0D)`,
              color: appearance.textColor,
              fontFamily: headingFont,
            }}
          >
            {initials(card.profile.fullName)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          {/* Intentionally `<p>` rather than heading tag so `/v/[slug]` main profile h1 remains unique */}
          <p
            className={`truncate font-bold tracking-tight ${
              compactPreview ? "text-sm leading-tight" : "text-lg sm:text-xl"
            }`}
            style={nameStyle}
          >
            {card.profile.fullName}
          </p>
          {card.profile.designation && (
            <p
              className={`truncate font-medium ${compactPreview ? "text-[11px]" : "text-xs sm:text-sm"}`}
              style={{ color: appearance.mutedTextColor }}
            >
              {card.profile.designation}
            </p>
          )}
          {!compactPreview && card.business.tagline && (
            <p
              className="mt-1 line-clamp-1 text-[11px] leading-snug"
              style={{ color: appearance.mutedTextColor }}
            >
              {card.business.tagline}
            </p>
          )}
        </div>
      </div>

      {/* Accent bottom micro-bar */}
      <div
        aria-hidden
        className={`relative z-10 flex items-center justify-between border-t tracking-[0.14em] uppercase ${
          compactPreview ? "mt-0.5 pt-1 text-[8px]" : "mt-1 pt-2 text-[10px]"
        }`}
        style={{ borderColor: appearance.innerBorderColor, color: appearance.mutedTextColor }}
      >
        <span className="truncate font-mono">/{card.slug}</span>
        <span className="shrink-0 font-semibold" style={{ color: appearance.accentColor }}>
          {compactPreview ? "Click to Flip ↻" : "Tap or Flip →"}
        </span>
      </div>
    </div>
  );
}
