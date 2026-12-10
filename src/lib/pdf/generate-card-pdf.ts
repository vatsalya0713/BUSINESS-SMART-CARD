import {
  PDFArray,
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  PDFName,
  PDFString,
  type RGB,
  StandardFonts,
  rgb,
} from "pdf-lib";
import QRCode from "qrcode";

import { publicCardUrl, siteConfig } from "@/config/site";
import { initials } from "@/lib/format";
import { getSafeOgImageAssetUrl } from "@/lib/og/card-og";
import {
  directionsHref,
  isValidEmail,
  mailtoHref,
  prettyUrl,
  telHref,
  toSafeWebUrl,
  whatsappHref,
} from "@/lib/safe-url";
import { buildWhatsAppPdfContactMessage } from "@/lib/share";
import type { BusinessCard, CardPublicView } from "@/types";

import { type PdfMotifStyle, type PdfTemplateTheme, resolvePdfTemplateTheme } from "./pdf-templates";

export type CardPdfSide = "complete" | "front" | "back";
export type CardPdfFormat = "digital" | "print";

export interface GenerateCardPdfOptions {
  origin?: string;
  side?: CardPdfSide;
  format?: CardPdfFormat;
  useCache?: boolean;
}

export interface GeneratedCardPdf {
  bytes: Uint8Array;
  filename: string;
  version: string;
  pageCount: number;
  side: CardPdfSide;
  format: CardPdfFormat;
}

const MAX_ASSET_BYTES = 1_572_864;
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/jpg"]);

const PDF_CACHE_MAX_ENTRIES = 40;
const pdfCache = new Map<string, GeneratedCardPdf>();

const STUDIO_IVORY = rgb(247 / 255, 244 / 255, 237 / 255);
const STUDIO_NAVY = rgb(16 / 255, 31 / 255, 60 / 255);
const STUDIO_GOLD = rgb(198 / 255, 154 / 255, 67 / 255);
const STUDIO_MUTED = rgb(92 / 255, 83 / 255, 70 / 255);
const STUDIO_BORDER = rgb(222 / 255, 202 / 255, 168 / 255);
const STUDIO_SHADOW = rgb(219 / 255, 210 / 255, 195 / 255);
const WHITE = rgb(1, 1, 1);

/**
 * Normalizes strings for PDF StandardFonts (WinAnsi) so typography stays crisp
 * and non-WinAnsi characters never cause font encoding errors.
 */
export function sanitizePdfText(input: string | undefined | null, maxLen = 180): string {
  const normalized = (input ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[•·]/g, "|")
    .replace(/\s+/g, " ")
    .trim();

  let asciiSafe = "";
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      asciiSafe += normalized[i];
    }
  }

  asciiSafe = asciiSafe.replace(/\s+/g, " ").trim();
  if (asciiSafe.length <= maxLen) return asciiSafe;
  return `${asciiSafe.slice(0, Math.max(1, maxLen - 3)).trimEnd()}...`;
}

function wrapText(value: string, maxCharsPerLine: number, maxLines: number): string[] {
  const clean = sanitizePdfText(value, maxCharsPerLine * maxLines + 20);
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxCharsPerLine) {
      current = next;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines) break;
      current = word.slice(0, maxCharsPerLine);
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

/**
 * Generates a clean public PDF filename from the card holder's name and options.
 */
export function buildCardPdfFilename(
  card: Pick<CardPublicView, "profile" | "name" | "slug">,
  side: CardPdfSide = "complete",
  format: CardPdfFormat = "digital",
): string {
  const baseName = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const safeBase = baseName || "Digital";
  const sidePart = side === "front" ? "-Front" : side === "back" ? "-Back" : "";
  const formatPart = format === "print" ? "-Print" : "";
  return `${safeBase}-Business-Card${sidePart}${formatPart}.pdf`;
}

/**
 * Deterministic version hash derived strictly from published visual + public contact fields.
 * Changes on republication so cached PDFs invalidate automatically.
 */
