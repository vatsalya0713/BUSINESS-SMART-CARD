"use client";

import { Check, Copy, ExternalLink, QrCode, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { publicCardUrl } from "@/config/site";

export function CardShareDialog({
  open,
  onOpenChange,
  slug,
  cardTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  cardTitle: string;
}) {
  const url = publicCardUrl(slug);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

  const shareText = `Connect with ${cardTitle}: ${url}`;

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

          <div className="flex items-center gap-2">
            <Input readOnly value={url} aria-label="Public card URL" className="font-mono text-xs" />
            <Button type="button" onClick={copyLink} className="shrink-0">
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                WhatsApp <ExternalLink className="size-3" />
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn <ExternalLink className="size-3" />
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                X / Twitter <ExternalLink className="size-3" />
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
