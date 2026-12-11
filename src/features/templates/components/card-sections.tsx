"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuCheck as Check, LuClock as Clock, LuCopy as Copy, LuDownload as Download, LuExternalLink as ExternalLink, LuGlobe as Globe, LuMail as Mail, LuMapPin as MapPin, LuNavigation as Navigation, LuPhone as Phone, LuSend as Send, LuShare2 as Share2, LuStar as Star } from "react-icons/lu";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { initials } from "@/lib/format";
import { directionsHref, mailtoHref, prettyUrl, telHref, toSafeWebUrl, whatsappHref } from "@/lib/safe-url";
import { buildWhatsAppShareMessage } from "@/lib/share";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { optionalEmailSchema, optionalPhoneSchema } from "@/lib/validation";
import { downloadVCard } from "@/lib/vcard";
import { services } from "@/services";
import type {
  BusinessCard,
  CardPublicView,
  CardSectionConfig,
  CardSectionType,
  TemplateDesignTokens,
  Weekday,
} from "@/types";

import { CardShareDialog } from "./card-share-dialog";
import { actionButtonStyle, cardSurfaceStyle, headingStyleFromTokens, RADIUS_MAP } from "./token-styles";

const DAY_LABEL: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const SECTION_DEFAULT_TITLE: Record<CardSectionType, string> = {
  about: "About",
  contact: "Contact Details",
  social: "Connect Online",
  services: "Services",
  products: "Featured Offerings",
  gallery: "Gallery",
  portfolio: "Selected Work",
  testimonials: "Client Reviews",
  location: "Location",
  hours: "Working Hours",
  enquiry: "Send an Enquiry",
};