export function computeCardPdfVersion(
  card: CardPublicView,
  side: CardPdfSide = "complete",
  format: CardPdfFormat = "digital",
): string {
  const source = JSON.stringify([
    side,
    format,
    card.slug,
    card.publishedAt ?? "",
    card.templateId,
    card.templateVersion ?? "1.0.0",
    card.profile.fullName,
    card.profile.designation,
    card.profile.photoUrl ?? "",
    card.business.companyName,
    card.business.logoUrl ?? "",
    card.business.tagline ?? "",
    card.contact.phone ?? "",
    card.contact.whatsapp ?? "",
    card.contact.email ?? "",
    card.contact.website ?? "",
    card.contact.address ?? "",
    card.contact.mapQuery ?? "",
    card.socials.filter((s) => Boolean(toSafeWebUrl(s.url))).map((s) => [s.platform, s.url]),
    card.theme.primaryColor ?? "",
    card.theme.accentColor ?? "",
    card.theme.cardFinish ?? "",
    card.theme.cardMaterialPreset ?? "",
  ]);

  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function addPdfUriLinkAnnotation(
  pdfDoc: PDFDocument,
  page: PDFPage,
  rect: [number, number, number, number],
  uri: string,
) {
  const annotDict = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(uri),
    },
  });
  const annotRef = pdfDoc.context.register(annotDict);
  const existing = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (existing) {
    existing.push(annotRef);
  } else {
    page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([annotRef]));
  }
}

