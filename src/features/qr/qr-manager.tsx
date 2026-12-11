"use client";

import { LuCheck as Check, LuCopy as Copy, LuDownload as Download, LuQrCode as QrCode, LuSave as Save } from "react-icons/lu";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { formatDate } from "@/lib/format";
import { services } from "@/services";
import type { BusinessCard, QrRecord } from "@/types";

export function QrManagerClient({
  cards,
  initialHistory,
  initialCardId,
}: {
  cards: BusinessCard[];
  initialHistory: QrRecord[];
  initialCardId?: string;
}) {
  const defaultCard = cards.find((c) => c.id === initialCardId) ?? cards[0];
  const [selectedCardId, setSelectedCardId] = useState(defaultCard?.id ?? "");
  const [label, setLabel] = useState("Main Business Card QR");
  const [fgColor, setFgColor] = useState("#111827");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [history, setHistory] = useState<QrRecord[]>(initialHistory);
  const [copied, setCopied] = useState(false);

  const selectedCard = cards.find((c) => c.id === selectedCardId) ?? cards[0];
  const liveTargetUrl = usePublicCardUrl(selectedCard?.slug ?? "");
  const targetUrl = selectedCard ? liveTargetUrl : "";

  useEffect(() => {
    if (!targetUrl) return;
    let active = true;
    const opts = {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "H" as const,
      color: { dark: fgColor, light: bgColor },
    };
    Promise.all([QRCode.toDataURL(targetUrl, opts), QRCode.toString(targetUrl, { ...opts, type: "svg" })])
      .then(([png, svg]) => {
        if (!active) return;
        setPngUrl(png);
        setSvgMarkup(svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [targetUrl, fgColor, bgColor]);

  async function copyUrl() {
    if (!targetUrl) return;
    await navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    toast.success("Public card URL copied");
    setTimeout(() => setCopied(false), 1800);
  }

  function downloadPng() {
    if (!pngUrl || !selectedCard) return;
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `${selectedCard.slug}-qr.png`;
    a.click();
    toast.success("PNG QR downloaded");
  }

  function downloadSvg() {
    if (!svgMarkup || !selectedCard) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedCard.slug}-qr.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("SVG QR downloaded");
  }

  async function saveToHistory() {
    if (!selectedCard) return;
    const res = await services.qr.create({
      label: label.trim() || `${selectedCard.name} QR`,
      cardId: selectedCard.id,
      fgColor,
      bgColor,
      hasLogo: !!logoUrl,
    });
    if (res.ok && res.data) {
      setHistory((prev) => [res.data!, ...prev]);
      toast.success("QR configuration saved to history (demo)");
    } else {
      toast.error(res.error ?? "Unable to save QR configuration");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Distribution"
        title="QR Manager"
        description="Customize and download high-resolution PNG and vector SVG QR codes encoding your permanent public card URL."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <SectionCard title="QR Configuration" description="Encodes your stable /v/slug URL — never temporary preview URLs.">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-card">Associated Business Card</Label>
                <Select value={selectedCardId} onValueChange={setSelectedCardId}>
                  <SelectTrigger id="qr-card" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {cards.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-label">Placement Label</Label>
                <Input id="qr-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Trade Fair Standee" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-url">Encoded Public URL</Label>
              <div className="flex gap-2">
                <Input id="qr-url" readOnly value={targetUrl} className="font-mono text-xs" />
                <Button type="button" variant="outline" onClick={copyUrl}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 rounded-xl border bg-subtle p-4 sm:grid-cols-2">
              <ColorPicker label="Foreground" value={fgColor} onChange={setFgColor} />
              <ColorPicker label="Background" value={bgColor} onChange={setBgColor} />
            </div>

            <FileUploader
              label="Center Logo Overlay (Optional)"
              description="Square PNG or SVG recommended for high-contrast scanning"
              value={logoUrl}
              onChange={(u) => setLogoUrl(u)}
            />

            <Button type="button" variant="outline" onClick={saveToHistory}>
              <Save /> Save to QR History
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Live QR Preview" description="Ready for print, email signatures and packaging">
          <div className="flex flex-col items-center">
            <div
              className="relative flex size-64 items-center justify-center rounded-2xl border p-4 shadow-xs"
              style={{ backgroundColor: bgColor }}
            >
              {pngUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- generated QR data URL
                <img src={pngUrl} alt={`QR code for ${selectedCard?.name ?? "card"}`} className="size-full object-contain" />
              ) : (
                <QrCode className="size-24 text-muted-foreground" />
              )}
              {logoUrl && (
                <div className="absolute flex size-12 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local uploaded logo */}
                  <img src={logoUrl} alt="Center brand logo" className="size-full object-contain p-1" />
                </div>
              )}
            </div>

            <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
              <Button type="button" onClick={downloadPng} disabled={!pngUrl}>
                <Download /> Download PNG
              </Button>
              <Button type="button" variant="outline" onClick={downloadSvg} disabled={!svgMarkup}>
                <Download /> Download SVG
              </Button>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="QR History" description="Previously generated QR codes in your workspace (demo)">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Label</th>
                <th className="py-2.5 pr-4 font-medium">Card</th>
                <th className="py-2.5 pr-4 font-medium">Colours</th>
                <th className="py-2.5 pr-4 font-medium">Scans (Demo)</th>
                <th className="py-2.5 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {history.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-medium">{item.label}</td>
                  <td className="py-3 pr-4 text-xs text-muted-foreground">/{item.slug}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1.5">
                      <span className="size-4 rounded border" style={{ backgroundColor: item.fgColor }} />
                      <span className="size-4 rounded border" style={{ backgroundColor: item.bgColor }} />
                    </div>
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{item.scans}</td>
                  <td className="py-3 text-xs text-muted-foreground">{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
