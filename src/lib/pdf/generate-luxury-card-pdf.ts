import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  rgb,
} from "pdf-lib";

import { publicCardUrl, siteConfig } from "@/config/site";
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

import { computeCardPdfVersion, sanitizePdfText } from "./generate-card-pdf";
import { renderExactWebsiteCardFaces } from "./render-exact-card-faces";

export type LuxuryPdfLayout = "desktop" | "mobile";

export interface GenerateLuxuryCardPdfOptions {
  origin?: string;
  layout?: LuxuryPdfLayout;
  useCache?: boolean;
  isDraft?: boolean;
}

export interface GeneratedLuxuryCardPdf {
  bytes: Uint8Array;
  filename: string;
  version: string;
  pageCount: 1;
  layout: LuxuryPdfLayout;
  pageSize: { width: number; height: number };
  templateName: string;
  renderedWith: "satori" | "fallback";
  linkUris: string[];
}

const LUXURY_PDF_CACHE_MAX_ENTRIES = 24;
const luxuryPdfCache = new Map<string, GeneratedLuxuryCardPdf>();

// A4 dimensions in PDF points (72 pt = 1 inch)
const A4_LANDSCAPE = { width: 841.89, height: 595.28 } as const;
const A4_PORTRAIT = { width: 595.28, height: 841.89 } as const;

// Ultra Premium Obsidian + Champagne Gold Palette
const OBSIDIAN_BG = rgb(9 / 255, 11 / 255, 16 / 255); // #090B10
const STUDIO_CARD = rgb(17 / 255, 19 / 255, 24 / 255); // #111318
const MATTE_SURFACE = rgb(21 / 255, 23 / 255, 29 / 255); // #15171D
const CHAMPAGNE_GOLD = rgb(198 / 255, 161 / 255, 90 / 255); // #C6A15A
const LIGHT_GOLD = rgb(232 / 255, 201 / 255, 130 / 255); // #E8C982
const GOLD_BORDER_SOFT = rgb(104 / 255, 86 / 255, 52 / 255); // muted gold hairline
const GOLD_TINT_BG = rgb(40 / 255, 33 / 255, 20 / 255); // warm dark gold tint for Save Contact
const SHADOW_DEEP = rgb(4 / 255, 5 / 255, 8 / 255);
const TEXT_PRIMARY = rgb(1, 1, 1); // #FFFFFF
const TEXT_SECONDARY = rgb(167 / 255, 167 / 255, 167 / 255); // #A7A7A7
const EMERALD_DOT = rgb(52 / 255, 211 / 255, 153 / 255);

export function buildLuxuryCardPdfFilename(
  card: Pick<CardPublicView, "profile" | "name" | "slug">,
  layout: LuxuryPdfLayout = "desktop",
): string {
  const baseName = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = layout === "mobile" ? "-Mobile" : "";
  return `Business-Card-${baseName || "Digital"}${suffix}.pdf`;
}

export function computeLuxuryCardPdfVersion(
  card: CardPublicView,
  layout: LuxuryPdfLayout = "desktop",
): string {
  return `luxury-v1-${layout}-${computeCardPdfVersion(card, "complete", "digital")}`;
}

function buildPublicCardUrlForOrigin(slug: string, origin?: string): string {
  if (!origin) return publicCardUrl(slug);
  return `${origin.replace(/\/+$/, "")}/v/${encodeURIComponent(slug)}`;
}

function buildPublicVCardUrlForOrigin(slug: string, origin?: string): string {
  const base = origin ? origin.replace(/\/+$/, "") : siteConfig.url.replace(/\/+$/, "");
  return `${base}/api/cards/${encodeURIComponent(slug)}/vcard`;
}

function appendAnnot(
  pdfDoc: PDFDocument,
  page: ReturnType<PDFDocument["addPage"]>,
  annotRef: ReturnType<PDFDocument["context"]["register"]>,
) {
  const existing = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (existing) {
    existing.push(annotRef);
  } else {
    page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([annotRef]));
  }
}

function addPdfUriAnnotation(
  pdfDoc: PDFDocument,
  page: ReturnType<PDFDocument["addPage"]>,
  rect: [number, number, number, number],
  uri: string,
  uriTracker: string[],
) {
  uriTracker.push(uri);
  const linkAnnot = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    H: "I",
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(uri),
    },
  });
  appendAnnot(pdfDoc, page, pdfDoc.context.register(linkAnnot));
}

