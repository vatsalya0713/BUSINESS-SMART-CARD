"use client";

import { LuBadgeCheck as BadgeCheck, LuBriefcase as Briefcase, LuBuilding2 as Building2, LuChevronRight as ChevronRight, LuDownload as Download, LuGlobe as Globe, LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone, LuQrCode as QrCode, LuShare2 as Share2, LuWifi as Wifi } from "react-icons/lu";

import { WhatsAppIcon } from "@/components/shared/social-icon";

import { resolveTokens } from "@/features/templates/tokens";
import { initials } from "@/lib/format";
import { isApprovedImageUrl } from "@/lib/validations/common.schema";
import { cn } from "@/lib/utils";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

export interface TitaniumSmartphonePreviewProps {
  card: BusinessCard | CardPublicView;
  template: TemplateDefinition;
  qrDataUrl?: string | null;
  prefersReducedMotion?: boolean;
  ultraPremium?: boolean;
  className?: string;
}

/**
 * Photorealistic brushed-titanium smartphone showcase displaying a complete,
 * proportionally scaled live digital business card tailored to the active template.
 */
export function TitaniumSmartphonePreview({
  card,
  template,
  qrDataUrl,
  prefersReducedMotion = false,
  ultraPremium = false,
  className,
}: TitaniumSmartphonePreviewProps) {
  const tokens = resolveTokens(template, card.theme);
  const safePhoto =
    card.profile.photoUrl && isApprovedImageUrl(card.profile.photoUrl)
      ? card.profile.photoUrl
      : undefined;

  const firstService = card.services?.[0]?.title ?? card.business.tagline ?? "Featured Services";
  const bannerGradient = ultraPremium
    ? "linear-gradient(135deg, #090B10 0%, #151A24 58%, #292012 100%)"
    : template.id === "noir-luxe"
      ? "linear-gradient(135deg, #1E2430 0%, #090C12 100%)"
      : template.id === "estate-prime"
        ? "linear-gradient(135deg, #101F3C 0%, #1F345C 60%, #172747 100%)"
        : template.id === "clinic-care"
          ? "linear-gradient(135deg, #0F766E 0%, #0D9488 55%, #115E59 100%)"
          : `linear-gradient(135deg, ${tokens.primaryColor} 0%, #101F3C 100%)`;

  return (
    <div
      data-testid="titanium-smartphone-preview"
      className={cn("relative mx-auto w-full max-w-[244px] select-none", className)}
    >
      {/* Studio Ground Contact Shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-3 left-1/2 h-5 w-[82%] -translate-x-1/2 rounded-[100%] bg-[#101F3C]/30 blur-md"
      />

      {/* Subtle 3D Studio Angle Wrapper */}
      <div
        style={
          prefersReducedMotion
            ? undefined
            : { transform: "perspective(1000px) rotateY(-6deg) rotateX(2deg)" }
        }
        className="relative"
      >
        {/* Left Edge Physical Side Buttons (Mute Switch + Volume Up / Down) */}
        <span
          aria-hidden
          className="absolute top-[64px] -left-[3px] h-3.5 w-[3px] rounded-l-sm bg-gradient-to-b from-[#CBD5E1] to-[#64748B]"
        />
        <span
          aria-hidden
          className="absolute top-[92px] -left-[3px] h-7 w-[3px] rounded-l-sm bg-gradient-to-b from-[#E2E8F0] to-[#64748B]"
        />
        <span
          aria-hidden
          className="absolute top-[128px] -left-[3px] h-7 w-[3px] rounded-l-sm bg-gradient-to-b from-[#E2E8F0] to-[#64748B]"
        />
        {/* Right Edge Power / Action Button */}
        <span
          aria-hidden
          className="absolute top-[104px] -right-[3px] h-10 w-[3px] rounded-r-sm bg-gradient-to-b from-[#E2E8F0] to-[#64748B]"
        />

        {/* Brushed Titanium Metallic Outer Frame */}
        <div
          className="rounded-[2.45rem] p-[3.5px] shadow-[0_26px_52px_-16px_rgba(16,31,60,0.45)]"
          style={{
            background:
              "linear-gradient(145deg, #F1F5F9 0%, #94A3B8 24%, #E2E8F0 52%, #475569 78%, #CBD5E1 100%)",
          }}
        >
          {/* Obsidian Inner Glass Bezel */}
          <div className="relative overflow-hidden rounded-[2.25rem] bg-[#0B0F17] p-[6px]">
            {/* Diagonal Display Glass Specular Sheen */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-30 opacity-20"
              style={{
                background:
                  "linear-gradient(125deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.08) 28%, transparent 50%)",
              }}
            />

            {/* Screen Viewport */}
            <div className="relative overflow-hidden rounded-[1.92rem] bg-[#FFFCF7] text-[#101F3C]">
              {/* Top Template Cover Banner + Status Bar + Dynamic Island */}
              <div
                className="relative px-3.5 pt-2 pb-7 text-white"
                style={{ background: bannerGradient }}
              >
                {/* iOS Status Bar */}
                <div className="relative flex items-center justify-between text-[9px] font-semibold tracking-tight text-white/95">
                  <span>9:41</span>
                  {/* Dynamic Island Pill */}
                  <div
                    aria-hidden
                    className="flex h-[14px] w-[58px] items-center justify-end rounded-full bg-[#07090E] px-1.5 shadow-inner"
                  >
                    <span className="size-1.5 rounded-full bg-[#1E293B] ring-1 ring-sky-400/40" />
                  </div>
                  <div className="flex items-center gap-1">
                    <Wifi className="size-2.5" />
                    <span className="inline-flex h-[8px] w-[14px] items-center rounded-[2px] border border-white/80 p-[1px]">
                      <span className="h-full w-[85%] rounded-[1px] bg-white" />
                    </span>
                  </div>
                </div>

                {/* Live Slug Chip */}
                <div className="mt-2 flex items-center justify-between gap-2 text-[8px]">
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-2 py-0.5 font-medium text-white/90">
                    Smart Identity
                  </span>
                  <span className="min-w-0 truncate font-mono text-[#E5C158]">/{card.slug}</span>
                </div>
              </div>

              {/* Overlapping Circular Avatar + Verified Check */}
              <div className="relative -mt-6 flex flex-col items-center px-3 text-center">
                <div className="relative">
                  {safePhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={safePhoto}
                      alt={card.profile.fullName}
                      className="size-13 rounded-full border-[2.5px] border-white object-cover shadow-md"
                    />
                  ) : (
                    <div
                      className="flex size-13 items-center justify-center rounded-full border-[2.5px] border-white text-sm font-bold text-white shadow-md"
                      style={{ background: bannerGradient }}
                    >
                      {initials(card.profile.fullName)}
                    </div>
                  )}
                  <BadgeCheck className="absolute -right-0.5 -bottom-0.5 size-4 rounded-full bg-white text-[#2563EB]" />
                </div>

                {/* Crisp Identity Lockup */}
                <h3 className="mt-1.5 max-w-full truncate font-serif text-[14px] leading-tight font-semibold text-[#101F3C]">
                  {card.profile.fullName}
                </h3>
                <p className="mt-0.5 max-w-full truncate text-[9.5px] font-medium text-[#64748B]">
                  {card.profile.designation}
                </p>
                <p
                  className="max-w-full truncate text-[9.5px] font-semibold"
                  style={{ color: "#A97936" }}
                >
                  {card.business.companyName}
                </p>
                {card.contact.address && (
                  <p className="mt-0.5 inline-flex max-w-full items-center justify-center gap-1 truncate text-[8px] text-[#64748B]">
                    <MapPin className="size-2.5 shrink-0 text-[#C69A43]" />
                    <span className="truncate">{card.contact.address}</span>
                  </p>
                )}

                {/* 4 Balanced Quick-Action Icon Buttons */}
                <div className="mt-2.5 grid w-full grid-cols-4 gap-1.5">
                  {[
                    { label: "Call", icon: Phone, bg: "bg-[#101F3C] text-white" },
                    { label: "WhatsApp", icon: WhatsAppIcon, bg: "bg-[#1E6F4E] text-white" },
                    { label: "Email", icon: Mail, bg: "bg-[#EFE6D6] text-[#101F3C]" },
                    { label: "Website", icon: Globe, bg: "bg-[#EFE6D6] text-[#101F3C]" },
                  ].map((action) => {
                    const Icon = action.icon;
                    return (
                      <div key={action.label} className="flex flex-col items-center gap-0.5">
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-full shadow-2xs",
                            action.bg,
                          )}
                        >
                          <Icon className="size-3" />
                        </span>
                        <span className="text-[7.5px] font-medium text-[#64748B]">
                          {action.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Metallic Champagne-Gold Primary Save Contact CTA */}
                <div
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full py-1.5 text-[9.5px] font-bold text-[#101F3C] shadow-xs"
                  style={{
                    background:
                      "linear-gradient(135deg, #EAD082 0%, #C69A43 60%, #B3832D 100%)",
                  }}
                >
                  <Download className="size-2.5" />
                  <span>Save Contact (vCard)</span>
                </div>

                {/* Compact Interactive Profile Rows */}
                <div className="mt-2.5 w-full space-y-1.5 text-left">
                  <div className="flex items-center justify-between rounded-lg border border-[#E9DDCC] bg-white px-2.5 py-1.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-[9px] font-semibold text-[#101F3C]">
                      <Building2 className="size-3 shrink-0 text-[#C69A43]" />
                      <span className="truncate">Company Profile</span>
                    </span>
                    <ChevronRight className="size-3 shrink-0 text-[#94A3B8]" />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#E9DDCC] bg-white px-2.5 py-1.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-[9px] font-semibold text-[#101F3C]">
                      <Briefcase className="size-3 shrink-0 text-[#C69A43]" />
                      <span className="truncate">{firstService}</span>
                    </span>
                    <ChevronRight className="size-3 shrink-0 text-[#94A3B8]" />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#E9DDCC] bg-white px-2.5 py-1.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-[9px] font-semibold text-[#101F3C]">
                      <Share2 className="size-3 shrink-0 text-[#C69A43]" />
                      <span>Share &amp; Smart QR</span>
                    </span>
                    {qrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrDataUrl}
                        alt=""
                        aria-hidden
                        className="size-4 rounded-[2px] border border-[#E9DDCC]"
                      />
                    ) : (
                      <QrCode className="size-3.5 text-[#101F3C]" />
                    )}
                  </div>
                </div>

                {/* iOS Home Indicator */}
                <div aria-hidden className="mt-2.5 mb-1.5 h-[3px] w-16 rounded-full bg-[#101F3C]/20" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
