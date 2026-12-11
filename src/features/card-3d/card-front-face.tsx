"use client";

import { LuWifi as Wifi } from "react-icons/lu";

import { TEMPLATE_FONTS } from "@/config/template-fonts";
import { initials } from "@/lib/format";
import { isApprovedImageUrl } from "@/lib/validations/common.schema";
import type { BusinessCard, CardPublicView, TemplateDesignTokens } from "@/types";

import { TemplateBrandEmblem } from "./card-brand-emblem";
import type { PhysicalCardAppearance, Template3DLayoutVariant } from "./materials";

function TemplatePrintedArtwork({
  variant,
  accentColor,
  foilColor,
  borderColor,
  isDark,
}: {
  variant: Template3DLayoutVariant;
  accentColor: string;
  foilColor?: string;
  borderColor: string;
  isDark: boolean;
}) {
  const foilStroke = foilColor ?? accentColor;

  switch (variant) {
    case "noir-luxe-foil":
    case "estate-prime-crest":
    case "atelier-couture":
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Sweeping sculptural foil wave across lower right */}
          <path
            d="M110,256 C205,220 265,162 420,178 L420,260 L110,260 Z"
            fill={foilStroke}
            fillOpacity={isDark ? 0.14 : 0.1}
          />
          <path
            d="M135,258 C230,218 288,168 420,188"
            fill="none"
            stroke={foilStroke}
            strokeOpacity={isDark ? 0.55 : 0.42}
            strokeWidth="1.25"
          />
          <path
            d="M158,260 C248,225 304,178 420,198"
            fill="none"
            stroke={foilStroke}
            strokeOpacity={isDark ? 0.34 : 0.25}
            strokeWidth="0.9"
          />
          <path
            d="M182,260 C266,232 322,188 420,208"
            fill="none"
            stroke={foilStroke}
            strokeOpacity={isDark ? 0.22 : 0.18}
            strokeWidth="0.7"
          />
        </svg>
      );

    case "aurora-prism":
    case "verve-gradient":
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M-10,195 C105,120 235,235 430,115 L430,265 L-10,265 Z"
            fill={foilStroke}
            fillOpacity={0.14}
          />
          <path
            d="M-10,210 C115,140 245,240 430,132"
            fill="none"
            stroke={foilStroke}
            strokeOpacity={0.42}
            strokeWidth="1.2"
          />
          <path
            d="M-10,224 C128,162 252,246 430,148"
            fill="none"
            stroke={foilStroke}
            strokeOpacity={0.22}
            strokeWidth="0.8"
          />
        </svg>
      );

    case "clinic-care-seal": {
      const waveColor = isDark ? foilStroke : accentColor;
      return (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-[4px]"
            style={{
              background: `linear-gradient(180deg, ${waveColor} 0%, #C69A43 52%, ${waveColor} 100%)`,
            }}
          />
          <svg
            aria-hidden
            viewBox="0 0 420 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <circle
              cx="364"
              cy="196"
              r="58"
              fill="none"
              stroke={waveColor}
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />
            <path
              d="M-10,224 C115,244 260,186 430,214 L430,265 L-10,265 Z"
              fill={waveColor}
              fillOpacity={0.12}
            />
            <path
              d="M-10,224 C120,240 260,188 430,214"
              fill="none"
              stroke={waveColor}
              strokeOpacity={0.42}
              strokeWidth="1.15"
            />
            <path
              d="M250,214 L274,214 L282,198 L291,230 L300,204 L308,214 L338,214"
              fill="none"
              stroke={waveColor}
              strokeOpacity={0.56}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </>
      );
    }

    case "meridian-band":
    case "studio-folio-frame":
      return (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-[6px]"
            style={{
              background: `linear-gradient(180deg, ${accentColor} 0%, ${foilStroke}CC 50%, ${accentColor} 100%)`,
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-4 right-4 size-3 border-t border-r"
            style={{ borderColor: borderColor }}
          />
        </>
      );

    case "canvas-editorial":
      return (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-4 left-4 w-[2px]"
            style={{ backgroundColor: accentColor }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-4 right-4 bottom-4 w-px"
            style={{ backgroundColor: borderColor }}
          />
        </>
      );

    case "slate-precision":
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line x1="20" y1="242" x2="400" y2="242" stroke={borderColor} strokeWidth="0.7" />
          <path
            d="M36 16v8M84 16v6M132 16v6M180 16v6M228 16v6M276 16v6M324 16v6"
            stroke={accentColor}
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
        </svg>
      );

    case "terminal-cli":
      return (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 right-0 left-0 h-[3px]"
          style={{
            background: `linear-gradient(90deg, ${accentColor} 0%, transparent 72%)`,
          }}
        />
      );

    case "counsel-monogram":
    case "ledger-vault":
    case "scholar-archive":
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <rect
            x="14"
            y="14"
            width="392"
            height="232"
            rx="10"
            fill="none"
            stroke={foilStroke}
            strokeOpacity="0.32"
            strokeWidth="0.85"
          />
          <path
            d="M22 24h8M22 24v8M398 24h-8M398 24v8M22 236h8M22 236v-8M398 236h-8M398 236v-8"
            stroke={foilStroke}
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
        </svg>
      );

    case "zen-minimal":
    case "hearth-craft":
    default:
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle
            cx="372"
            cy="214"
            r="68"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.14"
            strokeWidth="1.4"
          />
        </svg>
      );
  }
}

