"use client";

import { LuDownload as Download, LuExternalLink as ExternalLink, LuFileText as FileText, LuGlobe as Globe, LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone, LuShare2 as Share2 } from "react-icons/lu";
import { useState } from "react";
import { toast } from "sonner";

import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { Button } from "@/components/ui/button";
import { CardPdfExportDialog } from "@/features/cards/card-pdf-export-dialog";
import { CardShareDialog } from "@/features/templates/components/card-share-dialog";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import {
  directionsHref,
  mailtoHref,
  prettyUrl,
  telHref,
  toSafeWebUrl,
  whatsappHref,
} from "@/lib/safe-url";
import { buildWhatsAppContactMessage } from "@/lib/share";
import { downloadVCard } from "@/lib/vcard";
import type { CardPublicView, TemplateDefinition } from "@/types";

export function PublicCardContactActions({
  card,
  template,
  onOpenFullProfile,
}: {
  card: CardPublicView;
  template?: TemplateDefinition | null;
  onOpenFullProfile?: () => void;
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const publicUrl = usePublicCardUrl(card.slug);

  const wa = whatsappHref(
    card.contact.whatsapp,
    buildWhatsAppContactMessage(card.profile.fullName),
  );
  const tel = telHref(card.contact.phone);
  const mail = mailtoHref(
    card.contact.email,
    `Enquiry for ${card.business.companyName || card.profile.fullName}`,
  );
  const web = toSafeWebUrl(card.contact.website);
  const maps = directionsHref(card.contact.mapQuery || card.contact.address);

  const safeSocials = card.socials
    .map((s) => ({ ...s, safeUrl: toSafeWebUrl(s.url) }))
    .filter((s): s is typeof s & { safeUrl: string } => Boolean(s.safeUrl));

  function handleSaveContact() {
    downloadVCard(card, publicUrl);
    toast.success(`Saved ${card.profile.fullName}.vcf`);
  }

  return (
    <>
      <div
        data-testid="public-card-contact-actions"
        className="flex flex-col gap-4"
      >
        {/* Compact Luxury Horizontal Contact Action Row (2/3-col on mobile, equal single row on desktop) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr">
          {tel && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 justify-center rounded-xl border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white lg:h-10 lg:min-h-10"
            >
              <a href={tel}>
                <Phone className="size-3.5 shrink-0 text-[#C6A15A]" />
                <span>Call</span>
              </a>
            </Button>
          )}

          {wa && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 justify-center rounded-xl border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white lg:h-10 lg:min-h-10"
            >
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-3.5 shrink-0 text-[#C6A15A]" />
                <span>WhatsApp</span>
              </a>
            </Button>
          )}

          {mail && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 justify-center rounded-xl border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white lg:h-10 lg:min-h-10"
            >
              <a href={mail}>
                <Mail className="size-3.5 shrink-0 text-[#C6A15A]" />
                <span>Email</span>
              </a>
            </Button>
          )}

          {web && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 justify-center rounded-xl border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white lg:h-10 lg:min-h-10"
            >
              <a
                href={web}
                target="_blank"
                rel="noopener noreferrer"
                title={prettyUrl(card.contact.website)}
              >
                <Globe className="size-3.5 shrink-0 text-[#C6A15A]" />
                <span>Website</span>
              </a>
            </Button>
          )}

          {maps && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 justify-center rounded-xl border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white lg:h-10 lg:min-h-10"
            >
              <a href={maps} target="_blank" rel="noopener noreferrer">
                <MapPin className="size-3.5 shrink-0 text-[#C6A15A]" />
                <span>Directions</span>
              </a>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleSaveContact}
            className="min-h-11 justify-center rounded-xl border-[#C6A15A]/75 bg-[#C6A15A]/15 px-3 text-xs font-semibold text-[#F6E4BA] transition-colors hover:border-[#E8C982] hover:bg-[#C6A15A]/25 hover:text-white lg:h-10 lg:min-h-10"
          >
            <Download className="size-3.5 shrink-0 text-[#E8C982]" />
            <span>Save Contact</span>
          </Button>
        </div>

        {/* Secondary Luxury Bar: Share & QR + Interactive PDF Export + Social Links */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#C6A15A]/18 pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Share card & QR code"
              onClick={() => setShareOpen(true)}
              className="h-9 rounded-lg border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
            >
              <Share2 className="size-3.5 text-[#C6A15A]" />
              <span>Share &amp; QR</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPdfOpen(true)}
              className="h-9 rounded-lg border-[#C6A15A]/35 bg-[#15171D] px-3 text-xs font-medium text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
            >
              <FileText className="size-3.5 text-[#C6A15A]" />
              <span>Download Interactive PDF</span>
            </Button>
          </div>

          {safeSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {safeSocials.map((s, idx) => (
                <a
                  key={`${s.platform}-${idx}`}
                  href={s.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${s.platform}`}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-[#C6A15A]/35 bg-[#15171D] text-[#E8C982] transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27]"
                >
                  <SocialPlatformIcon platform={s.platform} />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Primary Champagne-Gold Live Digital Card CTA */}
        <div className="flex justify-center pt-1">
          <a
            href={`${publicUrl}#full-profile`}
            onClick={(e) => {
              if (onOpenFullProfile) {
                e.preventDefault();
                onOpenFullProfile();
              }
            }}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C6A15A] px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#090B10] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D8B46A] sm:w-auto sm:min-w-[290px]"
          >
            <span>Open Live Digital Card</span>
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      </div>

      {/* Mobile-first sticky bottom quick-action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C6A15A]/30 bg-[#0D1017]/95 px-3 py-2 backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6A15A]/35 bg-[#15171D] px-2.5 text-[11px] font-semibold text-white"
            >
              <WhatsAppIcon className="size-3.5 shrink-0 text-[#C6A15A]" /> WhatsApp
            </a>
          )}
          {tel && (
            <a
              href={tel}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C6A15A]/35 bg-[#15171D] px-2.5 text-[11px] font-semibold text-white"
            >
              <Phone className="size-3.5 shrink-0 text-[#C6A15A]" /> Call
            </a>
          )}
          <button
            type="button"
            onClick={handleSaveContact}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#C6A15A] px-2.5 text-[11px] font-bold text-[#090B10]"
          >
            <Download className="size-3.5 shrink-0" /> Save Contact
          </button>
        </div>
      </div>

      <CardShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        slug={card.slug}
        cardTitle={card.name}
        ownerName={card.profile.fullName}
        status="published"
        visibility={card.visibility}
      />

      <CardPdfExportDialog
        open={pdfOpen}
        onOpenChange={setPdfOpen}
        card={card}
        template={template}
        isPublishedPublic
      />
    </>
  );
}
