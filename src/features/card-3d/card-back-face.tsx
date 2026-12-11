"use client";

import { LuDownload as Download, LuGlobe as Globe, LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone, LuQrCode as QrCode, LuWifi as Wifi } from "react-icons/lu";
import { toast } from "sonner";

import { CustomDesignFaceRenderer } from "@/features/custom-studio/custom-design-face-renderer";
import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { TEMPLATE_FONTS } from "@/config/template-fonts";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { directionsHref, mailtoHref, prettyUrl, telHref, toSafeWebUrl, whatsappHref } from "@/lib/safe-url";
import { buildWhatsAppContactMessage } from "@/lib/share";
import { downloadVCard } from "@/lib/vcard";
import type { BusinessCard, CardPublicView, TemplateDesignTokens } from "@/types";

import { TemplateBrandEmblem } from "./card-brand-emblem";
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
  const headingFont = TEMPLATE_FONTS[tokens.headingFont]?.family ?? bodyFont;
  const isTerminal = appearance.layoutVariant === "terminal-cli";
  const isAtelierCouture = appearance.layoutVariant === "atelier-couture";
  const isAuroraBlackGold = appearance.layoutVariant === "aurora-prism";
  const isEditorialGold = isAtelierCouture || isAuroraBlackGold;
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

  if (card.theme?.customDesign) {
    return (
      <CustomDesignFaceRenderer
        design={card.theme.customDesign}
        side="back"
        card={card}
        appearance={appearance}
        qrDataUrl={qrDataUrl}
        interactive={interactive}
        compactPreview={compactPreview}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        compactPreview ? "rounded-[16px] px-3 py-2.5 sm:px-3.5 sm:py-3" : "rounded-[18px] px-4 py-2.5 sm:px-6 sm:py-3.5"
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
          opacity: isEditorialGold ? 0.58 : 0.45,
        }}
      />

      {isEditorialGold && (
        <svg
          aria-hidden
          viewBox="0 0 420 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <rect
            x="10"
            y="10"
            width="400"
            height="240"
            rx="12"
            fill="none"
            stroke={appearance.innerBorderColor}
            strokeOpacity={0.55}
            strokeWidth="0.85"
          />
          <path
            d="M-6,232 C110,205 245,250 426,188"
            fill="none"
            stroke={foilOrAccent}
            strokeOpacity={isAuroraBlackGold ? 0.36 : 0.28}
            strokeWidth="0.95"
          />
          <path
            d="M-6,244 C122,220 260,254 426,202"
            fill="none"
            stroke={isAuroraBlackGold ? "#F1D58D" : "#E5CB91"}
            strokeOpacity={isAuroraBlackGold ? 0.28 : 0.48}
            strokeWidth="0.8"
          />
        </svg>
      )}

      {/* Top printed header row */}
      <div
        className={`relative z-10 flex items-center justify-between border-b ${
          compactPreview ? "pb-1" : "pb-1.5"
        }`}
        style={{ borderColor: appearance.innerBorderColor }}
      >
        <div className="flex min-w-0 items-center gap-2">
          {isEditorialGold && (
            <TemplateBrandEmblem
              variant={appearance.layoutVariant}
              color={foilOrAccent}
              size={compactPreview ? 15 : 19}
            />
          )}
          <p
            className={`truncate font-semibold uppercase tracking-[0.18em] ${
              compactPreview ? "text-[8.5px]" : "text-[10px]"
            }`}
            style={{
              fontFamily: isEditorialGold ? headingFont : undefined,
              color: foilOrAccent,
              textShadow: appearance.embossShadow,
            }}
          >
            {card.business.companyName || card.profile.fullName}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {isEditorialGold && !compactPreview && (
            <span className="hidden text-[8px] tracking-[0.18em] uppercase sm:inline" style={{ color: appearance.mutedTextColor }}>
              {appearance.badgeTag}
            </span>
          )}
          <Wifi
            className={`rotate-90 ${compactPreview ? "size-3" : "size-3.5"}`}
            style={{ color: foilOrAccent, opacity: 0.78 }}
          />
        </div>
      </div>

      {/* Main split body: Left Archival QR Plate + Right Direct Contact Matrix */}
      <div
        className={`relative z-10 my-auto grid items-center ${
          compactPreview
            ? "grid-cols-[68px_minmax(0,1fr)] gap-2.5 py-0.5"
            : "grid-cols-[84px_minmax(0,1fr)] gap-3 py-0.5 sm:grid-cols-[110px_minmax(0,1fr)] sm:gap-4 sm:py-1"
        }`}
      >
        {/* Left: Framed QR Plate + Save vCard Action */}
        <div className={`flex flex-col items-center justify-center ${compactPreview ? "gap-1" : "gap-1"}`}>
          <div
            className={`flex items-center justify-center rounded-xl border shadow-xs ${
              compactPreview ? "size-15 rounded-lg p-1" : "size-16 p-1 sm:size-21 sm:p-1.5"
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
                backgroundColor: isAtelierCouture && !appearance.isDark
                  ? "#FAF7F0"
                  : isAuroraBlackGold
                    ? "#191A1E"
                    : `${foilOrAccent}1E`,
                color: appearance.textColor,
              }}
            >
              <Download className="size-3" style={{ color: foilOrAccent }} />
              <span>{isEditorialGold ? "Save Contact" : "Save vCard"}</span>
            </button>
          )}
        </div>

        {/* Right: Validated Contact & Social Links */}
        <div
          className={`flex min-w-0 flex-col justify-center ${
            compactPreview ? "gap-0.5 text-[9.5px]" : "gap-1 text-[10.5px] sm:text-[11px]"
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
                    compactPreview ? "size-4.5" : "size-5.5"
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