async function fetchSafeEmbeddedImage(
  pdfDoc: PDFDocument,
  rawUrl?: string,
): Promise<PDFImage | null> {
  const safeUrl = getSafeOgImageAssetUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const res = await fetch(safeUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return null;

    const mime = (res.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
    if (!mime || !ALLOWED_IMAGE_MIME.has(mime)) return null;

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_ASSET_BYTES) return null;

    if (mime === "image/png") {
      return await pdfDoc.embedPng(bytes);
    }
    return await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
}

function drawNfcWaveArcs(page: PDFPage, x: number, y: number, color: RGB, scale = 1) {
  for (let i = 1; i <= 3; i += 1) {
    const r = (3.5 + i * 2.8) * scale;
    page.drawCircle({
      x,
      y,
      size: r,
      borderColor: color,
      borderWidth: 0.9 * scale,
      borderOpacity: Math.max(0.35, 0.9 - i * 0.16),
    });
  }
}

function drawTemplateMotif(
  page: PDFPage,
  motif: PdfMotifStyle,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  theme: PdfTemplateTheme,
  scale = 1,
) {
  switch (motif) {
    case "side-band":
      page.drawRectangle({
        x: cardX,
        y: cardY,
        width: 5 * scale,
        height: cardH,
        color: theme.accent,
      });
      break;
    case "editorial-rule":
      page.drawRectangle({
        x: cardX + 14 * scale,
        y: cardY + 14 * scale,
        width: 2 * scale,
        height: cardH - 28 * scale,
        color: theme.accent,
      });
      break;
    case "heritage-frame":
      page.drawRectangle({
        x: cardX + 10 * scale,
        y: cardY + 10 * scale,
        width: cardW - 20 * scale,
        height: cardH - 20 * scale,
        borderColor: theme.accent,
        borderWidth: 0.8 * scale,
        borderOpacity: 0.45,
      });
      break;
    case "precision-ticks":
      for (let i = 0; i < 7; i += 1) {
        page.drawLine({
          start: { x: cardX + (32 + i * 38) * scale, y: cardY + cardH - 8 * scale },
          end: { x: cardX + (32 + i * 38) * scale, y: cardY + cardH - (i === 0 ? 15 : 12) * scale },
          color: theme.accent,
          thickness: 0.9 * scale,
          opacity: 0.45,
        });
      }
      break;
    case "terminal-bar":
      page.drawRectangle({
        x: cardX,
        y: cardY + cardH - 3.5 * scale,
        width: cardW * 0.72,
        height: 3.5 * scale,
        color: theme.accent,
      });
      break;
    case "minimal-arc":
      page.drawCircle({
        x: cardX + cardW - 36 * scale,
        y: cardY + 34 * scale,
        size: 56 * scale,
        borderColor: theme.accent,
        borderWidth: 1.2 * scale,
        borderOpacity: 0.18,
      });
      break;
    case "foil-wave":
    default:
      for (let i = 0; i < 3; i += 1) {
        const yOffset = (16 + i * 5.5) * scale;
        page.drawLine({
          start: { x: cardX + cardW * 0.56, y: cardY + yOffset - 10 * scale },
          end: { x: cardX + cardW, y: cardY + yOffset + 18 * scale },
          color: theme.accent,
          thickness: (1.0 - i * 0.22) * scale,
          opacity: 0.3 - i * 0.08,
        });
      }
      break;
  }
}

function drawCropMarks(page: PDFPage, trimX: number, trimY: number, trimW: number, trimH: number) {
  const len = 6;
  const gap = 2;
  const corners: Array<[number, number, number, number]> = [
    [trimX, trimY, -1, -1],
    [trimX + trimW, trimY, 1, -1],
    [trimX, trimY + trimH, -1, 1],
    [trimX + trimW, trimY + trimH, 1, 1],
  ];

  for (const [cx, cy, dx, dy] of corners) {
    page.drawLine({
      start: { x: cx + dx * gap, y: cy },
      end: { x: cx + dx * (gap + len), y: cy },
      color: STUDIO_NAVY,
      thickness: 0.5,
    });
    page.drawLine({
      start: { x: cx, y: cy + dy * gap },
      end: { x: cx, y: cy + dy * (gap + len) },
      color: STUDIO_NAVY,
      thickness: 0.5,
    });
  }
}

interface PdfFonts {
  sans: PDFFont;
  sansBold: PDFFont;
  serif: PDFFont;
  serifBold: PDFFont;
  mono: PDFFont;
  monoBold: PDFFont;
}

function pickFonts(theme: PdfTemplateTheme, fonts: PdfFonts): { regular: PDFFont; bold: PDFFont } {
  if (theme.fontFamily === "serif") {
    return { regular: fonts.serif, bold: fonts.serifBold };
  }
  if (theme.fontFamily === "mono") {
    return { regular: fonts.mono, bold: fonts.monoBold };
  }
  return { regular: fonts.sans, bold: fonts.sansBold };
}

function drawStudioChrome(
  pdfDoc: PDFDocument,
  page: PDFPage,
  fonts: PdfFonts,
  theme: PdfTemplateTheme,
  pageW: number,
  pageH: number,
  cardY: number,
  pageLabel: string,
  footerHint: string,
  publicUrl: string,
) {
  page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: STUDIO_IVORY });

  // Top left Business Smart Card brand mark
  page.drawRectangle({
    x: 61,
    y: pageH - 42,
    width: 22,
    height: 22,
    color: STUDIO_NAVY,
  });
  page.drawText("B", {
    x: 68.5,
    y: pageH - 35.5,
    size: 11,
    font: fonts.serifBold,
    color: STUDIO_GOLD,
  });
  page.drawText("Business Smart Card", {
    x: 91,
    y: pageH - 31,
    size: 11,
    font: fonts.sansBold,
    color: STUDIO_NAVY,
  });
  page.drawText("DIGITAL BUSINESS IDENTITY", {
    x: 91,
    y: pageH - 41,
    size: 7,
    font: fonts.sansBold,
    color: STUDIO_GOLD,
  });

  // Top right edition + page indicator pill
  const topPillText = sanitizePdfText(`${pageLabel} | ${theme.editionLabel}`, 38);
  const pillW = Math.max(138, topPillText.length * 5.2 + 24);
  page.drawRectangle({
    x: pageW - 61 - pillW,
    y: pageH - 40,
    width: pillW,
    height: 20,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 0.8,
  });
  page.drawText(topPillText, {
    x: pageW - 61 - pillW + 10,
    y: pageH - 33,
    size: 7.5,
    font: fonts.sansBold,
    color: STUDIO_NAVY,
  });

  // Soft studio shadow behind card
  page.drawRectangle({
    x: 65,
    y: cardY - 5,
    width: 490,
    height: 280,
    color: STUDIO_SHADOW,
  });

  // Bottom instruction + clickable Open Live 3D Card CTA
  page.drawText(footerHint, {
    x: 61,
    y: 25,
    size: 8.5,
    font: fonts.sans,
    color: STUDIO_MUTED,
  });

  const ctaW = 148;
  const ctaH = 22;
  const ctaX = pageW - 61 - ctaW;
  const ctaY = 18;
  page.drawRectangle({
    x: ctaX,
    y: ctaY,
    width: ctaW,
    height: ctaH,
    color: STUDIO_NAVY,
    borderColor: STUDIO_GOLD,
    borderWidth: 0.8,
  });
  page.drawText("Open Live 3D Card ->", {
    x: ctaX + 18,
    y: ctaY + 7.5,
    size: 8.5,
    font: fonts.sansBold,
    color: WHITE,
  });
  addPdfUriLinkAnnotation(pdfDoc, page, [ctaX, ctaY, ctaX + ctaW, ctaY + ctaH], publicUrl);
}