export function CardAvatar({
  card,
  tokens,
  size = 84,
  className = "",
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  size?: number;
  className?: string;
}) {
  const hasPhoto = Boolean(card.profile.photoUrl);
  return (
    <div
      className={`relative shrink-0 overflow-hidden font-semibold ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: tokens.radius === "none" ? "0px" : "9999px",
        border: `2.5px solid ${tokens.surfaceColor}`,
        background: hasPhoto
          ? tokens.surfaceColor
          : `linear-gradient(145deg, ${tokens.primaryColor} 0%, color-mix(in oklab, ${tokens.accentColor} 58%, #0F172A) 100%)`,
        color: "#FFFFFF",
        boxShadow:
          "0 12px 26px -10px rgb(15 23 42 / 0.35), 0 0 0 1px color-mix(in oklab, #ffffff 35%, transparent) inset",
      }}
    >
      {hasPhoto && card.profile.photoUrl ? (
        <Image src={card.profile.photoUrl} alt={card.profile.fullName} fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span
          className="flex size-full items-center justify-center text-xl font-semibold tracking-wider"
          style={{
            fontFamily: headingStyleFromTokens(tokens).fontFamily,
            textShadow: "0 1px 2px rgba(0,0,0,0.3)",
          }}
        >
          {initials(card.profile.fullName)}
        </span>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- Action Strip */
export function CardActionStrip({
  card,
  tokens,
  interactive = true,
  compact = false,
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  interactive?: boolean;
  compact?: boolean;
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(card.contact.whatsapp, `Hi ${card.profile.fullName}, I found your Business Smart Card.`);
  const mail = mailtoHref(card.contact.email, `Enquiry for ${card.business.companyName}`);
  const web = toSafeWebUrl(card.contact.website);
  const url = usePublicCardUrl(card.slug);

  const handleSave = () => {
    if (!interactive) return;
    downloadVCard(card, url);
    toast.success("Contact card (.vcf) downloaded");
  };

  const handleCopy = async () => {
    if (!interactive) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Profile URL copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy URL");
    }
  };

  const handleShare = async () => {
    if (!interactive) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${card.profile.fullName} | Digital Business Card`,
          text: buildWhatsAppShareMessage(card.profile.fullName, url),
          url,
        });
        return;
      } catch {
        // user cancelled or unsupported — fall through to dialog
      }
    }
    setShareOpen(true);
  };

  return (
    <div className="space-y-2.5">
      <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {tel && (
          <a
            href={interactive ? tel : undefined}
            onClick={!interactive ? (e) => e.preventDefault() : undefined}
            style={{
              ...actionButtonStyle(tokens, true),
              boxShadow: "0 8px 18px -10px rgb(15 23 42 / 0.45), inset 0 1px 0 rgba(255,255,255,0.18)",
            }}
            className="flex min-h-11 items-center justify-center gap-2 px-3 text-xs font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-white/15">
              <Phone className="size-3" />
            </span>
            Call
          </a>
        )}
        {wa && (
          <a
            href={interactive ? wa : undefined}
            target={interactive ? "_blank" : undefined}
            rel="noopener noreferrer"
            onClick={!interactive ? (e) => e.preventDefault() : undefined}
            style={{
              ...actionButtonStyle(tokens, false),
              boxShadow: "0 4px 12px -8px rgb(15 23 42 / 0.18)",
            }}
            className="flex min-h-11 items-center justify-center gap-2 px-3 text-xs font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600">
              <WhatsAppIcon className="size-3" />
            </span>
            WhatsApp
          </a>
        )}
        {mail && (
          <a
            href={interactive ? mail : undefined}
            onClick={!interactive ? (e) => e.preventDefault() : undefined}
            style={{
              ...actionButtonStyle(tokens, false),
              boxShadow: "0 4px 12px -8px rgb(15 23 42 / 0.18)",
            }}
            className="flex min-h-11 items-center justify-center gap-2 px-3 text-xs font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span
              className="flex size-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: `color-mix(in oklab, ${tokens.primaryColor} 12%, transparent)`,
                color: tokens.primaryColor,
              }}
            >
              <Mail className="size-3" />
            </span>
            Email
          </a>
        )}
        {web && (
          <a
            href={interactive ? web : undefined}
            target={interactive ? "_blank" : undefined}
            rel="noopener noreferrer"
            onClick={!interactive ? (e) => e.preventDefault() : undefined}
            style={{
              ...actionButtonStyle(tokens, false),
              boxShadow: "0 4px 12px -8px rgb(15 23 42 / 0.18)",
            }}
            className="flex min-h-11 items-center justify-center gap-2 px-3 text-xs font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span
              className="flex size-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: `color-mix(in oklab, ${tokens.accentColor} 14%, transparent)`,
                color: tokens.accentColor,
              }}
            >
              <Globe className="size-3" />
            </span>
            Website
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          style={{
            ...actionButtonStyle(tokens, true),
            boxShadow: "0 10px 22px -12px rgb(15 23 42 / 0.48), inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 px-4 text-xs font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
        >
          <Download className="size-3.5" /> Save Contact
        </button>
        <button
          type="button"
          onClick={handleCopy}
          style={actionButtonStyle(tokens, false)}
          aria-label="Copy profile URL"
          className="flex min-h-11 items-center justify-center gap-1.5 px-3 text-xs font-medium shadow-2xs transition hover:opacity-85"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          style={actionButtonStyle(tokens, false)}
          aria-label="Share card"
          className="flex min-h-11 items-center justify-center gap-1.5 px-3 text-xs font-medium shadow-2xs transition hover:opacity-85"
        >
          <Share2 className="size-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>

      {interactive && (
        <CardShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          slug={card.slug}
          cardTitle={card.profile.fullName}
          ownerName={card.profile.fullName}
        />
      )}
    </div>
  );
}

/* ----------------------------------------------------------- Enquiry Form */
const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name"),
  email: optionalEmailSchema,
  phone: optionalPhoneSchema,
  company: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(140).optional(),
  preferredContactMethod: z.enum(["phone", "whatsapp", "email"]).optional(),
  message: z.string().trim().min(5, "Please write a brief message").max(1000),
  consent: z.boolean().refine((v) => v === true, "Please consent before submitting your enquiry"),
  websiteHoneypot: z.string().optional(),
});

type EnquiryValues = z.infer<typeof enquirySchema>;

const noopSubscribe = () => () => {};

function detectLeadSourceFromLocation(): "public_website" | "qr_code" | "referral" | "other" {
  if (typeof window === "undefined") return "public_website";
  const params = new URLSearchParams(window.location.search);
  const src = (params.get("source") ?? params.get("src") ?? params.get("utm_source") ?? "").toLowerCase();
  if (src === "qr" || src === "qr_code") return "qr_code";
  if (src === "ref" || src === "referral") return "referral";
  if (src && src !== "web" && src !== "website") return "other";
  return "public_website";
}

function EnquirySection({ card, tokens, interactive }: { card: BusinessCard | CardPublicView; tokens: TemplateDesignTokens; interactive: boolean }) {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [submitted, setSubmitted] = useState(false);
  const isSupabase = isSupabaseProviderEnabled();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      subject: "",
      preferredContactMethod: "phone",
      message: "",
      consent: true,
      websiteHoneypot: "",
    },
  });

  const onSubmit = async (values: EnquiryValues) => {
    if (!interactive) {
      toast.info("Preview mode — open the public card to submit enquiries.");
      return;
    }
    const res = await services.enquiries.submit({
      cardSlug: card.slug,
      name: values.name,
      email: values.email,
      phone: values.phone,
      company: values.company,
      subject: values.subject,
      preferredContactMethod: values.preferredContactMethod,
      message: values.message,
      consent: values.consent,
      source: detectLeadSourceFromLocation(),
      websiteHoneypot: values.websiteHoneypot,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Unable to submit enquiry");
      return;
    }
    setSubmitted(true);
    reset();
    if (isSupabase) {
      toast.success("Enquiry submitted", { description: `${card.profile.fullName} has been notified.` });
    } else {
      toast.success("Demo enquiry sent", { description: "In demo mode enquiries are not permanently stored." });
    }
  };

  if (submitted) {
    return (
      <div
        className="rounded-lg p-4 text-center text-sm"
        style={{
          backgroundColor: `color-mix(in oklab, ${tokens.primaryColor} 10%, ${tokens.surfaceColor})`,
          borderRadius: RADIUS_MAP[tokens.radius],
        }}
      >
        <p className="font-semibold">{isSupabase ? "Enquiry received" : "Enquiry received (Demo)"}</p>
        <p className="mt-1 text-xs" style={{ color: tokens.mutedTextColor }}>
          {isSupabase
            ? `Thank you for reaching out to ${card.profile.fullName}. Your enquiry has been saved and shared with the owner.`
            : `Thank you for reaching out to ${card.profile.fullName}. Demo submissions are not persisted permanently.`}
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-3 text-xs font-semibold underline"
          style={{ color: tokens.primaryColor }}
        >
          Send another message
        </button>
      </div>
    );
  }

  const inputStyle = {
    backgroundColor: tokens.backgroundColor,
    color: tokens.textColor,
    borderColor: tokens.borderColor,
    borderRadius: RADIUS_MAP[tokens.radius] === "1.35rem" ? "0.75rem" : RADIUS_MAP[tokens.radius],
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      {/* Hidden honeypot field for automated spam filtering */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor={`enq-hp-${card.id}`}>Company Website</label>
        <input id={`enq-hp-${card.id}`} tabIndex={-1} autoComplete="off" {...register("websiteHoneypot")} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-name-${card.id}`}>
            Your Name *
          </label>
          <input
            id={`enq-name-${card.id}`}
            {...register("name")}
            placeholder="e.g. Ankur Mehta"
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          />
          {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-company-${card.id}`}>
            Company
          </label>
          <input
            id={`enq-company-${card.id}`}
            {...register("company")}
            placeholder="Optional company or team"
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-email-${card.id}`}>
            Email
          </label>
          <input
            id={`enq-email-${card.id}`}
            type="email"
            {...register("email")}
            placeholder="you@company.in"
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          />
          {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-phone-${card.id}`}>
            Phone / WhatsApp
          </label>
          <input
            id={`enq-phone-${card.id}`}
            type="tel"
            {...register("phone")}
            placeholder="+91 98765 43210"
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          />
          {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-subject-${card.id}`}>
            Subject
          </label>
          <input
            id={`enq-subject-${card.id}`}
            {...register("subject")}
            placeholder="Consultation, quote, partnership…"
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium" htmlFor={`enq-method-${card.id}`}>
            Preferred Contact Method
          </label>
          <select
            id={`enq-method-${card.id}`}
            {...register("preferredContactMethod")}
            style={inputStyle}
            className="h-10 w-full border px-3 text-sm outline-none focus:ring-2"
          >
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium" htmlFor={`enq-msg-${card.id}`}>
          Message *
        </label>
        <textarea
          id={`enq-msg-${card.id}`}
          rows={3}
          {...register("message")}
          placeholder="Tell us how we can help…"
          style={inputStyle}
          className="w-full border p-3 text-sm outline-none focus:ring-2"
        />
        {errors.message && <p className="mt-1 text-xs text-red-500">{errors.message.message}</p>}
      </div>

      <div className="flex items-start gap-2">
        <input
          id={`enq-consent-${card.id}`}
          type="checkbox"
          {...register("consent")}
          className="mt-0.5 size-4 rounded border"
        />
        <label htmlFor={`enq-consent-${card.id}`} className="text-xs leading-snug" style={{ color: tokens.mutedTextColor }}>
          I consent to sharing my enquiry details with {card.profile.fullName} for follow-up.
        </label>
      </div>
      {errors.consent && <p className="text-xs text-red-500">{errors.consent.message}</p>}

      <button
        type="submit"
        disabled={!hydrated || isSubmitting}
        style={actionButtonStyle(tokens, true)}
        className="flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm font-semibold disabled:opacity-60"
      >
        <Send className="size-3.5" /> {isSubmitting ? "Sending…" : "Send Enquiry"}
      </button>
    </form>
  );
}

/* ----------------------------------------------------------- Section List */
export function CardSectionsList({
  card,
  tokens,
  interactive = true,
  exclude = [],
  compact = false,
}: {
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  interactive?: boolean;
  exclude?: CardSectionType[];
  compact?: boolean;
}) {
  const visibleSections = card.sections.filter((s) => s.visible && !exclude.includes(s.type));

  return (
    <div className="space-y-4">
      {visibleSections.map((sec) => (
        <CardSectionBlock key={sec.id} section={sec} card={card} tokens={tokens} interactive={interactive} compact={compact} />
      ))}
    </div>
  );
}

export function CardSectionBlock({
  section,
  card,
  tokens,
  interactive = true,
  compact = false,
}: {
  section: CardSectionConfig;
  card: BusinessCard | CardPublicView;
  tokens: TemplateDesignTokens;
  interactive?: boolean;
  compact?: boolean;
}) {
  const heading = section.title?.trim() || SECTION_DEFAULT_TITLE[section.type];
  const surface = cardSurfaceStyle(tokens);
  const headingStyle = headingStyleFromTokens(tokens);

  const wrap = (content: React.ReactNode) => (
    <section id={section.type === "enquiry" ? "enquiry" : undefined} style={surface} aria-label={heading}>
      <div
        className="mb-3 flex items-center gap-2 border-b pb-2"
        style={{ borderColor: `color-mix(in oklab, ${tokens.borderColor} 75%, transparent)` }}
      >
        <span
          aria-hidden
          className="h-3.5 w-[3px] shrink-0 rounded-full"
          style={{ backgroundColor: tokens.accentColor }}
        />
        <h2
          style={headingStyle}
          className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-85"
        >
          {heading}
        </h2>
      </div>
      {content}
    </section>
  );

  switch (section.type) {
    case "about":
      return wrap(
        <div className="space-y-2 text-sm leading-relaxed">
          <p>{card.profile.bio}</p>
          {card.business.description && (
            <p className="text-xs" style={{ color: tokens.mutedTextColor }}>
              {card.business.description}
            </p>
          )}
        </div>,
      );

    case "contact": {
      const tel = telHref(card.contact.phone);
      const mail = mailtoHref(card.contact.email);
      const web = toSafeWebUrl(card.contact.website);
      if (!tel && !mail && !web && !card.contact.address) return null;
      return wrap(
        <ul className="space-y-2.5 text-sm">
          {tel && (
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 shrink-0" style={{ color: tokens.primaryColor }} />
              <a href={interactive ? tel : undefined} className="hover:underline">
                {card.contact.phone}
              </a>
            </li>
          )}
          {mail && (
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 shrink-0" style={{ color: tokens.primaryColor }} />
              <a href={interactive ? mail : undefined} className="break-all hover:underline">
                {card.contact.email}
              </a>
            </li>
          )}
          {web && (
            <li className="flex items-center gap-2.5">
              <Globe className="size-4 shrink-0" style={{ color: tokens.primaryColor }} />
              <a href={interactive ? web : undefined} target="_blank" rel="noopener noreferrer" className="break-all hover:underline">
                {prettyUrl(card.contact.website)}
              </a>
            </li>
          )}
          {card.contact.address && (
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: tokens.primaryColor }} />
              <span>{card.contact.address}</span>
            </li>
          )}
        </ul>,
      );
    }

    case "social": {
      const valid = card.socials
        .map((s) => ({ ...s, safeUrl: toSafeWebUrl(s.url) }))
        .filter((s): s is typeof s & { safeUrl: string } => !!s.safeUrl);
      if (valid.length === 0) return null;
      return wrap(
        <div className="flex flex-wrap gap-2">
          {valid.map((s, idx) => (
            <a
              key={`${s.platform}-${idx}`}
              href={interactive ? s.safeUrl : undefined}
              target={interactive ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={!interactive ? (e) => e.preventDefault() : undefined}
              style={actionButtonStyle(tokens, false)}
              className="inline-flex min-h-10 items-center gap-2 px-3 text-xs font-medium capitalize transition-opacity hover:opacity-85"
            >
              <SocialPlatformIcon platform={s.platform} />
              <span>{s.platform}</span>
            </a>
          ))}
        </div>,
      );
    }

    case "services":
      if (card.services.length === 0) return null;
      return wrap(
        <div className="divide-y" style={{ borderColor: tokens.borderColor }}>
          {card.services.map((srv) => (
            <div key={srv.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{srv.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: tokens.mutedTextColor }}>
                  {srv.description}
                </p>
              </div>
              {srv.price && (
                <span
                  className="shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums"
                  style={{
                    backgroundColor: `color-mix(in oklab, ${tokens.primaryColor} 12%, transparent)`,
                    color: tokens.primaryColor,
                  }}
                >
                  {srv.price}
                </span>
              )}
            </div>
          ))}
        </div>,
      );

    case "products":
      if (card.products.length === 0) return null;
      return wrap(
        <div className={`grid gap-3 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
          {card.products.map((prod) => (
            <div
              key={prod.id}
              className="overflow-hidden border"
              style={{ borderColor: tokens.borderColor, borderRadius: RADIUS_MAP[tokens.radius] }}
            >
              {prod.imageUrl && (
                <div className="relative aspect-[16/10] w-full bg-black/5">
                  <Image src={prod.imageUrl} alt={prod.name} fill sizes="320px" className="object-cover" />
                </div>
              )}
              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{prod.name}</p>
                  {prod.price && (
                    <span className="shrink-0 text-xs font-semibold" style={{ color: tokens.primaryColor }}>
                      {prod.price}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs" style={{ color: tokens.mutedTextColor }}>
                  {prod.description}
                </p>
              </div>
            </div>
          ))}
        </div>,
      );

    case "gallery":
      if (card.gallery.length === 0) return null;
      return wrap(
        <div className="grid grid-cols-2 gap-2.5">
          {card.gallery.map((item) => (
            <figure
              key={item.id}
              className="relative aspect-[4/3] overflow-hidden border"
              style={{ borderColor: tokens.borderColor, borderRadius: RADIUS_MAP[tokens.radius] }}
            >
              <Image src={item.imageUrl} alt={item.alt} fill sizes="280px" className="object-cover" />
            </figure>
          ))}
        </div>,
      );

    case "portfolio":
      if (card.portfolio.length === 0) return null;
      return wrap(
        <div className="space-y-3">
          {card.portfolio.map((item) => {
            const safeUrl = toSafeWebUrl(item.url);
            return (
              <div
                key={item.id}
                className="overflow-hidden border"
                style={{ borderColor: tokens.borderColor, borderRadius: RADIUS_MAP[tokens.radius] }}
              >
                {item.imageUrl && (
                  <div className="relative aspect-[16/9] w-full bg-black/5">
                    <Image src={item.imageUrl} alt={item.title} fill sizes="400px" className="object-cover" />
                  </div>
                )}
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{item.title}</p>
                    {safeUrl && (
                      <a
                        href={interactive ? safeUrl : undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title}`}
                        style={{ color: tokens.primaryColor }}
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                  </div>
                  <p className="mt-1 text-xs" style={{ color: tokens.mutedTextColor }}>
                    {item.description}
                  </p>
                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: `color-mix(in oklab, ${tokens.textColor} 7%, transparent)`,
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>,
      );

    case "testimonials":
      if (card.testimonials.length === 0) return null;
      return wrap(
        <div className="space-y-3">
          {card.testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="border p-3 text-sm"
              style={{ borderColor: tokens.borderColor, borderRadius: RADIUS_MAP[tokens.radius] }}
            >
              {t.rating && (
                <div className="mb-1.5 flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              )}
              <p className="text-xs leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
              <footer className="mt-2 text-xs font-semibold">
                {t.author}
                {t.role && (
                  <span className="font-normal" style={{ color: tokens.mutedTextColor }}>
                    {" "}
                    · {t.role}
                  </span>
                )}
              </footer>
            </blockquote>
          ))}
        </div>,
      );

    case "location": {
      if (!card.contact.address) return null;
      const mapUrl = directionsHref(card.contact.mapQuery ?? card.contact.address);
      return wrap(
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: tokens.primaryColor }} />
            <p>{card.contact.address}</p>
          </div>
          {mapUrl && (
            <a
              href={interactive ? mapUrl : undefined}
              target={interactive ? "_blank" : undefined}
              rel="noopener noreferrer"
              style={actionButtonStyle(tokens, false)}
              className="inline-flex min-h-10 items-center gap-2 px-3.5 text-xs font-semibold"
            >
              <Navigation className="size-3.5" style={{ color: tokens.primaryColor }} /> Open Directions
            </a>
          )}
        </div>,
      );
    }

    case "hours":
      if (card.hours.length === 0) return null;
      return wrap(
        <ul className="space-y-1.5 text-xs">
          {card.hours.map((h) => (
            <li key={h.day} className="flex items-center justify-between py-0.5">
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="size-3 opacity-60" /> {DAY_LABEL[h.day]}
              </span>
              <span style={{ color: h.closed ? tokens.mutedTextColor : tokens.textColor }} className="tabular-nums">
                {h.closed ? "Closed" : `${h.open} – ${h.close}`}
              </span>
            </li>
          ))}
        </ul>,
      );

    case "enquiry":
      return wrap(<EnquirySection card={card} tokens={tokens} interactive={interactive} />);
  }
}

export function CardFooterBar({ tokens }: { tokens: TemplateDesignTokens }) {
  return (
    <footer className="pt-4 pb-2 text-center text-[11px]" style={{ color: tokens.mutedTextColor }}>
      <Link href="/" className="hover:underline">
        Powered by Business Smart Card
      </Link>
    </footer>
  );
}