function drawCenteredText(
  page: ReturnType<PDFDocument["addPage"]>,
  text: string,
  centerX: number,
  y: number,
  size: number,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  color: ReturnType<typeof rgb>,
) {
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: centerX - w / 2,
    y,
    size,
    font,
    color,
  });
}

interface LuxuryActionItem {
  label: string;
  uri: string;
  primaryGold?: boolean;
}

function buildLuxuryContactActions(
  card: CardPublicView | BusinessCard,
  vcardUrl: string,
): LuxuryActionItem[] {
  const companyLabel = card.business.companyName || card.profile.fullName;
  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(
    card.contact.whatsapp,
    buildWhatsAppPdfContactMessage(card.profile.fullName),
  );
  const mail =
    card.contact.email && isValidEmail(card.contact.email)
      ? mailtoHref(card.contact.email, `Enquiry for ${companyLabel}`)
      : null;
  const web = toSafeWebUrl(card.contact.website);
  const maps = directionsHref(card.contact.mapQuery || card.contact.address);

  const items: LuxuryActionItem[] = [];
  if (tel) items.push({ label: "Call", uri: tel });
  if (wa) items.push({ label: "WhatsApp", uri: wa });
  if (mail) items.push({ label: "Email", uri: mail });
  if (web) items.push({ label: "Website", uri: web });
  if (maps) items.push({ label: "Directions", uri: maps });
  items.push({ label: "Save Contact (.vcf)", uri: vcardUrl, primaryGold: true });
  return items;
}