function drawFrontCardContent(params: {
  pdfDoc: PDFDocument;
  page: PDFPage;
  card: CardPublicView;
  theme: PdfTemplateTheme;
  fonts: PdfFonts;
  avatarImg: PDFImage | null;
  logoImg: PDFImage | null;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  scale: number;
  publicUrl: string;
}) {
  const { pdfDoc, page, card, theme, fonts, avatarImg, logoImg, cardX, cardY, cardW, cardH, scale, publicUrl } =
    params;
  const { regular, bold } = pickFonts(theme, fonts);

  // Card surface + accent bar
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: theme.surface,
    borderColor: theme.border,
    borderWidth: 1.2 * scale,
  });
  page.drawRectangle({
    x: cardX,
    y: cardY + cardH - 5 * scale,
    width: cardW,
    height: 5 * scale,
    color: theme.accent,
  });

  drawTemplateMotif(page, theme.motif, cardX, cardY, cardW, cardH, theme, scale);

  const companyName = sanitizePdfText(card.business.companyName, 42);
  const fullName = sanitizePdfText(card.profile.fullName || card.name || "Digital Business Card", 40);
  const designation = sanitizePdfText(card.profile.designation, 52);
  const tagline = sanitizePdfText(card.business.tagline, 96);

  // Top bar: Logo + Company Name + Edition / NFC
  const topY = cardY + cardH - 46 * scale;
  const logoSize = 28 * scale;
  const logoX = cardX + 28 * scale;

  if (logoImg) {
    page.drawImage(logoImg, {
      x: logoX,
      y: topY,
      width: logoSize,
      height: logoSize,
    });
  } else {
    page.drawRectangle({
      x: logoX,
      y: topY,
      width: logoSize,
      height: logoSize,
      color: theme.pillBg,
      borderColor: theme.border,
      borderWidth: 0.9 * scale,
    });
    const compInit = sanitizePdfText(initials(companyName || fullName) || "B", 2);
    page.drawText(compInit, {
      x: logoX + 7 * scale,
      y: topY + 9 * scale,
      size: 11 * scale,
      font: bold,
      color: theme.accent,
    });
  }

  const compLabelX = logoX + logoSize + 10 * scale;
  if (companyName) {
    page.drawText(companyName.toUpperCase(), {
      x: compLabelX,
      y: topY + 15 * scale,
      size: 10.5 * scale,
      font: fonts.sansBold,
      color: theme.accent,
    });
  }
  page.drawText(theme.editionLabel, {
    x: compLabelX,
    y: topY + 4 * scale,
    size: 7.5 * scale,
    font: fonts.sansBold,
    color: theme.muted,
  });

  drawNfcWaveArcs(page, cardX + cardW - 34 * scale, topY + 14 * scale, theme.accent, scale);

  // Main Identity Block: Profile photo or Initials + Name + Designation + Tagline
  const avatarSize = 66 * scale;
  const avatarX = cardX + 28 * scale;
  const avatarY = cardY + 108 * scale;

  if (avatarImg) {
    page.drawImage(avatarImg, {
      x: avatarX,
      y: avatarY,
      width: avatarSize,
      height: avatarSize,
    });
    page.drawRectangle({
      x: avatarX,
      y: avatarY,
      width: avatarSize,
      height: avatarSize,
      borderColor: theme.accent,
      borderWidth: 1.5 * scale,
    });
  } else {
    page.drawCircle({
      x: avatarX + avatarSize / 2,
      y: avatarY + avatarSize / 2,
      size: avatarSize / 2,
      color: theme.pillBg,
      borderColor: theme.accent,
      borderWidth: 1.4 * scale,
    });
    const personInit = sanitizePdfText(initials(fullName) || "BC", 2);
    page.drawText(personInit, {
      x: avatarX + avatarSize / 2 - 12 * scale,
      y: avatarY + avatarSize / 2 - 7 * scale,
      size: 19 * scale,
      font: bold,
      color: theme.accent,
    });
  }

  const textX = avatarX + avatarSize + 18 * scale;
  let cursorY = avatarY + avatarSize - 18 * scale;
  const nameFontSize = fullName.length > 26 ? 19 * scale : 23 * scale;
  page.drawText(fullName, {
    x: textX,
    y: cursorY,
    size: nameFontSize,
    font: bold,
    color: theme.text,
  });

  if (designation) {
    cursorY -= 19 * scale;
    page.drawText(designation, {
      x: textX,
      y: cursorY,
      size: 12 * scale,
      font: fonts.sansBold,
      color: theme.accent,
    });
  }

  if (tagline) {
    cursorY -= 16 * scale;
    const tagLines = wrapText(tagline, 46, 2);
    for (const line of tagLines) {
      page.drawText(line, {
        x: textX,
        y: cursorY,
        size: 9.5 * scale,
        font: regular,
        color: theme.muted,
      });
      cursorY -= 12 * scale;
    }
  }

  // Bottom strip with clickable public card URL
  const footerLineY = cardY + 46 * scale;
  page.drawLine({
    start: { x: cardX + 28 * scale, y: footerLineY },
    end: { x: cardX + cardW - 28 * scale, y: footerLineY },
    color: theme.border,
    thickness: 0.7 * scale,
  });

  const displayUrl = sanitizePdfText(publicUrl.replace(/^https?:\/\//i, ""), 52);
  const urlX = cardX + 28 * scale;
  const urlY = cardY + 21 * scale;
  page.drawText(displayUrl, {
    x: urlX,
    y: urlY,
    size: 9 * scale,
    font: fonts.mono,
    color: theme.muted,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [urlX, urlY - 3 * scale, urlX + Math.min(270 * scale, displayUrl.length * 5.6 * scale + 8), urlY + 12 * scale],
    publicUrl,
  );

  // Subtle right badge on front footer
  const badgeW = 104 * scale;
  const badgeH = 18 * scale;
  const badgeX = cardX + cardW - 28 * scale - badgeW;
  const badgeY = cardY + 15 * scale;
  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: theme.pillBg,
    borderColor: theme.border,
    borderWidth: 0.7 * scale,
  });
  page.drawText("VIEW INTERACTIVE", {
    x: badgeX + 11 * scale,
    y: badgeY + 6 * scale,
    size: 7.5 * scale,
    font: fonts.sansBold,
    color: theme.pillText,
  });
  addPdfUriLinkAnnotation(pdfDoc, page, [badgeX, badgeY, badgeX + badgeW, badgeY + badgeH], publicUrl);
}

