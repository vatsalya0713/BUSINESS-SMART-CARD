"use client";

import {
  ArrowDown,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SocialPlatformIcon } from "@/components/shared/social-icon";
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
import type { CardPublicView } from "@/types";

export function PublicCardContactActions({
  card,
  onOpenFullProfile,
}: {
  card: CardPublicView;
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
        className="flex flex-col justify-between rounded-2xl border border-[#DECAA8] bg-[#FAF6EE]/90 p-5 shadow-xs dark:border-border dark:bg-card/90 sm:p-6"
      >
        <div className="space-y-4">
          {/* Card Identity Summary */}
          <div className="border-b border-[#E9DDCC] pb-3.5 dark:border-border">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8A661F] dark:text-[#E5C158]">
              Direct Connect
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-semibold tracking-tight text-[#101F3C] dark:text-foreground">
              {card.profile.fullName}
            </h2>
            {(card.profile.designation || card.business.companyName) && (
              <p className="mt-0.5 text-sm text-[#5C5346] dark:text-muted-foreground">
                {[card.profile.designation, card.business.companyName].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          {/* Primary High-Contrast CTAs: WhatsApp + Save Contact */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {wa && (
              <Button
                asChild
                size="lg"
                className="h-11 bg-[#1B5E44] text-white shadow-xs hover:bg-[#154A36]"
              >
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </Button>
            )}
            <Button
              type="button"
              size="lg"
              onClick={handleSaveContact}
              className={`h-11 bg-[#101F3C] text-white shadow-xs hover:bg-[#19305C] dark:bg-[#C69A43] dark:text-[#101F3C] ${
                wa ? "" : "sm:col-span-2"
              }`}
            >
              <Download className="size-4 text-[#E5C158] dark:text-[#101F3C]" /> Save Contact
            </Button>
          </div>

          {/* Direct Contact Actions Grid (Only Publicly Available Validated Fields) */}
          <div className="grid grid-cols-2 gap-2">
            {tel && (
              <Button
                asChild
                variant="outline"
                className="h-10 justify-start border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground"
              >
                <a href={tel}>
                  <Phone className="size-4 text-[#8A661F]" />
                  <span className="truncate">Call</span>
                </a>
              </Button>
            )}

            {mail && (
              <Button
                asChild
                variant="outline"
                className="h-10 justify-start border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground"
              >
                <a href={mail}>
                  <Mail className="size-4 text-[#8A661F]" />
                  <span className="truncate">Email</span>
                </a>
              </Button>
            )}

            {web && (
              <Button
                asChild
                variant="outline"
                className="h-10 justify-start px-3 border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground sm:px-4"
              >
                <a href={web} target="_blank" rel="noopener noreferrer" title={prettyUrl(card.contact.website)}>
                  <Globe className="size-4 shrink-0 text-[#8A661F]" />
                  <span className="truncate">Website</span>
                  <ExternalLink className="ml-auto hidden size-3 opacity-60 sm:inline-block" />
                </a>
              </Button>
            )}

            {maps && (
              <Button
                asChild
                variant="outline"
                className="h-10 justify-start px-3 border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground sm:px-4"
              >
                <a href={maps} target="_blank" rel="noopener noreferrer">
                  <MapPin className="size-4 shrink-0 text-[#8A661F]" />
                  <span className="truncate">Directions</span>
                  <ExternalLink className="ml-auto hidden size-3 opacity-60 sm:inline-block" />
                </a>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              aria-label="Share card & QR code"
              onClick={() => setShareOpen(true)}
              className="h-10 justify-center border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground"
            >
              <Share2 className="size-4 text-[#8A661F]" />
              <span className="truncate">Share &amp; QR</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setPdfOpen(true)}
              className="h-10 justify-center border-[#DECAA8] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground"
            >
              <FileText className="size-4 text-[#8A661F]" />
              <span className="truncate">Download 3D PDF</span>
            </Button>
          </div>

          {/* Social Links (Only Safe URLs) */}
          {safeSocials.length > 0 && (
            <div className="space-y-2 border-t border-[#E9DDCC] pt-3 dark:border-border">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#736A5C] dark:text-muted-foreground">
                Social Profiles
              </p>
              <div className="flex flex-wrap gap-2">
                {safeSocials.map((s, idx) => (
                  <a
                    key={`${s.platform}-${idx}`}
                    href={s.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${s.platform}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-[#DECAA8] bg-white text-[#101F3C] transition-colors hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-background dark:text-foreground"
                  >
                    <SocialPlatformIcon platform={s.platform} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {onOpenFullProfile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenFullProfile}
            className="mt-4 w-full justify-center text-xs font-semibold text-[#101F3C] hover:bg-[#EAE2D5]/70 dark:text-foreground"
          >
            View Full Business Profile <ArrowDown className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Mobile-first sticky bottom quick-action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DECAA8] bg-[#FAF6EE]/95 px-3 py-2 backdrop-blur sm:hidden dark:border-border dark:bg-card/95">
        <div className="mx-auto flex max-w-md items-center gap-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1B5E44] px-3 text-xs font-semibold text-white"
            >
              <MessageCircle className="size-3.5" /> WhatsApp
            </a>
          )}
          {tel && (
            <a
              href={tel}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DECAA8] bg-white px-3 text-xs font-semibold text-[#101F3C] dark:border-border dark:bg-background dark:text-foreground"
            >
              <Phone className="size-3.5" /> Call
            </a>
          )}
          <button
            type="button"
            onClick={handleSaveContact}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#101F3C] px-3 text-xs font-semibold text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
          >
            <Download className="size-3.5 text-[#E5C158] dark:text-[#101F3C]" /> Save Contact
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
        isPublishedPublic
      />
    </>
  );
}
