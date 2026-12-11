"use client";

import { LuArrowLeft as ArrowLeft, LuAward as Award, LuBox as Box, LuCheck as Check, LuChevronLeft as ChevronLeft, LuChevronRight as ChevronRight, LuCopy as Copy, LuDownload as Download, LuExternalLink as ExternalLink, LuFileText as FileText, LuInfo as Info, LuLoaderCircle as Loader2, LuLock as Lock, LuMail as Mail, LuMonitor as Monitor, LuRepeat as Repeat, LuRotateCcw as RotateCcw, LuShare2 as Share2, LuSmartphone as Smartphone, LuZoomIn as ZoomIn, LuZoomOut as ZoomOut } from "react-icons/lu";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { WhatsAppIcon } from "@/components/shared/social-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PhysicalCardBackFace } from "@/features/card-3d/card-back-face";
import { PhysicalCardFrontFace } from "@/features/card-3d/card-front-face";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { getBrowserOrigin } from "@/hooks/use-public-card-url";
import { sanitizePdfText } from "@/lib/pdf/generate-card-pdf";
import { mailtoHref } from "@/lib/safe-url";
import { buildWhatsAppShareHref } from "@/lib/share";
import { services } from "@/services";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

type PdfEditionMode = "luxury" | "flip" | "standard" | "3d";
type LuxuryLayoutOption = "desktop" | "mobile";
type PdfSideOption = "complete" | "front" | "back";
type PdfFormatOption = "digital" | "print";
type ZoomLevel = 85 | 100 | 125;

function fallbackTemplateFor(card: BusinessCard | CardPublicView): TemplateDefinition {
  return {
    id: card.templateId || "aurora",
    slug: card.templateId || "aurora",
    name: "Business Card",
    category: "minimal",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "aurora",
    tier: "free",
    layout: "cover-centered",
    recommendedFor: ["consultant"],
    supportedSections: ["about", "contact", "social"],
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
      description: "Default card template",
      tags: ["Card"],
    },
    popularity: 80,
    createdAt: "2026-01-01",
    status: "published",
  };
}

function isCardPublicShareable(
  card: BusinessCard | CardPublicView,
  explicit?: boolean,
): boolean {
  if (explicit !== undefined) return explicit;
  if ("status" in card) {
    return card.status === "published" && card.visibility !== "private";
  }
  return card.visibility !== "private";
}