export function PhysicalCardFrontFace({
  card,
  tokens,
  appearance,
  compactPreview = false,
  surfaceMode = "standard",
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  appearance: PhysicalCardAppearance;
  compactPreview?: boolean;
  surfaceMode?: "standard" | "exhibition";
}) {
  const safePhoto =
    surfaceMode === "standard" && card.profile.photoUrl && isApprovedImageUrl(card.profile.photoUrl)
      ? card.profile.photoUrl
      : undefined;
  const safeLogo =
    surfaceMode === "standard" && card.business.logoUrl && isApprovedImageUrl(card.business.logoUrl)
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
      }
    : {
        fontFamily: headingFont,
        color: appearance.textColor,
        textShadow: appearance.embossShadow,
      };

  const isTerminal = appearance.layoutVariant === "terminal-cli";
  const archetype = appearance.materialConfig.layoutArchetype;
  const isHeritageOrLuxury =
    archetype === "luxury-crest" || archetype === "heritage-letterpress";

  return (
    <div
      data-layout-variant={appearance.layoutVariant}
      data-finish={appearance.finish}
      data-archetype={archetype}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[16px] select-none ${
        compactPreview ? "p-3.5 sm:p-4" : "rounded-[18px] px-6 py-5 sm:px-7 sm:py-6"
      }`}
      style={{
        background: appearance.frontBackground,
        fontFamily: isTerminal ? "ui-monospace, SFMono-Regular, Menlo, monospace" : bodyFont,
        color: appearance.textColor,
      }}
    >
      {/* Bespoke foil / letterpress printed motif artwork */}
      <TemplatePrintedArtwork
        variant={appearance.layoutVariant}
        accentColor={appearance.accentColor}
        foilColor={appearance.materialConfig.foilColor}
        borderColor={appearance.innerBorderColor}
        isDark={appearance.isDark}
      />

      {/* Top stationery header: Engraved crest / logo + company mark + contactless NFC wave */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className={`flex min-w-0 items-center ${compactPreview ? "gap-2" : "gap-3"}`}>
          {safeLogo ? (
            // eslint-disable-next-line @next/next/no-img-element -- approved uploaded card logo URL
            <img
              src={safeLogo}
              alt={`${card.business.companyName || card.name} logo`}
              draggable={false}
              className={`shrink-0 rounded-md border object-cover ${compactPreview ? "size-7" : "size-8"}`}
              style={{ borderColor: appearance.innerBorderColor }}
            />
          ) : (
            <div
              className={`flex shrink-0 items-center justify-center ${
                compactPreview ? "size-7" : "size-8"
              }`}
              title={card.business.companyName || card.name}
            >
              <TemplateBrandEmblem
                variant={appearance.layoutVariant}
                color={appearance.materialConfig.foilColor ?? appearance.accentColor}
                size={compactPreview ? 26 : 31}
              />
            </div>
          )}
          <div className="min-w-0">
            {card.business.companyName && (
              <p
                className={`truncate font-semibold uppercase tracking-[0.18em] ${
                  compactPreview ? "text-[10px]" : "text-[11px]"
                }`}
                style={{
                  color: appearance.materialConfig.foilColor ?? appearance.accentColor,
                  textShadow: appearance.embossShadow,
                }}
              >
                {card.business.companyName}
              </p>
            )}
            <p
              className={`truncate uppercase tracking-[0.18em] ${compactPreview ? "text-[7.5px]" : "text-[9px]"}`}
              style={{ color: appearance.mutedTextColor }}
            >
              {isTerminal ? "$ whoami --card" : appearance.badgeTag}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5" title="NFC Contactless & QR Enabled">
          <Wifi
            className={`rotate-90 ${compactPreview ? "size-3.5" : "size-4"}`}
            style={{
              color: appearance.materialConfig.foilColor ?? appearance.accentColor,
              opacity: 0.78,
            }}
          />
        </div>
      </div>

      {/* Center-lower editorial typography identity block */}
      <div className={`relative z-10 flex items-end ${compactPreview ? "gap-2.5" : "gap-3.5"}`}>
        {safePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- approved uploaded profile photo URL
          <img
            src={safePhoto}
            alt={card.profile.fullName}
            draggable={false}
            className={`shrink-0 rounded-full border object-cover shadow-sm ${
              compactPreview ? "size-10" : "size-13 sm:size-14"
            }`}
            style={{ borderColor: appearance.materialConfig.foilColor ?? appearance.accentColor }}
          />
        ) : (
          surfaceMode === "standard" && (
            <div
              aria-hidden
              className={`flex shrink-0 items-center justify-center rounded-full border font-bold shadow-sm ${
                compactPreview ? "size-10 text-sm" : "size-13 text-base sm:size-14 sm:text-lg"
              }`}
              style={{
                borderColor: appearance.materialConfig.foilColor ?? appearance.accentColor,
                background: `linear-gradient(135deg, ${appearance.accentColor}26 0%, ${appearance.accentColor}0D 100%)`,
                color: appearance.materialConfig.foilColor ?? appearance.textColor,
              }}
            >
              {initials(card.profile.fullName) || "BC"}
            </div>
          )
        )}

        <div className="min-w-0 flex-1">
          {isHeritageOrLuxury && (
            <div
              aria-hidden
              className={compactPreview ? "mb-1 h-[1.5px] w-7" : "mb-2 h-[1.5px] w-10"}
              style={{
                backgroundColor: appearance.materialConfig.foilColor ?? appearance.accentColor,
                opacity: 0.72,
              }}
            />
          )}

          {/* Intentionally `<p>` rather than heading tag so `/v/[slug]` main profile h1 remains unique */}
          <p
            className={`truncate tracking-tight ${
              isHeritageOrLuxury ? "font-semibold" : "font-bold"
            } ${compactPreview ? "text-[15px] leading-tight" : "text-[19px] leading-tight sm:text-[22px]"}`}
            style={nameStyle}
          >
            {card.profile.fullName}
          </p>

          {card.profile.designation && (
            <p
              className={`mt-0.5 truncate font-medium tracking-[0.02em] ${
                compactPreview ? "text-[10.5px]" : "text-xs sm:text-[13px]"
              }`}
              style={{ color: appearance.mutedTextColor }}
            >
              {card.profile.designation}
            </p>
          )}

          {card.business.tagline && (
            <p
              className={`line-clamp-1 leading-snug ${
                compactPreview ? "mt-1 text-[9.5px]" : "mt-1.5 text-[11px]"
              }`}
              style={{ color: appearance.mutedTextColor, opacity: 0.86 }}
            >
              {card.business.tagline}
            </p>
          )}
        </div>
      </div>

      {/* Authentic printed bottom micro-imprint (no web UI buttons) */}
      <div
        aria-hidden
        className={`relative z-10 flex items-center justify-between gap-2 border-t tracking-[0.15em] uppercase ${
          compactPreview ? "mt-0.5 pt-1.5 text-[7.5px]" : "mt-1 pt-2 text-[9px]"
        }`}
        style={{ borderColor: appearance.innerBorderColor, color: appearance.mutedTextColor }}
      >
        <span className="truncate font-mono">/{card.slug}</span>
        <span
          className="max-w-[48%] truncate font-semibold"
          style={{ color: appearance.materialConfig.foilColor ?? appearance.accentColor }}
        >
          {compactPreview
            ? card.contact.address || initials(card.business.companyName || card.profile.fullName)
            : appearance.materialConfig.materialType.replace("-", " ")}
        </span>
      </div>
    </div>
  );
}