export async function generateLuxuryOnePageCardPdf(
  card: CardPublicView | BusinessCard,
  options: GenerateLuxuryCardPdfOptions = {},
): Promise<GeneratedLuxuryCardPdf> {
  const layout: LuxuryPdfLayout = options.layout === "mobile" ? "mobile" : "desktop";
  const version = computeLuxuryCardPdfVersion(card, layout);
  const originKey = (options.origin ?? siteConfig.url).replace(/\/+$/, "");
  const draftKey = options.isDraft ? "draft" : "pub";
  const cacheKey = `${card.id}:${version}:${originKey}:${draftKey}`;

  if (options.useCache !== false) {
    const cached = luxuryPdfCache.get(cacheKey);
    if (cached) return cached;
  }

  const publicUrl = buildPublicCardUrlForOrigin(card.slug, originKey);
  const vcardUrl = buildPublicVCardUrlForOrigin(card.slug, originKey);
  const displayPublicUrl = sanitizePdfText(
    prettyUrl(publicUrl) || publicUrl.replace(/^https?:\/\//i, "").replace(/\/$/, ""),
    64,
  );

  const faces = await renderExactWebsiteCardFaces(card, { origin: originKey });

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${sanitizePdfText(card.profile.fullName, 70)} - Luxury Digital Business Card`);
  pdfDoc.setAuthor(sanitizePdfText(card.profile.fullName || siteConfig.name, 70));
  pdfDoc.setSubject(
    `${faces.templateName} Luxury Business Card (${layout === "mobile" ? "Mobile A4 Portrait" : "Desktop A4 Landscape"})`,
  );
  pdfDoc.setCreator("Business Smart Card Luxury Studio Engine");
  pdfDoc.setProducer("Business Smart Card");
  pdfDoc.catalog.set(PDFName.of("PageLayout"), PDFName.of("SinglePage"));

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const frontImage = await pdfDoc.embedPng(faces.frontPng);
  const backImage = await pdfDoc.embedPng(faces.backPng);

  const pageSize = layout === "mobile" ? A4_PORTRAIT : A4_LANDSCAPE;
  const page = pdfDoc.addPage([pageSize.width, pageSize.height]);
  const linkUris: string[] = [];

  const frameMargin = layout === "mobile" ? 18 : 20;
  const frameW = pageSize.width - frameMargin * 2;
  const frameH = pageSize.height - frameMargin * 2;

  // Obsidian studio backdrop + dark matte inner frame
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageSize.width,
    height: pageSize.height,
    color: OBSIDIAN_BG,
  });

  page.drawRectangle({
    x: frameMargin,
    y: frameMargin,
    width: frameW,
    height: frameH,
    color: STUDIO_CARD,
    borderColor: GOLD_BORDER_SOFT,
    borderWidth: 0.9,
  });

  // Top & bottom understated champagne-gold accent hairlines inside studio frame
  page.drawLine({
    start: { x: frameMargin + 16, y: pageSize.height - frameMargin - 1 },
    end: { x: pageSize.width - frameMargin - 16, y: pageSize.height - frameMargin - 1 },
    thickness: 1,
    color: CHAMPAGNE_GOLD,
    opacity: 0.75,
  });
  page.drawLine({
    start: { x: frameMargin + 16, y: frameMargin + 1 },
    end: { x: pageSize.width - frameMargin - 16, y: frameMargin + 1 },
    thickness: 0.8,
    color: CHAMPAGNE_GOLD,
    opacity: 0.55,
  });

  // Compact Branded Header
  const headerLeftX = frameMargin + 18;
  const headerRightX = pageSize.width - frameMargin - 18;
  const headerBottomY = pageSize.height - frameMargin - 44;

  // Monogram emblem
  page.drawRectangle({
    x: headerLeftX,
    y: headerBottomY,
    width: 24,
    height: 24,
    color: MATTE_SURFACE,
    borderColor: CHAMPAGNE_GOLD,
    borderWidth: 0.9,
  });
  drawCenteredText(page, "B", headerLeftX + 12, headerBottomY + 7.5, 12, serifBold, LIGHT_GOLD);

  page.drawText("Business Smart Card", {
    x: headerLeftX + 33,
    y: headerBottomY + 13,
    size: 12.5,
    font: sansBold,
    color: TEXT_PRIMARY,
  });
  const identityCaption = sanitizePdfText(
    [card.profile.fullName, card.profile.designation || card.business.companyName]
      .filter(Boolean)
      .join(" · "),
    56,
  );
  page.drawText(identityCaption || "LUXURY DIGITAL IDENTITY", {
    x: headerLeftX + 33,
    y: headerBottomY + 2,
    size: 7.8,
    font: sans,
    color: TEXT_SECONDARY,
  });

  // Right status + template badge
  const statusPrefix = options.isDraft ? "DRAFT PREVIEW" : "PUBLISHED";
  const statusLabel = `${statusPrefix}  |  ${sanitizePdfText(faces.templateName.toUpperCase(), 22)}`;
  const badgeTextW = sansBold.widthOfTextAtSize(statusLabel, 7.6);
  const badgeW = Math.min(230, Math.max(128, badgeTextW + 26));
  const badgeX = headerRightX - badgeW;
  page.drawRectangle({
    x: badgeX,
    y: headerBottomY + 2,
    width: badgeW,
    height: 20,
    color: MATTE_SURFACE,
    borderColor: GOLD_BORDER_SOFT,
    borderWidth: 0.8,
  });
  page.drawCircle({
    x: badgeX + 10,
    y: headerBottomY + 12,
    size: 2.3,
    color: EMERALD_DOT,
  });
  page.drawText(statusLabel, {
    x: badgeX + 17,
    y: headerBottomY + 9.2,
    size: 7.4,
    font: sansBold,
    color: LIGHT_GOLD,
  });

  // Subtle divider below header
  const dividerTopY = headerBottomY - 12;
  page.drawLine({
    start: { x: headerLeftX, y: dividerTopY },
    end: { x: headerRightX, y: dividerTopY },
    thickness: 0.6,
    color: GOLD_BORDER_SOFT,
  });

  const actionItems = buildLuxuryContactActions(card, vcardUrl);

  const drawCardPlate = (
    img: Awaited<ReturnType<PDFDocument["embedPng"]>>,
    x: number,
    y: number,
    w: number,
    h: number,
    caption: string,
  ) => {
    // Micro label above card
    page.drawText(caption, {
      x,
      y: y + h + 10,
      size: 7.2,
      font: sansBold,
      color: CHAMPAGNE_GOLD,
    });

    // Subtle soft elliptical ground shadow beneath the floating rounded card
    page.drawEllipse({
      x: x + w / 2,
      y: y - 5,
      xScale: w * 0.44,
      yScale: 7,
      color: SHADOW_DEEP,
    });

    page.drawImage(img, { x, y, width: w, height: h });
  };

  const attachBackCardHotspots = (cardX: number, cardY: number, cardW: number, cardH: number) => {
    for (const spot of faces.backHotspots) {
      const x1 = cardX + spot.box.x * cardW;
      const x2 = cardX + (spot.box.x + spot.box.w) * cardW;
      const y2 = cardY + cardH - spot.box.y * cardH;
      const y1 = cardY + cardH - (spot.box.y + spot.box.h) * cardH;
      addPdfUriAnnotation(pdfDoc, page, [x1, y1, x2, y2], spot.uri, linkUris);
    }
  };

  if (layout === "desktop") {
    // -------------------------------------------------------------------------
    // DESKTOP LAYOUT: A4 Landscape (841.89 x 595.28 pt) — Side-by-Side Cards
    // -------------------------------------------------------------------------
    const contentW = headerRightX - headerLeftX; // ~765.89 pt
    const cardGap = 24;
    const cardW = (contentW - cardGap) / 2; // ~370.94 pt
    const cardH = cardW / 1.75; // ~211.97 pt
    const cardsY = 236;

    const frontX = headerLeftX;
    const backX = headerLeftX + cardW + cardGap;

    drawCardPlate(frontImage, frontX, cardsY, cardW, cardH, "FRONT SIDE");
    drawCardPlate(
      backImage,
      backX,
      cardsY,
      cardW,
      cardH,
      "REVERSE SIDE · CLICKABLE QR & DIRECT LINKS",
    );
    attachBackCardHotspots(backX, cardsY, cardW, cardH);

    // Subtle hairline above Contact Controls
    page.drawLine({
      start: { x: headerLeftX, y: 206 },
      end: { x: headerRightX, y: 206 },
      thickness: 0.5,
      color: GOLD_BORDER_SOFT,
    });

    page.drawText("DIRECT CONTACT & VCARD ACTIONS", {
      x: headerLeftX,
      y: 190,
      size: 7.2,
      font: sansBold,
      color: TEXT_SECONDARY,
    });

    // Horizontal single-row luxury contact bar
    const btnGap = 10;
    const btnCount = actionItems.length;
    const btnW = (contentW - btnGap * (btnCount - 1)) / btnCount;
    const btnY = 144;
    const btnH = 34;

    actionItems.forEach((item, idx) => {
      const bx = headerLeftX + idx * (btnW + btnGap);
      page.drawRectangle({
        x: bx,
        y: btnY,
        width: btnW,
        height: btnH,
        color: item.primaryGold ? GOLD_TINT_BG : MATTE_SURFACE,
        borderColor: item.primaryGold ? CHAMPAGNE_GOLD : GOLD_BORDER_SOFT,
        borderWidth: item.primaryGold ? 1 : 0.8,
      });
      drawCenteredText(
        page,
        item.label,
        bx + btnW / 2,
        btnY + 13.2,
        8.6,
        sansBold,
        item.primaryGold ? LIGHT_GOLD : TEXT_PRIMARY,
      );
      addPdfUriAnnotation(pdfDoc, page, [bx, btnY, bx + btnW, btnY + btnH], item.uri, linkUris);
    });

    // Footer divider & Prominent Champagne-Gold LIVE DIGITAL CARD CTA
    page.drawLine({
      start: { x: headerLeftX, y: 120 },
      end: { x: headerRightX, y: 120 },
      thickness: 0.5,
      color: GOLD_BORDER_SOFT,
    });

    const ctaW = 290;
    const ctaH = 36;
    const ctaX = (pageSize.width - ctaW) / 2;
    const ctaY = 62;
    page.drawRectangle({
      x: ctaX,
      y: ctaY,
      width: ctaW,
      height: ctaH,
      color: CHAMPAGNE_GOLD,
      borderColor: LIGHT_GOLD,
      borderWidth: 0.8,
    });
    drawCenteredText(
      page,
      "OPEN LIVE DIGITAL CARD  ->",
      pageSize.width / 2,
      ctaY + 13.5,
      10,
      sansBold,
      OBSIDIAN_BG,
    );
    addPdfUriAnnotation(pdfDoc, page, [ctaX, ctaY, ctaX + ctaW, ctaY + ctaH], publicUrl, linkUris);

    drawCenteredText(
      page,
      displayPublicUrl,
      pageSize.width / 2,
      40,
      8.2,
      sans,
      TEXT_SECONDARY,
    );
    const urlClickW = Math.min(340, Math.max(160, sans.widthOfTextAtSize(displayPublicUrl, 8.2) + 20));
    addPdfUriAnnotation(
      pdfDoc,
      page,
      [pageSize.width / 2 - urlClickW / 2, 34, pageSize.width / 2 + urlClickW / 2, 52],
      publicUrl,
      linkUris,
    );
  } else {
    // -------------------------------------------------------------------------
    // MOBILE LAYOUT: A4 Portrait (595.28 x 841.89 pt) — Stacked Large Cards
    // -------------------------------------------------------------------------
    const contentW = headerRightX - headerLeftX; // ~523.28 pt
    const cardW = 434;
    const cardH = cardW / 1.75; // 248 pt
    const cardX = (pageSize.width - cardW) / 2;

    const frontY = 472;
    const backY = 196;

    drawCardPlate(frontImage, cardX, frontY, cardW, cardH, "FRONT SIDE");
    drawCardPlate(
      backImage,
      cardX,
      backY,
      cardW,
      cardH,
      "REVERSE SIDE · CLICKABLE QR & DIRECT LINKS",
    );
    attachBackCardHotspots(cardX, backY, cardW, cardH);

    // Compact 2 or 3 column Contact Actions Grid
    page.drawLine({
      start: { x: headerLeftX, y: 174 },
      end: { x: headerRightX, y: 174 },
      thickness: 0.5,
      color: GOLD_BORDER_SOFT,
    });

    const cols = actionItems.length <= 4 ? 2 : 3;
    const rows = Math.ceil(actionItems.length / cols);
    const colGap = 8;
    const rowGap = 7;
    const btnW = (contentW - colGap * (cols - 1)) / cols;
    const btnH = rows <= 1 ? 34 : 28;
    const gridTopY = 160;

    actionItems.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = headerLeftX + col * (btnW + colGap);
      const by = gridTopY - (row + 1) * btnH - row * rowGap;

      page.drawRectangle({
        x: bx,
        y: by,
        width: btnW,
        height: btnH,
        color: item.primaryGold ? GOLD_TINT_BG : MATTE_SURFACE,
        borderColor: item.primaryGold ? CHAMPAGNE_GOLD : GOLD_BORDER_SOFT,
        borderWidth: item.primaryGold ? 1 : 0.8,
      });
      drawCenteredText(
        page,
        item.label,
        bx + btnW / 2,
        by + (btnH - 8.5) / 2 + 1,
        8.4,
        sansBold,
        item.primaryGold ? LIGHT_GOLD : TEXT_PRIMARY,
      );
      addPdfUriAnnotation(pdfDoc, page, [bx, by, bx + btnW, by + btnH], item.uri, linkUris);
    });

    // Full-Width Bottom Champagne-Gold LIVE DIGITAL CARD CTA
    const ctaY = 52;
    const ctaH = 34;
    page.drawRectangle({
      x: headerLeftX,
      y: ctaY,
      width: contentW,
      height: ctaH,
      color: CHAMPAGNE_GOLD,
      borderColor: LIGHT_GOLD,
      borderWidth: 0.8,
    });
    drawCenteredText(
      page,
      "OPEN LIVE DIGITAL CARD  ->",
      pageSize.width / 2,
      ctaY + 12.5,
      10,
      sansBold,
      OBSIDIAN_BG,
    );
    addPdfUriAnnotation(
      pdfDoc,
      page,
      [headerLeftX, ctaY, headerRightX, ctaY + ctaH],
      publicUrl,
      linkUris,
    );

    drawCenteredText(
      page,
      displayPublicUrl,
      pageSize.width / 2,
      32,
      8.1,
      sans,
      TEXT_SECONDARY,
    );
    const urlClickW = Math.min(340, Math.max(160, sans.widthOfTextAtSize(displayPublicUrl, 8.1) + 20));
    addPdfUriAnnotation(
      pdfDoc,
      page,
      [pageSize.width / 2 - urlClickW / 2, 26, pageSize.width / 2 + urlClickW / 2, 44],
      publicUrl,
      linkUris,
    );
  }

  const bytes = await pdfDoc.save({ useObjectStreams: false });
  const result: GeneratedLuxuryCardPdf = {
    bytes: new Uint8Array(bytes),
    filename: buildLuxuryCardPdfFilename(card, layout),
    version,
    pageCount: 1,
    layout,
    pageSize: { width: pageSize.width, height: pageSize.height },
    templateName: faces.templateName,
    renderedWith: faces.renderedWith,
    linkUris,
  };

  if (options.useCache !== false) {
    if (luxuryPdfCache.size >= LUXURY_PDF_CACHE_MAX_ENTRIES) {
      const oldestKey = luxuryPdfCache.keys().next().value;
      if (oldestKey) luxuryPdfCache.delete(oldestKey);
    }
    luxuryPdfCache.set(cacheKey, result);
  }

  return result;
}