export function CardPdfExportDialog({
  open,
  onOpenChange,
  card,
  template: providedTemplate,
  isPublishedPublic,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
  isPublishedPublic?: boolean;
}) {
  const [pdfMode, setPdfMode] = useState<PdfEditionMode>("luxury");
  const [luxuryLayout, setLuxuryLayout] = useState<LuxuryLayoutOption>("desktop");
  const [flipSide, setFlipSide] = useState<"front" | "back">("front");
  const [pageNumber, setPageNumber] = useState<1 | 2>(1);
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const [format, setFormat] = useState<PdfFormatOption>("digital");
  const [fetchedTemplate, setFetchedTemplate] = useState<TemplateDefinition | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [activeOperation, setActiveOperation] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const publicShareable = isCardPublicShareable(card, isPublishedPublic);
  const publicUrl = usePublicCardUrl(card.slug);

  useEffect(() => {
    if (!open || (providedTemplate && providedTemplate.id === card.templateId)) return;
    let active = true;
    services.templates
      .getById(card.templateId, card.templateVersion)
      .then((tpl) => {
        if (active && tpl) setFetchedTemplate(tpl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, card.templateId, card.templateVersion, providedTemplate]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(publicUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, publicUrl]);

  const matchedTemplate = useMemo(
    () =>
      (providedTemplate && providedTemplate.id === card.templateId ? providedTemplate : null) ??
      (fetchedTemplate && fetchedTemplate.id === card.templateId ? fetchedTemplate : null) ??
      fallbackTemplateFor(card),
    [providedTemplate, fetchedTemplate, card],
  );

  const tokens = useMemo(
    () => resolveTokens(matchedTemplate, card.theme),
    [matchedTemplate, card.theme],
  );

  const appearance = useMemo(
    () => resolvePhysicalCardAppearance(matchedTemplate.id, tokens, card.theme),
    [matchedTemplate.id, tokens, card.theme],
  );

  function buildPdfEndpoint(
    side: PdfSideOption,
    download: boolean,
    modeOverride: PdfEditionMode = pdfMode,
    layoutOverride: LuxuryLayoutOption = luxuryLayout,
  ): string {
    const qs =
      modeOverride === "luxury"
        ? new URLSearchParams({
            mode: "luxury",
            layout: layoutOverride,
            download: download ? "1" : "0",
          })
        : modeOverride === "flip"
          ? new URLSearchParams({
              mode: "flip",
              download: download ? "1" : "0",
            })
          : modeOverride === "3d"
            ? new URLSearchParams({
                mode: "3d",
                download: download ? "1" : "0",
              })
            : new URLSearchParams({
                side,
                format,
                download: download ? "1" : "0",
              });
    if (publicShareable) {
      return `/api/cards/${encodeURIComponent(card.slug)}/pdf?${qs.toString()}`;
    }
    return `/api/dashboard/cards/${encodeURIComponent(card.id)}/pdf?${qs.toString()}`;
  }

  function buildAbsolutePublicPdfUrl(
    side: PdfSideOption = "complete",
    modeOverride: PdfEditionMode = pdfMode,
    layoutOverride: LuxuryLayoutOption = luxuryLayout,
  ): string {
    const origin = getBrowserOrigin() ?? "";
    const qs =
      modeOverride === "luxury"
        ? new URLSearchParams({ mode: "luxury", layout: layoutOverride })
        : modeOverride === "flip"
          ? new URLSearchParams({ mode: "flip" })
          : modeOverride === "3d"
            ? new URLSearchParams({ mode: "3d" })
            : new URLSearchParams({ side, format });
    return `${origin}/api/cards/${encodeURIComponent(card.slug)}/pdf?${qs.toString()}`;
  }

  function buildExpectedFilename(
    side: PdfSideOption,
    modeOverride: PdfEditionMode = pdfMode,
    layoutOverride: LuxuryLayoutOption = luxuryLayout,
  ): string {
    const base = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (modeOverride === "luxury") {
      const suffix = layoutOverride === "mobile" ? "-Mobile" : "";
      return `Business-Card-${base || "Digital"}${suffix}.pdf`;
    }
    if (modeOverride === "flip") {
      return `${base || "Digital"}-Interactive-Flip-Card.pdf`;
    }
    if (modeOverride === "3d") {
      return `${base || "Digital"}-3D-Business-Card.pdf`;
    }
    const sidePart = side === "front" ? "-Front" : side === "back" ? "-Back" : "";
    const formatPart = format === "print" ? "-Print" : "";
    return `${base || "Digital"}-Business-Card${sidePart}${formatPart}.pdf`;
  }

  async function downloadPdf(
    side: PdfSideOption,
    modeOverride: PdfEditionMode = pdfMode,
    layoutOverride: LuxuryLayoutOption = luxuryLayout,
  ) {
    if (activeOperation) return;
    setActiveOperation(`download-${modeOverride}-${side}-${layoutOverride}`);
    try {
      const res = await fetch(buildPdfEndpoint(side, true, modeOverride, layoutOverride), { method: "GET" });
      if (!res.ok) {
        throw new Error(`PDF generation failed (${res.status})`);
      }
      const blob = await res.blob();
      const filename = buildExpectedFilename(side, modeOverride, layoutOverride);
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not export PDF right now.");
    } finally {
      setActiveOperation(null);
    }
  }

  async function handleSharePdfFile() {
    if (activeOperation) return;
    setActiveOperation("share");
    try {
      const res = await fetch(buildPdfEndpoint("complete", true, pdfMode), { method: "GET" });
      if (!res.ok) {
        throw new Error(`PDF generation failed (${res.status})`);
      }
      const blob = await res.blob();
      const filename = buildExpectedFilename("complete", pdfMode);
      const file = new File([blob], filename, { type: "application/pdf" });

      const nav = typeof navigator !== "undefined" ? navigator : undefined;
      const modeText =
        pdfMode === "luxury"
          ? "luxury one-page "
          : pdfMode === "flip"
            ? "interactive front/back "
            : pdfMode === "3d"
              ? "3D Acrobat "
              : "";
      if (nav?.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          files: [file],
          title: `${card.profile.fullName || card.name} — Business Card PDF`,
          text: publicShareable
            ? `Here is ${card.profile.fullName}'s ${modeText}Business Card PDF & live link: ${publicUrl}`
            : `Business Card PDF for ${card.profile.fullName}`,
        });
        toast.success("PDF shared successfully");
        return;
      }

      // Browser fallback: download PDF so user can attach it directly in WhatsApp
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast.info("Browser downloaded your PDF so you can attach the document directly in WhatsApp.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      toast.error(err instanceof Error ? err.message : "Unable to share PDF.");
    } finally {
      setActiveOperation(null);
    }
  }

  async function handleCopyPdfLink() {
    if (!publicShareable) return;
    try {
      const pdfUrl = buildAbsolutePublicPdfUrl("complete");
      await navigator.clipboard.writeText(pdfUrl);
      setCopiedLink(true);
      toast.success("Public PDF link copied");
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("Unable to copy PDF link");
    }
  }

  const ownerName = card.profile.fullName || card.name;
  const pdfPublicShareUrl = publicShareable ? buildAbsolutePublicPdfUrl("complete") : "";
  const whatsappPdfHref = publicShareable
    ? buildWhatsAppShareHref(ownerName, pdfPublicShareUrl)
    : undefined;
  const emailShareHref = publicShareable
    ? mailtoHref(
        " ",
        `${ownerName} - Digital Business Card PDF`,
      )?.replace("mailto:%20", "mailto:") ??
      `mailto:?subject=${encodeURIComponent(`${ownerName} - Digital Business Card PDF`)}&body=${encodeURIComponent(
        `View ${ownerName}'s Interactive Business Card PDF: ${pdfPublicShareUrl}\n\nOpen Live 3D Card: ${publicUrl}`,
      )}`
    : undefined;

  const zoomScale = zoom === 85 ? 0.85 : zoom === 125 ? 1.1 : 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto p-5 sm:max-w-3xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="size-4 text-[#C6A15A]" />
            Export Luxury Business Card PDF · {ownerName}
          </DialogTitle>
          <DialogDescription>
            Export your exact <span className="font-medium text-foreground">{matchedTemplate.name}</span> front &amp;
            reverse design as a one-page luxury PDF with clickable Call, WhatsApp, Email, Website, Save Contact (.vcf)
            and Open Live Digital Card links.
          </DialogDescription>
        </DialogHeader>

        {/* Edition Mode Switcher */}
        <div
          role="tablist"
          aria-label="PDF export edition"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#DECAA8] bg-[#FAF6EE] p-1 sm:grid-cols-4 dark:border-border dark:bg-secondary/50"
        >
          <button
            type="button"
            role="tab"
            aria-selected={pdfMode === "luxury"}
            onClick={() => setPdfMode("luxury")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-xs ${
              pdfMode === "luxury"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Award className="size-3.5 text-[#E5C158] dark:text-current" />
            Luxury One-Page
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pdfMode === "flip"}
            onClick={() => setPdfMode("flip")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-xs ${
              pdfMode === "flip"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Repeat className="size-3.5" />
            Interactive Flip PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pdfMode === "standard"}
            onClick={() => setPdfMode("standard")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-xs ${
              pdfMode === "standard"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="size-3.5" />
            Standard PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pdfMode === "3d"}
            onClick={() => setPdfMode("3d")}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-xs ${
              pdfMode === "3d"
                ? "bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Box className="size-3.5" />
            3D Acrobat (Beta)
          </button>
        </div>

        {!publicShareable && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <Lock className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              This card is currently a private/unpublished draft. You can download and inspect your PDF privately,
              and publish the card as <strong>Public</strong> or <strong>Unlisted</strong> before sharing public PDF links.
            </span>
          </div>
        )}

        {pdfMode === "luxury" ? (
          <>
            {/* Desktop A4 Landscape vs Mobile A4 Portrait Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6A15A]/30 bg-[#111318] px-3 py-2 text-xs text-white">
              <span className="font-medium text-[#E8C982]">
                One-Page Obsidian Studio Layout
              </span>
              <div className="inline-flex rounded-lg border border-[#C6A15A]/35 bg-[#090B10] p-0.5">
                <button
                  type="button"
                  onClick={() => setLuxuryLayout("desktop")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    luxuryLayout === "desktop"
                      ? "bg-[#C6A15A] text-[#090B10]"
                      : "text-[#A7A7A7] hover:text-white"
                  }`}
                >
                  <Monitor className="size-3" /> Desktop · A4 Landscape
                </button>
                <button
                  type="button"
                  onClick={() => setLuxuryLayout("mobile")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    luxuryLayout === "mobile"
                      ? "bg-[#C6A15A] text-[#090B10]"
                      : "text-[#A7A7A7] hover:text-white"
                  }`}
                >
                  <Smartphone className="size-3" /> Mobile · A4 Portrait
                </button>
              </div>
            </div>

            {/* Luxury One-Page Obsidian Preview Stage */}
            <div
              data-testid="pdf-luxury-preview-stage"
              data-layout={luxuryLayout}
              className="rounded-2xl border border-[#C6A15A]/40 bg-[#090B10] p-4 text-white shadow-inner sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[#C6A15A]/20 pb-2 text-[11px]">
                <span className="font-semibold text-[#E8C982]">
                  {luxuryLayout === "desktop"
                    ? "PAGE 1 OF 1 · A4 LANDSCAPE (SIDE-BY-SIDE)"
                    : "PAGE 1 OF 1 · A4 PORTRAIT (STACKED MOBILE)"}
                </span>
                <span className="text-[#A7A7A7]">{matchedTemplate.name}</span>
              </div>

              <div
                className={
                  luxuryLayout === "desktop"
                    ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                    : "mx-auto flex max-w-[340px] flex-col gap-3"
                }
              >
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C6A15A]">
                    Front Side
                  </p>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-[14px] border border-[#C6A15A]/30 shadow-xl">
                    <PhysicalCardFrontFace card={card} tokens={tokens} appearance={appearance} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C6A15A]">
                    Reverse Side · Clickable QR
                  </p>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-[14px] border border-[#C6A15A]/30 shadow-xl">
                    <PhysicalCardBackFace
                      card={card}
                      tokens={tokens}
                      appearance={appearance}
                      interactive={false}
                      qrDataUrl={qrDataUrl}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-3 text-center text-[11px] text-[#A7A7A7]">
                Includes clickable Call, WhatsApp, Email, Website, Directions, Save Contact (.vcf) &amp;{" "}
                <span className="font-semibold text-[#E8C982]">OPEN LIVE DIGITAL CARD →</span>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "luxury", luxuryLayout)}
                className="w-full whitespace-nowrap bg-[#101F3C] text-xs text-white hover:bg-[#19305C] sm:text-sm dark:bg-[#C69A43] dark:text-[#101F3C]"
              >
                {activeOperation === `download-luxury-complete-${luxuryLayout}` ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0 text-[#E5C158] dark:text-[#101F3C]" />
                )}
                {luxuryLayout === "desktop" ? "Download Luxury PDF (Desktop A4)" : "Download Luxury PDF (Mobile A4)"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activeOperation !== null}
                onClick={() =>
                  downloadPdf("complete", "luxury", luxuryLayout === "desktop" ? "mobile" : "desktop")
                }
                className="w-full whitespace-nowrap text-xs sm:text-sm"
              >
                {luxuryLayout === "desktop" ? (
                  <Smartphone className="size-4 shrink-0" />
                ) : (
                  <Monitor className="size-4 shrink-0" />
                )}
                {luxuryLayout === "desktop" ? "Download Mobile A4 Portrait" : "Download Desktop A4 Landscape"}
              </Button>
            </div>
          </>
        ) : pdfMode === "flip" ? (
          <>
            <div
              data-testid="pdf-flip-preview-stage"
              data-side={flipSide}
              className="flex flex-col items-center rounded-2xl border border-[#DECAA8] bg-[#F7F4ED] p-4 shadow-inner sm:p-5 dark:border-border dark:bg-subtle"
            >
              <div className="mb-2.5 flex w-full max-w-[470px] items-center justify-between text-[11px] font-medium text-[#736A5C] dark:text-muted-foreground">
                <span>
                  {flipSide === "front" ? "PAGE 1 OF 2 · EXACT FRONT CARD" : "PAGE 2 OF 2 · EXACT BACK CARD"}
                </span>
                <span>{matchedTemplate.name}</span>
              </div>

              <div className="aspect-[1.75/1] w-full max-w-[470px] overflow-hidden rounded-[18px] shadow-xl">
                {flipSide === "front" ? (
                  <PhysicalCardFrontFace card={card} tokens={tokens} appearance={appearance} />
                ) : (
                  <PhysicalCardBackFace
                    card={card}
                    tokens={tokens}
                    appearance={appearance}
                    interactive={false}
                    qrDataUrl={qrDataUrl}
                  />
                )}
              </div>

              {/* Website-style Flip / Reset / Front / Visit Card preview controls */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
                {flipSide === "front" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFlipSide("front")}
                      className="border-[#DECAA8] bg-white text-[#101F3C] hover:bg-[#FAF6EE]"
                    >
                      <RotateCcw className="size-3.5" /> Reset
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setFlipSide("back")}
                      className="border border-[#C69A43] bg-[#101F3C] text-white hover:bg-[#19305C]"
                    >
                      <Repeat className="size-3.5 text-[#E5C158]" /> Flip
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFlipSide("front")}
                      className="border-[#DECAA8] bg-white text-[#101F3C] hover:bg-[#FAF6EE]"
                    >
                      <ArrowLeft className="size-3.5" /> Front
                    </Button>
                    {publicShareable && (
                      <Button
                        type="button"
                        size="sm"
                        asChild
                        className="border border-[#C69A43] bg-[#101F3C] text-white hover:bg-[#19305C]"
                      >
                        <Link href={`/v/${encodeURIComponent(card.slug)}`} target="_blank">
                          Visit Card <ExternalLink className="size-3.5 text-[#E5C158]" />
                        </Link>
                      </Button>
                    )}
                  </>
                )}
              </div>

              <p className="mt-2 text-center text-[11px] text-[#736A5C] dark:text-muted-foreground">
                {flipSide === "front"
                  ? "Tap Flip to view the reverse side inside any PDF viewer supporting internal page links."
                  : "Phone, WhatsApp, Email, Website, Directions, QR Code & Save Contact (.vcf) are clickable inside the PDF."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "flip")}
                className="w-full whitespace-nowrap bg-[#101F3C] text-xs text-white hover:bg-[#19305C] sm:text-sm dark:bg-[#C69A43] dark:text-[#101F3C]"
              >
                {activeOperation === "download-flip-complete-desktop" || activeOperation === "download-flip-complete-mobile" ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0 text-[#E5C158] dark:text-[#101F3C]" />
                )}
                Download Interactive Flip PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "luxury", luxuryLayout)}
                className="w-full whitespace-nowrap text-xs sm:text-sm"
              >
                <Award className="size-4 shrink-0 text-[#C6A15A]" />
                Download Luxury PDF
              </Button>
            </div>
          </>
        ) : pdfMode === "3d" ? (
          <>
            {/* Compatibility Note Required for Experimental Embedded 3D PDFs */}
            <div className="flex items-start gap-2 rounded-xl border border-[#DECAA8] bg-[#FAF6EE]/80 px-3.5 py-2.5 text-xs text-[#101F3C] dark:border-border dark:bg-secondary/40 dark:text-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-[#C69A43]" />
              <span>
                <strong>Experimental · Best viewed in Adobe Acrobat Reader Desktop.</strong> Browser and mobile PDF
                viewers do not render embedded ECMA-363 U3D annotations; use{" "}
                <strong>Interactive Flip PDF</strong> for universal WhatsApp &amp; mobile sharing.
              </span>
            </div>

            {/* Interactive 3D Card Stage Preview */}
            <div
              data-testid="pdf-3d-preview-stage"
              className="rounded-2xl border border-[#DECAA8] bg-[#F7F4ED] p-3 shadow-inner sm:p-5 dark:border-border dark:bg-subtle"
            >
              <PhysicalBusinessCard3D
                card={card}
                template={matchedTemplate}
                compact
                showControls
              />
            </div>

            {/* Experimental 3D Export Actions */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "3d")}
                className="w-full whitespace-nowrap bg-[#101F3C] text-xs text-white hover:bg-[#19305C] sm:text-sm dark:bg-[#C69A43] dark:text-[#101F3C]"
              >
                {activeOperation === "download-3d-complete" ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0 text-[#E5C158] dark:text-[#101F3C]" />
                )}
                Download 3D Acrobat PDF (Experimental)
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "flip")}
                className="w-full whitespace-nowrap text-xs sm:text-sm"
              >
                <Repeat className="size-4 shrink-0" />
                Download Interactive Flip PDF
              </Button>
            </div>
          </>
        ) : (
          <>
            {/* Preview Toolbar: Page Switcher + Zoom + Format */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E9DDCC] bg-[#FAF6EE] px-3 py-2 dark:border-border dark:bg-secondary/50">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={pageNumber === 1}
              onClick={() => setPageNumber(1)}
              aria-label="Previous PDF page"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <div className="inline-flex rounded-full border border-[#DECAA8] bg-white p-0.5 text-xs dark:border-border dark:bg-background">
              <button
                type="button"
                onClick={() => setPageNumber(1)}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  pageNumber === 1
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Page 1 · Front
              </button>
              <button
                type="button"
                onClick={() => setPageNumber(2)}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  pageNumber === 2
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Page 2 · Back
              </button>
            </div>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={pageNumber === 2}
              onClick={() => setPageNumber(2)}
              aria-label="Next PDF page"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Zoom Controls */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#DECAA8] bg-white px-1.5 py-0.5 text-xs dark:border-border dark:bg-background">
              <button
                type="button"
                aria-label="Zoom out PDF preview"
                onClick={() => setZoom((z) => (z === 125 ? 100 : 85))}
                disabled={zoom === 85}
                className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
              >
                <ZoomOut className="size-3.5" />
              </button>
              <span className="min-w-9 text-center font-mono text-[11px] font-medium">{zoom}%</span>
              <button
                type="button"
                aria-label="Zoom in PDF preview"
                onClick={() => setZoom((z) => (z === 85 ? 100 : 125))}
                disabled={zoom === 125}
                className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
              >
                <ZoomIn className="size-3.5" />
              </button>
            </div>

            {/* Format Selector */}
            <div className="inline-flex rounded-lg border border-[#DECAA8] bg-white p-0.5 text-[11px] dark:border-border dark:bg-background">
              <button
                type="button"
                onClick={() => setFormat("digital")}
                className={`rounded-md px-2 py-1 font-medium transition ${
                  format === "digital"
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Digital PDF
              </button>
              <button
                type="button"
                onClick={() => setFormat("print")}
                className={`rounded-md px-2 py-1 font-medium transition ${
                  format === "print"
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Print + Bleed
              </button>
            </div>
          </div>
        </div>

        {/* Two-Page Studio Sheet Visual Preview */}
        <div
          data-testid="pdf-preview-sheet"
          data-page={pageNumber}
          data-format={format}
          className="relative flex flex-col items-center justify-center overflow-x-auto rounded-2xl border border-[#DECAA8] bg-[#F7F4ED] p-4 shadow-inner sm:p-6 dark:border-border dark:bg-subtle"
        >
          <div
            className="w-full max-w-[490px] transition-transform duration-200"
            style={{ transform: `scale(${zoomScale})`, transformOrigin: "center center" }}
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#736A5C] dark:text-muted-foreground">
              <span>
                {pageNumber === 1 ? "PAGE 1 OF 2 · FRONT SIDE" : "PAGE 2 OF 2 · BACK SIDE"}
              </span>
              <span>{format === "print" ? "3.5 × 2 in + Bleed & Crop Marks" : "Interactive Sharing Sheet"}</span>
            </div>

            <div
              className={`relative aspect-[1.75/1] w-full overflow-hidden rounded-[18px] shadow-xl ${
                format === "print" ? "ring-2 ring-dashed ring-[#C69A43]/60 ring-offset-4 ring-offset-[#F7F4ED]" : ""
              }`}
            >
              {pageNumber === 1 ? (
                <PhysicalCardFrontFace card={card} tokens={tokens} appearance={appearance} />
              ) : (
                <PhysicalCardBackFace
                  card={card}
                  tokens={tokens}
                  appearance={appearance}
                  interactive={false}
                  qrDataUrl={qrDataUrl}
                />
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#736A5C] dark:text-muted-foreground">
              <span>
                {pageNumber === 1
                  ? "Open page 2 to view the reverse side."
                  : "Phone, WhatsApp, Email, Website, Socials & Save Contact (.vcf) are clickable inside PDF."}
              </span>
            </div>
          </div>
        </div>

            {/* Primary Export Actions */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button
                type="button"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("complete", "standard")}
                className="w-full whitespace-nowrap bg-[#101F3C] text-xs text-white hover:bg-[#19305C] sm:text-sm dark:bg-[#C69A43] dark:text-[#101F3C]"
              >
                {activeOperation?.startsWith("download-standard-complete") ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0 text-[#E5C158] dark:text-[#101F3C]" />
                )}
                Download Complete Card
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("front", "standard")}
                className="w-full whitespace-nowrap text-xs sm:text-sm"
              >
                {activeOperation?.startsWith("download-standard-front") ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0" />
                )}
                Download Front Side
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activeOperation !== null}
                onClick={() => downloadPdf("back", "standard")}
                className="w-full whitespace-nowrap text-xs sm:text-sm"
              >
                {activeOperation?.startsWith("download-standard-back") ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="size-4 shrink-0" />
                )}
                Download Back Side
              </Button>
            </div>
          </>
        )}

        {/* Preview Raw PDF + Share Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" asChild>
              <a
                href={buildPdfEndpoint("complete", false, pdfMode)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FileText className="size-3.5" /> {pdfMode === "3d" ? "Preview 3D PDF" : "Preview PDF"}
              </a>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={activeOperation !== null}
              onClick={handleSharePdfFile}
            >
              {activeOperation === "share" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Share2 className="size-3.5" />
              )}
              Share PDF
            </Button>
          </div>

          {publicShareable && (
            <div className="flex flex-wrap items-center gap-1.5">
              {whatsappPdfHref && (
                <Button type="button" size="xs" variant="outline" asChild>
                  <a href={whatsappPdfHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon className="size-3 text-emerald-600" /> WhatsApp Link
                  </a>
                </Button>
              )}
              <Button type="button" size="xs" variant="outline" onClick={handleCopyPdfLink}>
                {copiedLink ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copiedLink ? "Copied" : "Copy PDF Link"}
              </Button>
              {emailShareHref && (
                <Button type="button" size="xs" variant="outline" asChild>
                  <a href={emailShareHref}>
                    <Mail className="size-3" /> Email
                  </a>
                </Button>
              )}
              <Button type="button" size="xs" variant="secondary" asChild>
                <Link href={`/v/${encodeURIComponent(card.slug)}`} target="_blank">
                  View Live 3D Card <ExternalLink className="size-3" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