function drawBackCardContent(params: {
  pdfDoc: PDFDocument;
  page: PDFPage;
  card: CardPublicView;
  theme: PdfTemplateTheme;
  fonts: PdfFonts;
  qrImg: PDFImage;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  scale: number;
  publicUrl: string;
  vcardUrl: string;
}) {
  const { pdfDoc, page, card, theme, fonts, qrImg, cardX, cardY, cardW, cardH, scale, publicUrl, vcardUrl } =
    params;

  // Card surface + accent bar
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: theme.surface,
    borderColor: theme.border,
    borderWidth: 1.2 * scale,
  });
  page.drawRectangle({
    x: cardX,
    y: cardY + cardH - 5 * scale,
    width: cardW,
    height: 5 * scale,
    color: theme.accent,
  });

  const companyHeader = sanitizePdfText(card.business.companyName || card.profile.fullName || card.name, 40).toUpperCase();
  const headerY = cardY + cardH - 31 * scale;
  page.drawText(companyHeader, {
    x: cardX + 28 * scale,
    y: headerY,
    size: 10 * scale,
    font: fonts.sansBold,
    color: theme.accent,
  });
  drawNfcWaveArcs(page, cardX + cardW - 34 * scale, headerY + 3 * scale, theme.accent, scale);

  page.drawLine({
    start: { x: cardX + 28 * scale, y: cardY + cardH - 42 * scale },
    end: { x: cardX + cardW - 28 * scale, y: cardY + cardH - 42 * scale },
    color: theme.border,
    thickness: 0.7 * scale,
  });

  // Left Column: QR Code Plate + Scan label + Clickable Save Contact button
  const qrBoxSize = 114 * scale;
  const qrBoxX = cardX + 28 * scale;
  const qrBoxY = cardY + 104 * scale;

  page.drawRectangle({
    x: qrBoxX,
    y: qrBoxY,
    width: qrBoxSize,
    height: qrBoxSize,
    color: WHITE,
    borderColor: theme.border,
    borderWidth: 1 * scale,
  });
  page.drawImage(qrImg, {
    x: qrBoxX + 6 * scale,
    y: qrBoxY + 6 * scale,
    width: qrBoxSize - 12 * scale,
    height: qrBoxSize - 12 * scale,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [qrBoxX, qrBoxY, qrBoxX + qrBoxSize, qrBoxY + qrBoxSize],
    publicUrl,
  );

  page.drawText("SCAN TO CONNECT", {
    x: qrBoxX + 16 * scale,
    y: qrBoxY - 13 * scale,
    size: 7.5 * scale,
    font: fonts.sansBold,
    color: theme.muted,
  });

  // Clickable Save Contact (.vcf) button
  const saveW = qrBoxSize;
  const saveH = 22 * scale;
  const saveX = qrBoxX;
  const saveY = cardY + 62 * scale;
  page.drawRectangle({
    x: saveX,
    y: saveY,
    width: saveW,
    height: saveH,
    color: theme.accent,
  });
  page.drawText("Save Contact (.vcf)", {
    x: saveX + 12 * scale,
    y: saveY + 7.5 * scale,
    size: 8.5 * scale,
    font: fonts.sansBold,
    color: theme.isDark ? STUDIO_NAVY : WHITE,
  });
  addPdfUriLinkAnnotation(pdfDoc, page, [saveX, saveY, saveX + saveW, saveY + saveH], vcardUrl);

  // Right Column: Validated Clickable Contact Action Rows
  const contactX = cardX + 164 * scale;
  const contactW = cardW - 192 * scale;
  const fullName = card.profile.fullName || card.name || "Owner";

  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(card.contact.whatsapp, buildWhatsAppPdfContactMessage(fullName));
  const mail = mailtoHref(
    card.contact.email,
    `Enquiry for ${card.business.companyName || fullName}`,
  );
  const web = toSafeWebUrl(card.contact.website);
  const maps = directionsHref(card.contact.mapQuery || card.contact.address);

  const actions: Array<{ tag: string; label: string; href: string }> = [];
  if (tel && card.contact.phone) {
    actions.push({ tag: "CALL", label: sanitizePdfText(card.contact.phone, 34), href: tel });
  }
  if (wa && card.contact.whatsapp) {
    actions.push({ tag: "WHATSAPP", label: sanitizePdfText(card.contact.whatsapp, 34), href: wa });
  }
  if (mail && card.contact.email && isValidEmail(card.contact.email)) {
    actions.push({ tag: "EMAIL", label: sanitizePdfText(card.contact.email, 38), href: mail });
  }
  if (web && card.contact.website) {
    actions.push({ tag: "WEBSITE", label: sanitizePdfText(prettyUrl(card.contact.website), 38), href: web });
  }
  if (maps && (card.contact.address || card.contact.mapQuery)) {
    actions.push({
      tag: "DIRECTIONS",
      label: sanitizePdfText(card.contact.address || card.contact.mapQuery, 38),
      href: maps,
    });
  }

  let rowY = cardY + cardH - 72 * scale;
  const rowH = 21 * scale;
  const rowGap = 25 * scale;

  for (const act of actions.slice(0, 5)) {
    page.drawRectangle({
      x: contactX,
      y: rowY,
      width: contactW,
      height: rowH,
      color: theme.pillBg,
      borderColor: theme.border,
      borderWidth: 0.6 * scale,
    });
    page.drawText(act.tag, {
      x: contactX + 8 * scale,
      y: rowY + 7 * scale,
      size: 7 * scale,
      font: fonts.sansBold,
      color: theme.accent,
    });
    page.drawText(act.label, {
      x: contactX + 68 * scale,
      y: rowY + 6.5 * scale,
      size: 8.8 * scale,
      font: fonts.sansBold,
      color: theme.text,
    });
    addPdfUriLinkAnnotation(
      pdfDoc,
      page,
      [contactX, rowY, contactX + contactW, rowY + rowH],
      act.href,
    );
    rowY -= rowGap;
  }

  if (actions.length === 0) {
    page.drawText("Connect digitally via QR code or online link", {
      x: contactX,
      y: cardY + cardH - 86 * scale,
      size: 10 * scale,
      font: fonts.sansBold,
      color: theme.text,
    });
  }

  // Clickable Social Media Pills (only validated URLs)
  const safeSocials = card.socials
    .map((s) => ({ platform: s.platform, safeUrl: toSafeWebUrl(s.url) }))
    .filter((s): s is { platform: typeof s.platform; safeUrl: string } => Boolean(s.safeUrl))
    .slice(0, 4);

  if (safeSocials.length > 0) {
    let sx = contactX;
    const sy = cardY + 56 * scale;
    const sh = 17 * scale;
    for (const s of safeSocials) {
      const label = sanitizePdfText(s.platform.toUpperCase(), 12);
      const sw = Math.max(48 * scale, (label.length * 5 + 16) * scale);
      if (sx + sw > cardX + cardW - 24 * scale) break;
      page.drawRectangle({
        x: sx,
        y: sy,
        width: sw,
        height: sh,
        color: theme.pillBg,
        borderColor: theme.accent,
        borderWidth: 0.6 * scale,
      });
      page.drawText(label, {
        x: sx + 8 * scale,
        y: sy + 5.5 * scale,
        size: 7 * scale,
        font: fonts.sansBold,
        color: theme.pillText,
      });
      addPdfUriLinkAnnotation(pdfDoc, page, [sx, sy, sx + sw, sy + sh], s.safeUrl);
      sx += sw + 6 * scale;
    }
  }

  // Bottom strip: Clickable canonical profile URL + View Online 3D button
  const footerLineY = cardY + 42 * scale;
  page.drawLine({
    start: { x: cardX + 28 * scale, y: footerLineY },
    end: { x: cardX + cardW - 28 * scale, y: footerLineY },
    color: theme.border,
    thickness: 0.7 * scale,
  });

  const shortSlug = sanitizePdfText(`/${card.slug}`, 32);
  page.drawText(shortSlug, {
    x: cardX + 28 * scale,
    y: cardY + 19 * scale,
    size: 8.8 * scale,
    font: fonts.mono,
    color: theme.muted,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [cardX + 28 * scale, cardY + 14 * scale, cardX + 220 * scale, cardY + 32 * scale],
    publicUrl,
  );

  const linkBtnW = 122 * scale;
  const linkBtnH = 18 * scale;
  const linkBtnX = cardX + cardW - 28 * scale - linkBtnW;
  const linkBtnY = cardY + 13 * scale;
  page.drawRectangle({
    x: linkBtnX,
    y: linkBtnY,
    width: linkBtnW,
    height: linkBtnH,
    color: theme.pillBg,
    borderColor: theme.border,
    borderWidth: 0.7 * scale,
  });
  page.drawText("OPEN 3D CARD ONLINE", {
    x: linkBtnX + 10 * scale,
    y: linkBtnY + 6 * scale,
    size: 7.5 * scale,
    font: fonts.sansBold,
    color: theme.pillText,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [linkBtnX, linkBtnY, linkBtnX + linkBtnW, linkBtnY + linkBtnH],
    publicUrl,
  );
}

/**
 * Generates an interactive two-sided vector + embedded-image PDF for a Business Smart Card
 * with real PDF URI hyperlink annotations for phone, WhatsApp, email, website, directions,
 * social links, downloadable vCard endpoint, and the live 3D public card page.
 */
export async function generateInteractiveCardPdf(
  card: BusinessCard | CardPublicView,
  options: GenerateCardPdfOptions = {},
): Promise<GeneratedCardPdf> {
  const side: CardPdfSide = options.side ?? "complete";
  const format: CardPdfFormat = options.format ?? "digital";
  const origin = (options.origin?.trim() || siteConfig.url).replace(/\/+$/, "");
  const version = computeCardPdfVersion(card, side, format);
  const cacheKey = `${card.slug}:${version}:${side}:${format}:${origin}`;

  if (options.useCache !== false) {
    const cached = pdfCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const publicUrl = publicCardUrl(card.slug, origin);
  const vcardUrl = `${origin}/api/cards/${encodeURIComponent(card.slug)}/vcard`;
  const filename = buildCardPdfFilename(card, side, format);
  const theme = resolvePdfTemplateTheme(card);

  const pdfDoc = await PDFDocument.create();
  const fullName = sanitizePdfText(card.profile.fullName || card.name, 70) || "Digital Business Card";
  pdfDoc.setTitle(`${fullName} - Digital Business Card`);
  pdfDoc.setAuthor(fullName);
  pdfDoc.setSubject(
    sanitizePdfText(
      `${card.profile.designation || ""} ${card.business.companyName || ""}`.trim() ||
        "Interactive Digital Business Card",
      120,
    ),
  );
  pdfDoc.setCreator("Business Smart Card");
  pdfDoc.setProducer("Business Smart Card PDF Engine");

  const fonts: PdfFonts = {
    sans: await pdfDoc.embedFont(StandardFonts.Helvetica),
    sansBold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    serif: await pdfDoc.embedFont(StandardFonts.TimesRoman),
    serifBold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
    mono: await pdfDoc.embedFont(StandardFonts.Courier),
    monoBold: await pdfDoc.embedFont(StandardFonts.CourierBold),
  };

  const qrPngBytes = await QRCode.toBuffer(publicUrl, {
    type: "png",
    errorCorrectionLevel: "H",
    width: 420,
    margin: 2,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
  const qrImg = await pdfDoc.embedPng(qrPngBytes);

  const [avatarImg, logoImg] = await Promise.all([
    side === "back" ? Promise.resolve(null) : fetchSafeEmbeddedImage(pdfDoc, card.profile.photoUrl),
    side === "back" ? Promise.resolve(null) : fetchSafeEmbeddedImage(pdfDoc, card.business.logoUrl),
  ]);

  const isPrint = format === "print";
  const pageW = isPrint ? 270 : 612;
  const pageH = isPrint ? 162 : 396;
  const cardX = isPrint ? 9 : 61;
  const cardY = isPrint ? 9 : 58;
  const cardW = isPrint ? 252 : 490;
  const cardH = isPrint ? 144 : 280;
  const scale = cardW / 490;

  if (side === "complete" || side === "front") {
    const frontPage = pdfDoc.addPage([pageW, pageH]);
    if (!isPrint) {
      drawStudioChrome(
        pdfDoc,
        frontPage,
        fonts,
        theme,
        pageW,
        pageH,
        cardY,
        side === "complete" ? "PAGE 1 OF 2 | FRONT" : "FRONT SIDE",
        side === "complete"
          ? "Open page 2 to view the reverse side and clickable contact links."
          : "Click the card link or button to open the live 3D card online.",
        publicUrl,
      );
    } else {
      frontPage.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: theme.surface });
    }

    drawFrontCardContent({
      pdfDoc,
      page: frontPage,
      card,
      theme,
      fonts,
      avatarImg,
      logoImg,
      cardX,
      cardY,
      cardW,
      cardH,
      scale,
      publicUrl,
    });

    if (isPrint) {
      drawCropMarks(frontPage, cardX, cardY, cardW, cardH);
    }
  }

  if (side === "complete" || side === "back") {
    const backPage = pdfDoc.addPage([pageW, pageH]);
    if (!isPrint) {
      drawStudioChrome(
        pdfDoc,
        backPage,
        fonts,
        theme,
        pageW,
        pageH,
        cardY,
        side === "complete" ? "PAGE 2 OF 2 | BACK" : "BACK SIDE",
        "All phone, WhatsApp, email, website, social & Save Contact buttons are clickable.",
        publicUrl,
      );
    } else {
      backPage.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: theme.surface });
    }

    drawBackCardContent({
      pdfDoc,
      page: backPage,
      card,
      theme,
      fonts,
      qrImg,
      cardX,
      cardY,
      cardW,
      cardH,
      scale,
      publicUrl,
      vcardUrl,
    });

    if (isPrint) {
      drawCropMarks(backPage, cardX, cardY, cardW, cardH);
    }
  }

  const bytes = await pdfDoc.save();
  const result: GeneratedCardPdf = {
    bytes,
    filename,
    version,
    pageCount: pdfDoc.getPageCount(),
    side,
    format,
  };

  if (options.useCache !== false) {
    if (pdfCache.size >= PDF_CACHE_MAX_ENTRIES) {
      const oldestKey = pdfCache.keys().next().value;
      if (oldestKey) pdfCache.delete(oldestKey);
    }
    pdfCache.set(cacheKey, result);
  }

  return result;
}
