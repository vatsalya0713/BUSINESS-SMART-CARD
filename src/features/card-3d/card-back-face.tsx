"use client";

import { LuDownload as Download, LuGlobe as Globe, LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone, LuQrCode as QrCode, LuWifi as Wifi } from "react-icons/lu";
import { toast } from "sonner";

import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { TEMPLATE_FONTS } from "@/config/template-fonts";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { directionsHref, mailtoHref, prettyUrl, telHref, toSafeWebUrl, whatsappHref } from "@/lib/safe-url";
import { buildWhatsAppContactMessage } from "@/lib/share";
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
  const foilOrAccent = appearance.materialConfig.foilColor ?? appearance.accentColor;
  const publicUrl = usePublicCardUrl(card.slug);

  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(
    card.contact.whatsapp,
    buildWhatsAppContactMessage(card.profile.fullName),
  );
  const mail = mailtoHref(card.contact.email);
  const web = toSafeWebUrl(card.contact.website);
  const maps = directionsHref(card.contact.mapQuery || card.contact.address);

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
    downloadVCard(card, publicUrl);
    toast.success(`Saved ${card.profile.fullName}.vcf`);
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        compactPreview ? "rounded-[16px] p-3 sm:p-3.5" : "rounded-[18px] px-4 py-3 sm:px-7 sm:py-5"
      }`}
      style={{
        background: appearance.backBackground,
        fontFamily: isTerminal ? "ui-monospace, SFMono-Regular, Menlo, monospace" : bodyFont,
        color: appearance.textColor,
      }}
    >
      {/* Subtle stationery micro-grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `${appearance.microTextureUrl}, ${appearance.textureOverlay}`,
          backgroundRepeat: "repeat, no-repeat",
          opacity: 0.45,
        }}
      />

      {/* Top printed header row */}
      <div
        className={`relative z-10 flex items-center justify-between border-b ${
          compactPreview ? "pb-1.5" : "pb-2"
        }`}
        style={{ borderColor: appearance.innerBorderColor }}
      >
        <div className="min-w-0">
          <p
            className={`truncate font-semibold uppercase tracking-[0.18em] ${
              compactPreview ? "text-[8.5px]" : "text-[10px]"
            }`}
            style={{ color: foilOrAccent, textShadow: appearance.embossShadow }}
          >
            {card.business.companyName || card.profile.fullName}
          </p>
        </div>
        <Wifi
          className={`rotate-90 ${compactPreview ? "size-3" : "size-3.5"}`}
          style={{ color: foilOrAccent, opacity: 0.78 }}
        />
      </div>

      {/* Main split body: Left Archival QR Plate + Right Direct Contact Matrix */}
      <div
        className={`relative z-10 my-auto grid items-center ${
          compactPreview
            ? "grid-cols-[72px_minmax(0,1fr)] gap-2.5 py-1"
            : "grid-cols-[88px_minmax(0,1fr)] gap-3 py-1 sm:grid-cols-[118px_minmax(0,1fr)] sm:gap-5 sm:py-1.5"
        }`}
      >
        {/* Left: Framed QR Plate + Save vCard Action */}
        <div className={`flex flex-col items-center justify-center ${compactPreview ? "gap-1" : "gap-1 sm:gap-1.5"}`}>
          <div
            className={`flex items-center justify-center rounded-xl border shadow-xs ${
              compactPreview ? "size-16 rounded-lg p-1" : "size-18 p-1 sm:size-24 sm:p-1.5"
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
          <span
            aria-hidden
            className={`font-semibold uppercase tracking-[0.18em] ${
              compactPreview ? "text-[6.5px]" : "text-[8px]"
            }`}
            style={{ color: appearance.mutedTextColor }}
          >
            Scan to Connect
          </span>
          {!compactPreview && (
            <button
              type="button"
              onPointerDown={stopDrag}
              onClick={handleSaveVCard}
              aria-label="Download vCard contact"
              className="inline-flex w-full items-center justify-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-semibold transition-opacity hover:opacity-85 sm:px-2 sm:py-1 sm:text-[10.5px]"
              style={{
                borderColor: appearance.innerBorderColor,
                backgroundColor: `${foilOrAccent}1E`,
                color: appearance.textColor,
              }}
            >
              <Download className="size-3" style={{ color: foilOrAccent }} /> Save vCard
            </button>
          )}
        </div>

        {/* Right: Validated Contact & Social Links */}
        <div
          className={`flex min-w-0 flex-col justify-center ${
            compactPreview ? "gap-1 text-[10px]" : "gap-1.5 text-[11px] sm:text-xs"
          }`}
        >
          {tel && (
            <a
              href={interactive ? tel : undefined}
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <Phone className="size-3 shrink-0" style={{ color: foilOrAccent }} />
              <span className="truncate">{card.contact.phone}</span>
            </a>
          )}

          {wa && (
            <a
              href={interactive ? wa : undefined}
              target={interactive ? "_blank" : undefined}
              rel="noopener noreferrer"
              onPointerDown={stopDrag}
              onClick={stopDrag}
              className="flex min-w-0 items-center gap-1.5 hover:underline"
            >
              <WhatsAppIcon className="size-3 shrink-0 text-emerald-500" />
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
              <Mail className="size-3 shrink-0" style={{ color: foilOrAccent }} />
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
              <Globe className="size-3 shrink-0" style={{ color: foilOrAccent }} />
              <span className="truncate">{prettyUrl(card.contact.website)}</span>
            </a>
          )}

          {!compactPreview && card.contact.address && (
            maps && interactive ? (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={stopDrag}
                onClick={stopDrag}
                className="flex min-w-0 items-start gap-1.5 hover:underline"
                style={{ color: appearance.mutedTextColor }}
              >
                <MapPin className="mt-0.5 size-3 shrink-0" style={{ color: foilOrAccent }} />
                <span className="line-clamp-1">{card.contact.address}</span>
              </a>
            ) : (
              <p className="flex min-w-0 items-start gap-1.5" style={{ color: appearance.mutedTextColor }}>
                <MapPin className="mt-0.5 size-3 shrink-0" style={{ color: foilOrAccent }} />
                <span className="line-clamp-1">{card.contact.address}</span>
              </p>
            )
          )}

          {safeSocials.length > 0 && (
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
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
                    backgroundColor: `${foilOrAccent}16`,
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
