"use client";

import { LuTriangleAlert as AlertTriangle, LuCheck as Check, LuCopy as Copy, LuDownload as Download, LuExternalLink as ExternalLink, LuFileText as FileText, LuInfo as Info, LuQrCode as QrCode, LuShare2 as Share2 } from "react-icons/lu";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SocialPlatformIcon, WhatsAppIcon } from "@/components/shared/social-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { isLocalhostUrl, usePublicCardUrl } from "@/hooks/use-public-card-url";
import { buildWhatsAppShareHref, buildWhatsAppShareMessage } from "@/lib/share";
import type { CardStatus, CardVisibility } from "@/types";

export function CardShareDialog({
  open,
  onOpenChange,
  slug,
  cardTitle,
  ownerName,
  status,
  visibility,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  cardTitle: string;
  ownerName?: string;
  status?: CardStatus;
  visibility?: CardVisibility;
}) {
  const url = usePublicCardUrl(slug);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isNotPubliclyAccessible = (status !== undefined && status !== "published") || visibility === "private";
  const isLocal = isLocalhostUrl(url);

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(url, { width: 220, margin: 1, color: { dark: "#111827", light: "#FFFFFF" } })
      .then((res) => {
        if (active) setQrDataUrl(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, url]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Profile URL copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy URL");
    }
  }

  const resolvedOwner = (ownerName ?? "").trim() || cardTitle;
  const shareText = buildWhatsAppShareMessage(resolvedOwner, url);
  const whatsappHref = buildWhatsAppShareHref(resolvedOwner, url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4 text-primary" /> Share Business Smart Card
          </DialogTitle>
          <DialogDescription>Share the permanent public profile link or scan the QR code below.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-xl border bg-subtle p-5">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- generated QR data URL
              <img src={qrDataUrl} alt={`QR code for ${cardTitle}`} className="size-44 rounded-lg border bg-white p-2" />
            ) : (
              <div className="flex size-44 items-center justify-center rounded-lg border bg-card">
                <QrCode className="size-10 text-muted-foreground" />
              </div>
            )}
            <p className="mt-2.5 text-xs text-muted-foreground">Scan with any phone camera</p>
          </div>

          {isNotPubliclyAccessible && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                This card is currently{" "}
                <strong>{visibility === "private" ? "Private" : status === "draft" ? "Draft" : "Unpublished"}</strong>.
                Publish it as Public or Unlisted before visitors can open the link.
              </span>
            </div>
          )}

          {isLocal && (
            <div
              role="note"
              className="flex items-start gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground"
            >
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                This is a <code className="font-mono text-[11px]">localhost</code> link that only works on this device.
                Deploy to a live URL (e.g. Vercel or custom domain) before sharing on WhatsApp or phones.
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Input readOnly value={url} aria-label="Public card URL" className="font-mono text-xs" />
            <Button type="button" onClick={copyLink} className="shrink-0">
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-3.5 text-emerald-600" />
                <span>WhatsApp</span>
                <ExternalLink className="size-3 opacity-70" />
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SocialPlatformIcon platform="linkedin" className="size-3.5 text-[#0A66C2]" />
                <span>LinkedIn</span>
                <ExternalLink className="size-3 opacity-70" />
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SocialPlatformIcon platform="twitter" className="size-3.5" />
                <span>X / Twitter</span>
                <ExternalLink className="size-3 opacity-70" />
              </a>
            </Button>
          </div>

          {!isNotPubliclyAccessible && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                Card preview images (optional for manual WhatsApp attachment):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="xs" asChild>
                  <a
                    href={`/api/og/card/${encodeURIComponent(slug)}`}
                    download={`${slug}-front.png`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="size-3" /> Front Card PNG
                  </a>
                </Button>
                <Button variant="outline" size="xs" asChild>
                  <a
                    href={`/api/og/card/${encodeURIComponent(slug)}/back`}
                    download={`${slug}-back.png`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="size-3" /> Back Card PNG
                  </a>
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button variant="outline" size="xs" className="w-full" asChild>
                  <a
                    href={`/api/cards/${encodeURIComponent(slug)}/pdf?mode=luxury&layout=desktop&download=1`}
                    download={`Business-Card-${slug}.pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText className="size-3 text-[#C69A43]" /> Download Luxury One-Page PDF
                  </a>
                </Button>
                <Button variant="outline" size="xs" className="w-full" asChild>
                  <a
                    href={`/api/cards/${encodeURIComponent(slug)}/pdf?mode=flip&download=1`}
                    download={`${slug}-Interactive-Flip-Card.pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText className="size-3" /> Download Interactive Flip PDF
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
