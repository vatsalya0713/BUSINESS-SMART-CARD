"use client";

import type { CSSProperties } from "react";
import {
  LuGlobe as Globe,
  LuMail as Mail,
  LuMapPin as MapPin,
  LuPhone as Phone,
  LuQrCode as QrCode,
  LuWifi as Wifi,
} from "react-icons/lu";

import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { TEMPLATE_FONTS } from "@/config/template-fonts";
import type { PhysicalCardAppearance } from "@/features/card-3d/materials";
import { initials } from "@/lib/format";
import { prettyUrl, telHref, toSafeWebUrl, whatsappHref, mailtoHref, directionsHref } from "@/lib/safe-url";
import { buildWhatsAppContactMessage } from "@/lib/share";
import { isApprovedImageUrl } from "@/lib/validations/common.schema";
import { isSafeCustomHref, isSafeStudioAssetUrl } from "@/lib/validations/custom-studio.schema";
import { cn } from "@/lib/utils";
import type { BusinessCard, CardPublicView } from "@/types";
import type { CardDesignDocument, CardDesignElement } from "@/types/custom-studio";

function resolveBoundValue(
  el: CardDesignElement,
  card?: BusinessCard | CardPublicView,
): string {
  if (!card) {
    if (el.label) return el.label;
    switch (el.binding) {
      case "fullName":
        return "Full Name";
      case "designation":
        return "Designation";
      case "companyName":
        return "Company Name";
      case "tagline":
        return "Brand tagline & mission";
      case "phone":
        return "+91 98000 00000";
      case "whatsapp":
        return "WhatsApp";
      case "email":
        return "hello@studio.in";
      case "website":
        return "studio.in";
      case "address":
        return "Mumbai, India";
      case "slug":
        return "/your-card";
      default:
        return "";
    }
  }

  switch (el.binding) {
    case "fullName":
      return card.profile.fullName || el.label || "";
    case "designation":
      return card.profile.designation || el.label || "";
    case "companyName":
      return card.business.companyName || el.label || "";
    case "tagline":
      return card.business.tagline || el.label || "";
    case "phone":
      return card.contact.phone || "";
    case "whatsapp":
      return card.contact.whatsapp ? `WhatsApp · ${card.contact.whatsapp}` : "";
    case "email":
      return card.contact.email || "";
    case "website":
      return card.contact.website ? prettyUrl(card.contact.website) : "";
    case "address":
      return card.contact.address || "";
    case "slug":
      return card.slug ? `/${card.slug}` : el.label || "";
    default:
      return el.label ?? "";
  }
}

