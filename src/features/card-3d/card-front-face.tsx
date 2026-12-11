"use client";

import { LuWifi as Wifi } from "react-icons/lu";

import { CustomDesignFaceRenderer } from "@/features/custom-studio/custom-design-face-renderer";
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

    case "atelier-couture": {
      const ribbonStroke = foilColor ?? accentColor;
      const frameStroke = borderColor;
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Delicate couture double-hairline frame & corner miters */}
          <rect
            x="10"
            y="10"
            width="400"
            height="240"
            rx="12"
            fill="none"
            stroke={frameStroke}
            strokeOpacity={isDark ? 0.42 : 0.48}
            strokeWidth="0.85"
          />
          <path
            d="M18 26 V18 H26 M394 18 H402 V26 M18 234 V242 H26 M394 242 H402 V234"
            fill="none"
            stroke={ribbonStroke}
            strokeOpacity={isDark ? 0.55 : 0.48}
            strokeWidth="1.1"
          />
          {/* Flowing silk-ribbon filigree sweep */}
          <path
            d="M124,256 C214,226 276,174 418,186 L418,256 L124,256 Z"
            fill={ribbonStroke}
            fillOpacity={isDark ? 0.1 : 0.065}
          />
          <path
            d="M132,254 C216,220 282,174 416,184"
            fill="none"
            stroke={ribbonStroke}
            strokeOpacity={isDark ? 0.56 : 0.46}
            strokeWidth="1.1"
          />
          <path
            d="M158,256 C236,227 298,184 416,196"
            fill="none"
            stroke="#E5CB91"
            strokeOpacity={isDark ? 0.42 : 0.65}
            strokeWidth="0.95"
          />
          <path
            d="M196,256 C264,234 318,198 416,208"
            fill="none"
            stroke={ribbonStroke}
            strokeOpacity={isDark ? 0.28 : 0.24}
            strokeWidth="0.7"
          />
          <circle cx="384" cy="48" r="22" fill="none" stroke={ribbonStroke} strokeOpacity={0.1} strokeWidth="0.8" />
        </svg>
      );
    }

    case "aurora-prism": {
      const goldStroke = foilColor ?? accentColor;
      const fineBorder = borderColor;
      return (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Precision matte black & gold perimeter frame + angular corner accents */}
          <rect
            x="10"
            y="10"
            width="400"
            height="240"
            rx="12"
            fill="none"
            stroke={fineBorder}
            strokeOpacity={0.55}
            strokeWidth="0.9"
          />
          <path
            d="M18 27 V18 H27 M393 18 H402 V27 M18 233 V242 H27 M393 242 H402 V233"
            fill="none"
            stroke={goldStroke}
            strokeOpacity={0.68}
            strokeWidth="1.15"
          />
          {/* Subtle architectural angular facet + dual fine gold horizon waves */}
          <path
            d="M275,10 L410,92"
            fill="none"
            stroke={goldStroke}
            strokeOpacity={0.14}
            strokeWidth="0.85"
          />
          <path
            d="M116,256 C206,222 270,168 418,182 L418,256 L116,256 Z"
            fill={goldStroke}
            fillOpacity={0.07}
          />
          <path
            d="M128,256 C214,218 282,168 416,184"
            fill="none"
            stroke={goldStroke}
            strokeOpacity={0.56}
            strokeWidth="1.15"
          />
          <path
            d="M162,258 C240,226 300,180 416,196"
            fill="none"
            stroke="#F1D58D"
            strokeOpacity={0.34}
            strokeWidth="0.8"
          />
        </svg>
      );
    }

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
  const isAtelierCouture = appearance.layoutVariant === "atelier-couture";
  const isAuroraBlackGold = appearance.layoutVariant === "aurora-prism";
  const useEditorialHeader = isAtelierCouture || isAuroraBlackGold;
  const archetype = appearance.materialConfig.layoutArchetype;
  const isHeritageOrLuxury =
    archetype === "luxury-crest" || archetype === "heritage-letterpress";

  if (card.theme?.customDesign) {
    return (
      <CustomDesignFaceRenderer
        design={card.theme.customDesign}
        side="front"
        card={card}
        appearance={appearance}
        compactPreview={compactPreview}
      />
    );
  }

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
                  fontFamily: useEditorialHeader ? headingFont : undefined,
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
            style={
              isAtelierCouture
                ? {
                    borderColor: "#C6A46A",
                    boxShadow: "0 0 0 2px #FAF7F0, 0 0 0 3px rgba(177, 138, 74, 0.45), 0 6px 14px rgba(56, 39, 25, 0.12)",
                  }
                : isAuroraBlackGold
                  ? {
                      borderColor: "#C6A15A",
                      boxShadow: "0 0 0 2px #101114, 0 0 0 3px rgba(198, 161, 90, 0.5), 0 8px 18px rgba(0, 0, 0, 0.55)",
                    }
                  : { borderColor: appearance.materialConfig.foilColor ?? appearance.accentColor }
            }
          />
        ) : (
          surfaceMode === "standard" && (
            <div
              aria-hidden
              className={`flex shrink-0 items-center justify-center rounded-full border font-bold shadow-sm ${
                compactPreview ? "size-10 text-sm" : "size-13 text-base sm:size-14 sm:text-lg"
              }`}
              style={
                isAtelierCouture && !appearance.isDark
                  ? {
                      fontFamily: headingFont,
                      borderColor: "#B18A4A",
                      background: "linear-gradient(145deg, #FAF7F0 0%, #EFE2CD 100%)",
                      color: "#382719",
                      boxShadow:
                        "inset 0 1px 3px rgba(36, 26, 20, 0.1), 0 0 0 2px #FAF7F0, 0 0 0 3px rgba(198, 164, 106, 0.42)",
                    }
                  : isAuroraBlackGold
                    ? {
                        fontFamily: headingFont,
                        borderColor: "#C6A15A",
                        background: "linear-gradient(145deg, #191A1E 0%, #08090C 100%)",
                        color: "#F1D58D",
                        boxShadow:
                          "inset 0 1px 2px rgba(241, 213, 141, 0.16), 0 0 0 2px #101114, 0 0 0 3px rgba(159, 121, 61, 0.55)",
                      }
                    : {
                        borderColor: appearance.materialConfig.foilColor ?? appearance.accentColor,
                        background: `linear-gradient(135deg, ${appearance.accentColor}26 0%, ${appearance.accentColor}0D 100%)`,
                        color: appearance.materialConfig.foilColor ?? appearance.textColor,
                      }
              }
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
              className={`${
                useEditorialHeader && !compactPreview
                  ? isAtelierCouture
                    ? "line-clamp-2 italic"
                    : "line-clamp-2"
                  : "line-clamp-1"
              } leading-snug ${compactPreview ? "mt-1 text-[9.5px]" : "mt-1.5 text-[11px]"}`}
              style={{ color: appearance.mutedTextColor, opacity: 0.9 }}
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
          className="inline-flex max-w-[48%] items-center gap-1 truncate font-semibold"
          style={{ color: appearance.materialConfig.foilColor ?? appearance.accentColor }}
        >
          {useEditorialHeader || compactPreview
            ? card.contact.address || initials(card.business.companyName || card.profile.fullName)
            : appearance.materialConfig.materialType.replace("-", " ")}
          {useEditorialHeader && (
            <span aria-hidden className="inline-block size-1 rotate-45 bg-current opacity-80" />
          )}
        </span>
      </div>
    </div>
  );
}
