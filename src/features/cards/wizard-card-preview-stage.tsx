"use client";

import { LuAward as Award, LuBatteryFull as BatteryFull, LuBox as Box, LuCircleCheck as CheckCircle2, LuGlobe as Globe, LuLock as Lock, LuMonitor as Monitor, LuQrCode as QrCode, LuShieldCheck as ShieldCheck, LuSignal as Signal, LuSmartphone as Smartphone, LuWifi as Wifi } from "react-icons/lu";

import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { resolveTokens } from "@/features/templates/tokens";
import type { BusinessCard, TemplateDefinition } from "@/types";

export type PreviewDeviceMode = "mobile" | "desktop" | "3d";

export interface WizardCardPreviewStageProps {
  card: BusinessCard;
  template?: TemplateDefinition;
  device: PreviewDeviceMode;
  onDeviceChange: (device: PreviewDeviceMode) => void;
}

/**
 * Luxury hardware preview stage for Step 9 of card creation ("9. Preview your card"),
 * pairing photorealistic Titanium Mobile, Studio Browser Desktop, and 360-deg 3D Card modes.
 */
export function WizardCardPreviewStage({
  card,
  template,
  device,
  onDeviceChange,
}: WizardCardPreviewStageProps) {
  const tokens = template ? resolveTokens(template, card.theme) : null;
  const appearance =
    template && tokens ? resolvePhysicalCardAppearance(template.id, tokens, card.theme) : null;

  const visibleSections = card.sections.filter((s) => s.visible).length;

  return (
    <div data-testid="wizard-preview-stage" className="space-y-4">
      {/* Header & Luxury Hardware Mode Switcher */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-h3 font-heading text-[#101F3C] dark:text-foreground">
              9. Preview your card
            </h2>
            <span className="rounded-full border border-[#C69A43]/40 bg-[#FFF9F1] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#8A5A1A] dark:border-border dark:bg-secondary dark:text-gold-light">
              /v/{card.slug}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#81786D] dark:text-muted-foreground">
            Inspect how customers experience your physical 3D card and live profile across devices.
          </p>
        </div>

        <div
          role="group"
          aria-label="Preview mode"
          className="inline-flex w-fit rounded-full border border-[#E9DDCC] bg-[#F7F4ED] p-1 shadow-2xs dark:border-border dark:bg-subtle"
        >
          <button
            type="button"
            onClick={() => onDeviceChange("mobile")}
            aria-pressed={device === "mobile"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              device === "mobile"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-[#81786D] hover:text-[#101F3C] dark:text-muted-foreground dark:hover:text-foreground"
            }`}
          >
            <Smartphone className="size-3.5" /> Mobile
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange("desktop")}
            aria-pressed={device === "desktop"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              device === "desktop"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-[#81786D] hover:text-[#101F3C] dark:text-muted-foreground dark:hover:text-foreground"
            }`}
          >
            <Monitor className="size-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange("3d")}
            aria-pressed={device === "3d"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              device === "3d"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-[#81786D] hover:text-[#101F3C] dark:text-muted-foreground dark:hover:text-foreground"
            }`}
          >
            <Box className="size-3.5" /> 3D Card
          </button>
        </div>
      </div>

      {/* Studio Exhibition Stage */}
      <div className="rounded-[24px] border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EDE2D0] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:p-6 dark:border-border dark:from-subtle dark:to-background">
        {device === "mobile" && (
          <div
            data-testid="wizard-preview-mobile"
            className="grid items-center gap-6 lg:grid-cols-[minmax(0,410px)_1fr]"
          >
            {/* Photorealistic Brushed-Titanium Smartphone Frame */}
            <div className="relative mx-auto w-full max-w-[384px]">
              {/* Studio ambient ground shadow */}
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-3 left-1/2 h-6 w-[78%] -translate-x-1/2 rounded-[100%] bg-[#101F3C]/22 blur-md"
              />

              <div
                className="relative rounded-[44px] p-[9px] shadow-[0_28px_56px_-18px_rgba(16,31,60,0.42)]"
                style={{
                  background:
                    "linear-gradient(145deg, #4B5565 0%, #242B37 45%, #11151E 100%)",
                  boxShadow:
                    "0 28px 56px -18px rgba(16,31,60,0.42), inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.65)",
                }}
              >
                {/* Inner bezel + screen */}
                <div className="overflow-hidden rounded-[36px] border border-black/80 bg-[#0B101B]">
                  {/* Titanium Hardware Top Status & Dynamic Island */}
                  <div className="flex items-center justify-between bg-white px-5 pt-2.5 pb-1.5 text-[10px] font-semibold text-[#101F3C] dark:bg-card dark:text-foreground">
                    <span>9:41</span>
                    <div className="h-4 w-24 rounded-full bg-[#0D1119] shadow-inner" aria-hidden />
                    <div className="flex items-center gap-1 text-[#101F3C] dark:text-foreground">
                      <Signal className="size-2.5" />
                      <Wifi className="size-2.5" />
                      <BatteryFull className="size-3" />
                    </div>
                  </div>

                  {/* Mobile Safari / Chrome compact URL bar */}
                  <div className="flex items-center justify-center border-b border-[#E9DDCC]/80 bg-[#FAF6EE] px-4 py-1.5 dark:border-border dark:bg-secondary">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E9DDCC] bg-white px-2.5 py-0.5 text-[9.5px] font-medium text-[#101F3C] shadow-2xs dark:border-border dark:bg-card dark:text-foreground">
                      <Lock className="size-2.5 text-[#245B48]" />
                      businesssmartcard.in/v/{card.slug}
                    </span>
                  </div>

                  {/* Scrollable Phone Screen Body */}
                  <div className="max-h-[520px] overflow-y-auto bg-[#FBF9F4] dark:bg-background">
                    {/* Interactive 3D Physical Card inside Phone Hero */}
                    {template && (
                      <div className="border-b border-[#E9DDCC]/75 bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EDE2D0] px-3 pt-2.5 pb-2 dark:border-border dark:from-secondary/60 dark:to-background">
                        <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#81786D]">
                          <span>Physical 3D Card</span>
                          <span className="text-[#A97936]">Tap to Flip</span>
                        </div>
                        <Interactive3DTemplatePreview
                          template={template}
                          card={card}
                          showFinishBadge={false}
                          className="aspect-[16/10] rounded-xl bg-transparent"
                        />
                      </div>
                    )}

                    {/* Complete Live Profile Below */}
                    <BusinessCardRenderer
                      card={card}
                      template={template}
                      interactive={false}
                      compact
                    />
                  </div>

                  {/* Home indicator */}
                  <div className="flex justify-center bg-white py-2 dark:bg-card" aria-hidden>
                    <div className="h-1 w-24 rounded-full bg-[#101F3C]/20 dark:bg-white/25" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Mobile Publication & Identity Summary */}
            <div className="space-y-3 rounded-2xl border border-[#E9DDCC] bg-white/95 p-5 shadow-xs dark:border-border dark:bg-card">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C69A43]/40 bg-[#FFF9F1] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A5A1A] dark:bg-secondary dark:text-gold-light">
                <Award className="size-3 text-[#C69A43]" />
                Mobile Experience Ready
              </div>
              <h3 className="font-heading text-xl font-medium text-[#101F3C] dark:text-foreground">
                {card.profile.fullName || card.name}
              </h3>
              <p className="text-xs leading-relaxed text-[#81786D] dark:text-muted-foreground">
                Visitors opening your link via QR scan, NFC tap, or WhatsApp see your interactive 3D
                card alongside instant one-tap call, WhatsApp, vCard download, and enquiry actions.
              </p>

              <dl className="grid grid-cols-2 gap-2.5 pt-2 text-xs">
                <div className="rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/70 p-2.5 dark:border-border dark:bg-subtle">
                  <dt className="text-[10px] uppercase tracking-wider text-[#81786D]">Template</dt>
                  <dd className="mt-0.5 font-semibold text-[#101F3C] dark:text-foreground">
                    {template?.name ?? card.templateId}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/70 p-2.5 dark:border-border dark:bg-subtle">
                  <dt className="text-[10px] uppercase tracking-wider text-[#81786D]">Material</dt>
                  <dd className="mt-0.5 truncate font-semibold text-[#101F3C] dark:text-foreground">
                    {appearance?.finishLabel ?? "Standard Studio"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/70 p-2.5 dark:border-border dark:bg-subtle">
                  <dt className="text-[10px] uppercase tracking-wider text-[#81786D]">Visibility</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-[#101F3C] dark:text-foreground">
                    {card.visibility}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/70 p-2.5 dark:border-border dark:bg-subtle">
                  <dt className="text-[10px] uppercase tracking-wider text-[#81786D]">Active Blocks</dt>
                  <dd className="mt-0.5 font-semibold text-[#101F3C] dark:text-foreground">
                    {visibleSections} sections
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5 border-t border-[#E9DDCC]/80 pt-3 text-xs text-[#252525]/85 dark:border-border dark:text-muted-foreground">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-[#245B48]" />
                  <span>Permanent public URL with automatic vCard (.vcf) export</span>
                </p>
                <p className="flex items-center gap-2">
                  <QrCode className="size-3.5 text-[#C69A43]" />
                  <span>Dynamic QR &amp; NFC-compatible profile layout</span>
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 text-[#101F3C] dark:text-foreground" />
                  <span>Switch to Desktop or 3D Card above to inspect full details</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {device === "desktop" && (
          <div
            data-testid="wizard-preview-desktop"
            className="overflow-hidden rounded-2xl border border-[#E9DDCC] bg-white shadow-[0_24px_56px_-20px_rgba(16,31,60,0.22)] dark:border-border dark:bg-card"
          >
            {/* Realistic Studio Browser Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9DDCC] bg-[#FAF6EE] px-4 py-2.5 dark:border-border dark:bg-secondary">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="size-2.5 rounded-full bg-[#E16B5A]" />
                <span className="size-2.5 rounded-full bg-[#E5B84B]" />
                <span className="size-2.5 rounded-full bg-[#4EB869]" />
              </div>

              <div className="flex min-w-0 flex-1 items-center justify-center">
                <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-[#E9DDCC] bg-white px-3.5 py-1 text-[11px] font-medium text-[#101F3C] shadow-2xs dark:border-border dark:bg-card dark:text-foreground">
                  <Globe className="size-3 shrink-0 text-[#245B48]" />
                  <span className="truncate">https://businesssmartcard.in/v/{card.slug}</span>
                </span>
              </div>

              <span className="hidden rounded-full border border-[#C69A43]/40 bg-[#FFF9F1] px-2.5 py-0.5 text-[10px] font-semibold text-[#8A5A1A] sm:inline-block dark:bg-card dark:text-gold-light">
                {template?.name ?? "Custom Studio"}
              </span>
            </div>

            {/* Dual Studio Canvas: Side-by-Side 3D Card + Full Desktop Profile */}
            <div className="grid items-start gap-6 bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EDE2D0] p-4 sm:p-6 lg:grid-cols-[0.88fr_1.12fr] dark:from-subtle dark:to-background">
              <div className="rounded-2xl border border-[#E9DDCC] bg-white/90 p-4 shadow-xs dark:border-border dark:bg-card">
                <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#81786D]">
                  <span>Physical Identity</span>
                  <span className="text-[#A97936]">360° Studio</span>
                </div>
                <PhysicalBusinessCard3D
                  card={card}
                  template={template}
                  interactive={false}
                  compact
                />
              </div>

              <div className="max-h-[540px] overflow-y-auto rounded-2xl border border-[#E9DDCC] bg-white shadow-[0_18px_42px_-24px_rgba(16,31,60,0.2)] dark:border-border dark:bg-card">
                <BusinessCardRenderer
                  card={card}
                  template={template}
                  interactive={false}
                  compact={false}
                />
              </div>
            </div>
          </div>
        )}

        {device === "3d" && (
          <div
            data-testid="wizard-preview-3d"
            className="mx-auto max-w-xl rounded-2xl border border-[#E9DDCC] bg-white/90 p-5 shadow-xs dark:border-border dark:bg-card"
          >
            <PhysicalBusinessCard3D card={card} template={template} interactive={false} />
          </div>
        )}
      </div>
    </div>
  );
}
