"use client";

import { Download, Globe, Mail, MapPin, MessageCircle, Phone, QrCode } from "lucide-react";
import { toast } from "sonner";

import { SocialPlatformIcon } from "@/components/shared/social-icon";
import { TEMPLATE_FONTS } from "@/config/template-fonts";
import { mailtoHref, prettyUrl, telHref, toSafeWebUrl, whatsappHref } from "@/lib/safe-url";
import { downloadVCard } from "@/lib/vcard";
import type { BusinessCard, CardPublicView, TemplateDesignTokens } from "@/types";

import type { PhysicalCardAppearance } from "./materials";

export function PhysicalCardBackFace({
  card,
  tokens,
  appearance,
  interactive,
  qrDataUrl,
  compactPreview = false,
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  appearance: PhysicalCardAppearance;
  interactive: boolean;
  qrDataUrl: string | null;
  compactPreview?: boolean;
}) {
  const bodyFont = TEMPLATE_FONTS[tokens.bodyFont]?.family ?? TEMPLATE_FONTS.inter.family;
  const isTerminal = appearance.layoutVariant === "terminal-cli";

  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(
    card.contact.whatsapp,
    `Hi ${card.profile.fullName}, I connected via your Business Smart Card.`,
  );
  const mail = mailtoHref(card.contact.email);
  const web = toSafeWebUrl(card.contact.website);

  const safeSocials = card.socials
    .map((s) => ({ ...s, safeUrl: toSafeWebUrl(s.url) }))
    .filter((s): s is typeof s & { safeUrl: string } => Boolean(s.safeUrl))
    .slice(0, 4);

  function stopDrag(e: React.PointerEvent | React.MouseEvent) {
    e.stopPropagation();
  }

  function handleSaveVCard(e: React.MouseEvent) {
    e.stopPropagation();
    if (!interactive) {
      toast.info("Preview mode — open the public card to download the vCard.");
      return;
    }
    downloadVCard(card);
    toast.success(`Saved ${card.profile.fullName}.vcf`);
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        compactPreview ? "rounded-[16px] p-3 sm:p-3.5" : "rounded-[18px] p-4 sm:p-5"
      }`}
      style={{
        background: appearance.backBackground,
        fontFamily: isTerminal ? "ui-monospace, SFMono-Regular, Menlo, monospace" : bodyFont,
        color: appearance.textColor,
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: appearance.textureOverlay }}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute border ${
          compactPreview ? "inset-[5px] rounded-[11px]" : "inset-[7px] rounded-[13px]"
        }`}
        style={{ borderColor: appearance.innerBorderColor }}
      />

      <div
        className={`relative z-10 grid h-full items-center ${
          compactPreview
            ? "grid-cols-[72px_minmax(0,1fr)] gap-2.5"
            : "grid-cols-[106px_minmax(0,1fr)] gap-3 sm:grid-cols-[126px_minmax(0,1fr)] sm:gap-4"
        }`}
      >
        {/* Left: Scannable QR Code Plate + Save vCard Action */}
        <div className={`flex flex-col items-center justify-center ${compactPreview ? "gap-1" : "gap-2"}`}>
          <div
            className={`flex items-center justify-center rounded-xl border p-1 shadow-sm ${
              compactPreview ? "size-16 rounded-lg" : "size-24 p-1.5 sm:size-28"
            }`}
            style={{
              backgroundColor: appearance.qrPlateBg,
              borderColor: appearance.qrPlateBorder,
            }}
          >
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- generated PNG QR data URL
              <img
                src={qrDataUrl}
                alt={`Scan QR code for ${card.profile.fullName}`}
                draggable={false}
                className="h-full w-full rounded object-contain"
              />
            ) : (
              <QrCode
                className={compactPreview ? "size-10 text-slate-800" : "size-12 text-slate-800"}
                aria-label="QR code preview"
              />
            )}
          </div>
          {!compactPreview && (
            <button
              type="button"
              onPointerDown={stopDrag}
              onClick={handleSaveVCard}
              aria-label="Download vCard contact"
              className="inline-flex w-full items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-opacity hover:opacity-85"
              style={{
                borderColor: appearance.innerBorderColor,
                backgroundColor: `${appearance.accentColor}24`,
                color: appearance.textColor,
              }}
            >
              <Download className="size-3" /> Save vCard
            </button>
          )}
        </div>

        {/* Right: Validated Contact & Social Links */}
        <div
          className={`flex min-w-0 flex-col justify-center ${
            compactPreview ? "gap-1 text-[10px]" : "gap-1.5 text-[11px] sm:text-xs"
          }`}
        >
          <p
            className={`truncate font-semibold uppercase tracking-[0.14em] ${
              compactPreview ? "text-[9px]" : "text-[10px]"
            }`}
            style={{ color: appearance.accentColor }}
          >
            {card.business.companyName || card.profile.fullName}
          </p>

          {tel && (
            <a
              href={interactive ? tel : undefined}
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <Phone className="size-3 shrink-0" style={{ color: appearance.accentColor }} />
              <span className="truncate">{card.contact.phone}</span>
            </a>
          )}

          {!compactPreview && wa && (
            <a
              href={interactive ? wa : undefined}
              target={interactive ? "_blank" : undefined}
              rel="noopener noreferrer"
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <MessageCircle className="size-3 shrink-0 text-emerald-500" />
              <span className="truncate">WhatsApp · {card.contact.whatsapp}</span>
            </a>
          )}

          {mail && (
            <a
              href={interactive ? mail : undefined}
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <Mail className="size-3 shrink-0" style={{ color: appearance.accentColor }} />
              <span className="truncate">{card.contact.email}</span>
            </a>
          )}

          {web && (
            <a
              href={interactive ? web : undefined}
              target={interactive ? "_blank" : undefined}
              rel="noopener noreferrer"
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <Globe className="size-3 shrink-0" style={{ color: appearance.accentColor }} />
              <span className="truncate">{prettyUrl(card.contact.website)}</span>
            </a>
          )}

          {!compactPreview && card.contact.address && (
            <p className="flex min-w-0 items-start gap-1.5" style={{ color: appearance.mutedTextColor }}>
              <MapPin className="mt-0.5 size-3 shrink-0" style={{ color: appearance.accentColor }} />
              <span className="line-clamp-1">{card.contact.address}</span>
            </p>
          )}

          {safeSocials.length > 0 && (
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              {safeSocials.slice(0, compactPreview ? 3 : 4).map((s, idx) => (
                <a
                  key={`${s.platform}-${idx}`}
                  href={interactive ? s.safeUrl : undefined}
                  target={interactive ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onPointerDown={stopDrag}
                  onClick={stopDrag}
                  aria-label={`Open ${s.platform}`}
                  className={`inline-flex items-center justify-center rounded-md border transition-opacity hover:opacity-80 ${
                    compactPreview ? "size-5" : "size-6"
                  }`}
                  style={{
                    borderColor: appearance.innerBorderColor,
                    backgroundColor: `${appearance.accentColor}14`,
                  }}
                >
                  <SocialPlatformIcon platform={s.platform} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