export function CustomDesignFaceRenderer({
  design,
  side,
  card,
  appearance,
  qrDataUrl,
  interactive = false,
  compactPreview = false,
  selectedElementId,
  onSelectElement,
  onElementPointerDown,
  className,
}: {
  design: CardDesignDocument;
  side: "front" | "back";
  card?: BusinessCard | CardPublicView;
  appearance?: PhysicalCardAppearance;
  qrDataUrl?: string | null;
  interactive?: boolean;
  compactPreview?: boolean;
  selectedElementId?: string | null;
  onSelectElement?: (id: string) => void;
  onElementPointerDown?: (e: React.PointerEvent<HTMLDivElement>, el: CardDesignElement) => void;
  className?: string;
}) {
  const sideCfg = side === "front" ? design.front : design.back;
  const headingFont =
    TEMPLATE_FONTS[design.typography.heading]?.family ?? TEMPLATE_FONTS.cormorant.family;
  const bodyFont =
    TEMPLATE_FONTS[design.typography.body]?.family ?? TEMPLATE_FONTS.manrope.family;
  const monoFont = TEMPLATE_FONTS.mono.family;

  const sorted = [...sideCfg.elements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const bgGradient = sideCfg.backgroundSecondary
    ? `linear-gradient(145deg, ${sideCfg.backgroundSecondary} 0%, ${sideCfg.background} 100%)`
    : sideCfg.background;

  const scaleFactor = compactPreview ? 0.72 : 1;

  return (
    <div
      data-custom-design="true"
      data-custom-side={side}
      className={cn("relative h-full w-full overflow-hidden select-none", className)}
      style={{
        background: bgGradient,
        color: design.theme.text,
        fontFamily: bodyFont,
        borderRadius: `${Math.max(6, Math.min(28, design.physical.cornerRadius))}px`,
      }}
      onClick={() => {
        if (onSelectElement) onSelectElement("");
      }}
    >
      {/* Micro-grain material overlay when rendered inside 3D stage */}
      {appearance && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `${appearance.microTextureUrl}, ${appearance.textureOverlay}`,
            backgroundRepeat: "repeat, no-repeat",
            opacity: 0.48,
          }}
        />
      )}

      {sorted.map((el) => {
        const isSelected = Boolean(selectedElementId && selectedElementId === el.id);
        const fontFamily =
          el.style.fontFamily === "heading"
            ? headingFont
            : el.style.fontFamily === "mono"
              ? monoFont
              : bodyFont;

        const baseStyle: CSSProperties = {
          position: "absolute",
          left: `${el.x}%`,
          top: `${el.y}%`,
          width: `${el.width}%`,
          height: `${el.height}%`,
          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
          opacity: el.opacity,
          zIndex: el.zIndex,
          fontFamily,
          color: el.style.color ?? design.theme.text,
          fontSize: el.style.fontSize ? `${Math.max(7, el.style.fontSize * scaleFactor)}px` : undefined,
          fontWeight: el.style.fontWeight,
          textAlign: el.style.textAlign ?? "left",
          letterSpacing:
            el.style.letterSpacing !== undefined ? `${el.style.letterSpacing}em` : undefined,
          textTransform: el.style.uppercase ? "uppercase" : undefined,
        };

        const renderInner = () => {
          if (el.type === "shape") {
            const shapeKind = el.style.shapeKind ?? "rectangle";
            if (shapeKind === "diamond") {
              return (
                <div
                  className="h-full w-full rotate-45"
                  style={{
                    backgroundColor: el.style.backgroundColor ?? "transparent",
                    border: `${el.style.borderWidth ?? 1}px solid ${el.style.borderColor ?? design.theme.border}`,
                  }}
                />
              );
            }
            if (shapeKind === "wave") {
              return (
                <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
                  <path
                    d="M0 45 C65 15 135 55 200 18"
                    fill="none"
                    stroke={el.style.borderColor ?? el.style.color ?? design.theme.primary}
                    strokeWidth="1.5"
                  />
                </svg>
              );
            }
            return (
              <div
                className="h-full w-full"
                style={{
                  backgroundColor: el.style.backgroundColor ?? "transparent",
                  border:
                    (el.style.borderWidth ?? 0) > 0
                      ? `${el.style.borderWidth}px solid ${el.style.borderColor ?? design.theme.border}`
                      : undefined,
                  borderRadius:
                    shapeKind === "circle" ? "9999px" : `${el.style.borderRadius ?? 8}px`,
                }}
              />
            );
          }

          if (el.type === "divider") {
            return (
              <div
                className="h-full w-full min-h-[1px]"
                style={{ backgroundColor: el.style.backgroundColor ?? el.style.color ?? design.theme.border }}
              />
            );
          }

          if (el.type === "nfc_icon") {
            return (
              <div className="flex h-full w-full items-center justify-end">
                <Wifi
                  className="rotate-90"
                  style={{
                    width: compactPreview ? 13 : 16,
                    height: compactPreview ? 13 : 16,
                    color: el.style.color ?? design.theme.primary,
                  }}
                />
              </div>
            );
          }

          if (el.type === "company_logo" || el.type === "profile_image" || el.type === "monogram") {
            const boundLogo =
              el.binding === "logo"
                ? card?.business.logoUrl
                : el.binding === "photo"
                  ? card?.profile.photoUrl
                  : undefined;
            const imgUrl = [boundLogo, el.assetUrl].find(
              (candidate) => candidate && isApprovedImageUrl(candidate) && isSafeStudioAssetUrl(candidate),
            );
            const fallbackInitials =
              el.type === "company_logo"
                ? initials(card?.business.companyName || design.designName)
                : initials(card?.profile.fullName || design.designName);

            return (
              <div
                className="flex h-full w-full items-center justify-center overflow-hidden font-bold"
                style={{
                  backgroundColor: el.style.backgroundColor ?? design.theme.surface,
                  border: `${el.style.borderWidth ?? 1}px solid ${el.style.borderColor ?? design.theme.border}`,
                  borderRadius: el.type === "company_logo" ? `${el.style.borderRadius ?? 8}px` : "9999px",
                  color: el.style.color ?? design.theme.primary,
                  fontFamily: headingFont,
                  fontSize: compactPreview ? "11px" : "15px",
                }}
              >
                {imgUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- verified HTTPS/local asset
                  <img
                    src={imgUrl}
                    alt={el.label || "Brand visual"}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  fallbackInitials || "BS"
                )}
              </div>
            );
          }

          if (el.type === "qr_code") {
            return (
              <div
                className="flex h-full w-full items-center justify-center p-1"
                style={{
                  backgroundColor: el.style.backgroundColor ?? "#FFFFFF",
                  border: `${el.style.borderWidth ?? 1}px solid ${el.style.borderColor ?? design.theme.border}`,
                  borderRadius: `${el.style.borderRadius ?? 10}px`,
                }}
              >
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- QR PNG data URL
                  <img
                    src={qrDataUrl}
                    alt={`Scan QR code for ${card?.profile.fullName || design.designName}`}
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <QrCode className="h-[72%] w-[72%] text-slate-900" aria-label="QR code preview" />
                )}
              </div>
            );
          }

          if (el.type === "social_icons") {
            const safeSocials = (card?.socials ?? [])
              .map((s) => ({ ...s, safeUrl: toSafeWebUrl(s.url) }))
              .filter((s): s is typeof s & { safeUrl: string } => Boolean(s.safeUrl))
              .slice(0, 4);

            return (
              <div className="flex h-full w-full items-center gap-1.5">
                {safeSocials.length > 0 ? (
                  safeSocials.map((s, idx) => (
                    <a
                      key={`${s.platform}-${idx}`}
                      href={interactive ? s.safeUrl : undefined}
                      target={interactive ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={(ev) => ev.stopPropagation()}
                      aria-label={`Open ${s.platform}`}
                      className="inline-flex size-5 items-center justify-center rounded border"
                      style={{
                        borderColor: el.style.borderColor ?? design.theme.border,
                        color: el.style.color ?? design.theme.primary,
                      }}
                    >
                      <SocialPlatformIcon platform={s.platform} />
                    </a>
                  ))
                ) : (
                  <div className="flex items-center gap-1.5 opacity-80">
                    {(["linkedin", "instagram", "website"] as const).map((plat) => (
                      <span
                        key={plat}
                        className="inline-flex size-5 items-center justify-center rounded border"
                        style={{
                          borderColor: el.style.borderColor ?? design.theme.border,
                          color: el.style.color ?? design.theme.primary,
                        }}
                      >
                        <SocialPlatformIcon platform={plat} />
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (
            el.type === "phone" ||
            el.type === "whatsapp" ||
            el.type === "email" ||
            el.type === "website" ||
            el.type === "address"
          ) {
            const value = resolveBoundValue(el, card);
            if (card && !value) return null;
            const iconColor = design.theme.primary;
            const href =
              interactive && card
                ? el.type === "phone"
                  ? telHref(card.contact.phone)
                  : el.type === "whatsapp"
                    ? whatsappHref(card.contact.whatsapp, buildWhatsAppContactMessage(card.profile.fullName))
                    : el.type === "email"
                      ? mailtoHref(card.contact.email)
                      : el.type === "website"
                        ? toSafeWebUrl(card.contact.website)
                        : directionsHref(card.contact.mapQuery || card.contact.address)
                : undefined;

            const icon =
              el.type === "phone" ? (
                <Phone className="size-3 shrink-0" style={{ color: iconColor }} />
              ) : el.type === "whatsapp" ? (
                <WhatsAppIcon className="size-3 shrink-0 text-emerald-500" />
              ) : el.type === "email" ? (
                <Mail className="size-3 shrink-0" style={{ color: iconColor }} />
              ) : el.type === "website" ? (
                <Globe className="size-3 shrink-0" style={{ color: iconColor }} />
              ) : (
                <MapPin className="size-3 shrink-0" style={{ color: iconColor }} />
              );

            const content = (
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate leading-tight">
                {icon}
                <span className="truncate">{value}</span>
              </span>
            );

            return href ? (
              <a
                href={href}
                target={el.type === "phone" || el.type === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={(ev) => ev.stopPropagation()}
                className="flex h-full w-full items-center hover:underline"
              >
                {content}
              </a>
            ) : (
              <div className="flex h-full w-full items-center">{content}</div>
            );
          }

          if (el.type === "custom_link") {
            const text = resolveBoundValue(el, card) || "Visit Link";
            const safeHref = el.href && isSafeCustomHref(el.href) ? el.href : undefined;
            return safeHref && interactive ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={(ev) => ev.stopPropagation()}
                className="inline-flex h-full w-full items-center truncate underline-offset-2 hover:underline"
              >
                {text}
              </a>
            ) : (
              <div className="flex h-full w-full items-center truncate">{text}</div>
            );
          }

          // heading / subheading / text / slug_badge
          const display = resolveBoundValue(el, card);
          if (card && el.binding && !display) return null;
          return (
            <div className="flex h-full w-full items-center leading-tight">
              <span className="w-full truncate">{display}</span>
            </div>
          );
        };

        return (
          <div
            key={el.id}
            data-studio-element-id={el.id}
            style={baseStyle}
            onPointerDown={
              onElementPointerDown
                ? (ev) => {
                    ev.stopPropagation();
                    onElementPointerDown(ev, el);
                  }
                : undefined
            }
            onClick={
              onSelectElement
                ? (ev) => {
                    ev.stopPropagation();
                    onSelectElement(el.id);
                  }
                : undefined
            }
            className={cn(
              onSelectElement ? "cursor-move" : "pointer-events-auto",
              isSelected ? "ring-2 ring-[#C69A43] ring-offset-1 ring-offset-transparent" : "",
            )}
          >
            {renderInner()}
          </div>
        );
      })}
    </div>
  );
}
