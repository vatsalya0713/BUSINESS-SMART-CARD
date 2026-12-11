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
import {
  renderExactWebsiteCardFaces,
} from "./render-exact-card-faces";

export interface GenerateFlipCardPdfOptions {
  origin?: string;
  useCache?: boolean;
  isDraft?: boolean;
}

export interface GeneratedFlipCardPdf {
  bytes: Uint8Array;
  filename: string;
  version: string;
  pageCount: number;
  templateName: string;
  renderedWith: "satori" | "fallback";
  internalDestinations: Array<{ fromPage: number; toPage: number; label: string }>;
  linkUris: string[];
}

const FLIP_PDF_CACHE_MAX_ENTRIES = 24;
const flipPdfCache = new Map<string, GeneratedFlipCardPdf>();

const STUDIO_IVORY = rgb(247 / 255, 244 / 255, 237 / 255);
const STUDIO_CREAM = rgb(252 / 255, 249 / 255, 243 / 255);
const STUDIO_NAVY = rgb(16 / 255, 31 / 255, 60 / 255);
const STUDIO_GOLD = rgb(198 / 255, 154 / 255, 67 / 255);
const STUDIO_GOLD_TEXT = rgb(138 / 255, 90 / 255, 26 / 255);
const STUDIO_MUTED = rgb(102 / 255, 94 / 255, 82 / 255);
const STUDIO_BORDER = rgb(222 / 255, 202 / 255, 168 / 255);
const STUDIO_SHADOW_SOFT = rgb(226 / 255, 217 / 255, 202 / 255);
const STUDIO_SHADOW_MID = rgb(206 / 255, 195 / 255, 178 / 255);
const STATUS_GREEN_BG = rgb(232 / 255, 248 / 255, 240 / 255);
const STATUS_GREEN_TEXT = rgb(20 / 255, 96 / 255, 65 / 255);
const STATUS_GREEN_BORDER = rgb(156 / 255, 222 / 255, 190 / 255);
const WHITE = rgb(1, 1, 1);

export function buildCardFlipPdfFilename(
  card: Pick<CardPublicView, "profile" | "name" | "slug">,
): string {
  const baseName = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${baseName || "Digital"}-Interactive-Flip-Card.pdf`;
}

export function computeCardFlipPdfVersion(card: CardPublicView): string {
  return `flip-v1-${computeCardPdfVersion(card, "complete", "digital")}`;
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

function addPdfGoToAnnotation(
  pdfDoc: PDFDocument,
  sourcePage: ReturnType<PDFDocument["addPage"]>,
  targetPage: ReturnType<PDFDocument["addPage"]>,
  rect: [number, number, number, number],
  tracker: Array<{ fromPage: number; toPage: number; label: string }>,
  fromPage: number,
  toPage: number,
  label: string,
) {
  tracker.push({ fromPage, toPage, label });
  const goToAnnot = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    H: "I",
    A: {
      Type: "Action",
      S: "GoTo",
      D: [targetPage.ref, PDFName.of("Fit")],
    },
  });
  appendAnnot(pdfDoc, sourcePage, pdfDoc.context.register(goToAnnot));
}

function addPdfUriAnnotation(
  pdfDoc: PDFDocument,
  page: ReturnType<PDFDocument["addPage"]>,
  rect: [number, number, number, number],
  uri: string,
  uriTracker: string[],
) {
  const safeUri = uri.trim();
  if (!safeUri) return;
  uriTracker.push(safeUri);

  const linkAnnot = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    H: "I",
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(safeUri),
    },
  });
  appendAnnot(pdfDoc, page, pdfDoc.context.register(linkAnnot));
}

/**
 * Generates an interactive 2-page PDF showcasing the exact website card artwork
 * (Page 1 = Front Side, Page 2 = Back Side) with internal PDF `/S /GoTo` navigation
 * (`Reset`, `Flip`, `Front`), external `Visit Card`, and pixel-accurate clickable
 * contact action links on the back card and footer pill bar.
 */
export async function generateFlipInteractiveCardPdf(
  card: CardPublicView | BusinessCard,
  options: GenerateFlipCardPdfOptions = {},
): Promise<GeneratedFlipCardPdf> {
  const origin = options.origin?.replace(/\/+$/, "");
  const isDraft =
    options.isDraft ??
    ("status" in card ? card.status !== "published" || card.visibility === "private" : card.visibility === "private");
  const version = computeCardFlipPdfVersion(card);
  const cacheKey = `${card.slug}:${version}:${origin ?? "default"}:${isDraft ? "draft" : "pub"}`;

  if (options.useCache !== false) {
    const cached = flipPdfCache.get(cacheKey);
    if (cached) return cached;
  }

  const faces = await renderExactWebsiteCardFaces(card, { origin });
  const pdfDoc = await PDFDocument.create();

  // SinglePage layout makes internal Page 1 <-> Page 2 GoTo clicks feel like an instant card flip
  pdfDoc.catalog.set(PDFName.of("PageLayout"), PDFName.of("SinglePage"));
  pdfDoc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseNone"));

  const fullName = sanitizePdfText(card.profile.fullName || card.name || "Digital Business Card", 44);
  const companyName = sanitizePdfText(card.business.companyName, 44);
  const designation = sanitizePdfText(card.profile.designation, 56);
  const publicUrl = buildPublicCardUrlForOrigin(card.slug, origin);
  const vcardUrl = buildPublicVCardUrlForOrigin(card.slug, origin);
  const filename = buildCardFlipPdfFilename(card);

  pdfDoc.setTitle(`${fullName} — Interactive Digital Business Card`, { showInWindowTitleBar: true });
  pdfDoc.setAuthor(fullName || siteConfig.name);
  pdfDoc.setCreator(`${siteConfig.name} Exact Flip PDF Exporter`);
  pdfDoc.setSubject(
    sanitizePdfText(
      [designation, companyName, `${faces.templateName} Template`].filter(Boolean).join(" | "),
    ),
  );
  pdfDoc.setKeywords(["Business Smart Card", faces.templateName, fullName, companyName].filter(Boolean));

  const pageW = 720;
  const pageH = 540;
  const page1 = pdfDoc.addPage([pageW, pageH]);
  const page2 = pdfDoc.addPage([pageW, pageH]);

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const frontImage = await pdfDoc.embedPng(Uint8Array.from(faces.frontPng));
  const backImage = await pdfDoc.embedPng(Uint8Array.from(faces.backPng));

  const internalDestinations: Array<{ fromPage: number; toPage: number; label: string }> = [];
  const linkUris: string[] = [];

  // Shared card frame geometry across Page 1 & Page 2 so Page 1 <-> Page 2 transition feels locked
  const cardW = 540;
  const cardH = Math.round((cardW / 1.75) * 10) / 10; // 308.6
  const cardX = (pageW - cardW) / 2; // 90
  const cardY = 148;

  function drawSharedChrome(
    page: ReturnType<PDFDocument["addPage"]>,
    pageLabel: string,
    drawCardImage: typeof frontImage,
  ) {
    // Full ivory backdrop
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: STUDIO_IVORY });

    // Compact top branding bar
    page.drawRectangle({ x: 36, y: pageH - 42, width: 22, height: 22, color: STUDIO_NAVY });
    page.drawText("B", { x: 43, y: pageH - 35.5, size: 11, font: serifBold, color: STUDIO_GOLD });
    page.drawText("Business Smart Card", {
      x: 66,
      y: pageH - 30.5,
      size: 11.5,
      font: sansBold,
      color: STUDIO_NAVY,
    });
    page.drawText(pageLabel, {
      x: 66,
      y: pageH - 40.5,
      size: 7.2,
      font: sansBold,
      color: STUDIO_GOLD_TEXT,
    });

    // Top-right status + template badge
    const statusText = sanitizePdfText(
      `${isDraft ? "DRAFT PREVIEW" : "PUBLISHED"} · ${faces.templateName.toUpperCase()}`,
      38,
    );
    const pillW = Math.max(150, statusText.length * 4.85 + 24);
    const pillX = pageW - 36 - pillW;
    page.drawRectangle({
      x: pillX,
      y: pageH - 40,
      width: pillW,
      height: 19,
      color: isDraft ? STUDIO_CREAM : STATUS_GREEN_BG,
      borderColor: isDraft ? STUDIO_BORDER : STATUS_GREEN_BORDER,
      borderWidth: 0.85,
    });
    page.drawText(statusText, {
      x: pillX + 12,
      y: pageH - 33.5,
      size: 7.2,
      font: sansBold,
      color: isDraft ? STUDIO_NAVY : STATUS_GREEN_TEXT,
    });

    // Studio display card pad framing the business card
    page.drawRectangle({
      x: 36,
      y: 66,
      width: pageW - 72,
      height: 416,
      color: STUDIO_CREAM,
      borderColor: STUDIO_BORDER,
      borderWidth: 0.9,
    });

    // Soft layered pedestal shadow inset horizontally so transparent rounded PNG corners stay clean
    page.drawRectangle({
      x: cardX + 26,
      y: cardY - 12,
      width: cardW - 52,
      height: 14,
      color: STUDIO_SHADOW_SOFT,
    });
    page.drawRectangle({
      x: cardX + 14,
      y: cardY - 7,
      width: cardW - 28,
      height: 10,
      color: STUDIO_SHADOW_MID,
    });

    // Exact website card artwork at high resolution
    page.drawImage(drawCardImage, {
      x: cardX,
      y: cardY,
      width: cardW,
      height: cardH,
    });
  }

  // ---------------------------------------------------------------------------
  // PAGE 1: FRONT SIDE + RESET & FLIP CONTROLS
  // ---------------------------------------------------------------------------
  drawSharedChrome(page1, "FRONT SIDE · INTERACTIVE FLIP EDITION", frontImage);

  // Controls row directly beneath card (mirroring website Reset / Flip buttons)
  const ctrlY = 86;
  const btnH = 30;
  const resetW = 122;
  const flipW = 148;
  const ctrlGap = 14;
  const totalCtrlW = resetW + ctrlGap + flipW;
  const resetX = (pageW - totalCtrlW) / 2;
  const flipX = resetX + resetW + ctrlGap;

  // RESET button -> internal GoTo Page 1
  page1.drawRectangle({
    x: resetX,
    y: ctrlY,
    width: resetW,
    height: btnH,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 1,
  });
  page1.drawText("Reset", {
    x: resetX + 43,
    y: ctrlY + 10.5,
    size: 10,
    font: sansBold,
    color: STUDIO_NAVY,
  });
  addPdfGoToAnnotation(
    pdfDoc,
    page1,
    page1,
    [resetX, ctrlY, resetX + resetW, ctrlY + btnH],
    internalDestinations,
    1,
    1,
    "Reset",
  );

  // FLIP button -> internal GoTo Page 2
  page1.drawRectangle({
    x: flipX,
    y: ctrlY,
    width: flipW,
    height: btnH,
    color: STUDIO_NAVY,
    borderColor: STUDIO_GOLD,
    borderWidth: 1,
  });
  page1.drawText("Flip  ->", {
    x: flipX + 51,
    y: ctrlY + 10.5,
    size: 10,
    font: sansBold,
    color: WHITE,
  });
  addPdfGoToAnnotation(
    pdfDoc,
    page1,
    page2,
    [flipX, ctrlY, flipX + flipW, ctrlY + btnH],
    internalDestinations,
    1,
    2,
    "Flip",
  );

  // Bottom bar Page 1: Helper text + clickable public card URL
  page1.drawText("Tap Flip to view the reverse side.", {
    x: 36,
    y: 34,
    size: 8.5,
    font: sans,
    color: STUDIO_MUTED,
  });

  const displayUrl = sanitizePdfText(
    prettyUrl(publicUrl) || publicUrl.replace(/^https?:\/\//i, "").replace(/\/$/, ""),
    56,
  );
  const urlTextWidth = sansBold.widthOfTextAtSize(displayUrl, 8.4);
  const urlW = Math.min(320, Math.max(150, urlTextWidth + 24));
  const urlX = pageW - 36 - urlW;
  page1.drawRectangle({
    x: urlX,
    y: 24,
    width: urlW,
    height: 24,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 0.8,
  });
  page1.drawText(displayUrl, {
    x: urlX + (urlW - urlTextWidth) / 2,
    y: 32.5,
    size: 8.4,
    font: sansBold,
    color: STUDIO_NAVY,
  });
  addPdfUriAnnotation(pdfDoc, page1, [urlX, 24, urlX + urlW, 48], publicUrl, linkUris);

  // ---------------------------------------------------------------------------
  // PAGE 2: BACK SIDE + EXACT ON-CARD CLICKABLE HOTSPOTS + FRONT / VISIT CARD
  // ---------------------------------------------------------------------------
  drawSharedChrome(page2, "BACK SIDE · CLICK ANY CONTACT ACTION BELOW", backImage);

  // Overlay pixel-accurate clickable URI links directly over QR, Save vCard, Phone, WhatsApp, Email, Website, Directions & Socials
  for (const spot of faces.backHotspots) {
    const x1 = cardX + spot.box.x * cardW;
    const x2 = cardX + (spot.box.x + spot.box.w) * cardW;
    const y2 = cardY + cardH - spot.box.y * cardH;
    const y1 = cardY + cardH - (spot.box.y + spot.box.h) * cardH;
    addPdfUriAnnotation(pdfDoc, page2, [x1, y1, x2, y2], spot.uri, linkUris);
  }

  // Controls row directly beneath card (Front + Visit Card)
  const frontW = 136;
  const visitW = 160;
  const totalP2CtrlW = frontW + ctrlGap + visitW;
  const frontX = (pageW - totalP2CtrlW) / 2;
  const visitX = frontX + frontW + ctrlGap;

  // FRONT button -> internal GoTo Page 1
  page2.drawRectangle({
    x: frontX,
    y: ctrlY,
    width: frontW,
    height: btnH,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 1,
  });
  page2.drawText("<-  Front", {
    x: frontX + 41,
    y: ctrlY + 10.5,
    size: 10,
    font: sansBold,
    color: STUDIO_NAVY,
  });
  addPdfGoToAnnotation(
    pdfDoc,
    page2,
    page1,
    [frontX, ctrlY, frontX + frontW, ctrlY + btnH],
    internalDestinations,
    2,
    1,
    "Front",
  );

  // VISIT CARD button -> external URI to live published card
  page2.drawRectangle({
    x: visitX,
    y: ctrlY,
    width: visitW,
    height: btnH,
    color: STUDIO_NAVY,
    borderColor: STUDIO_GOLD,
    borderWidth: 1,
  });
  page2.drawText("Visit Card  ->", {
    x: visitX + 42,
    y: ctrlY + 10.5,
    size: 10,
    font: sansBold,
    color: WHITE,
  });
  addPdfUriAnnotation(
    pdfDoc,
    page2,
    [visitX, ctrlY, visitX + visitW, ctrlY + btnH],
    publicUrl,
    linkUris,
  );

  // Compact bottom quick-action strip for easy mobile PDF tapping
  interface QuickPill {
    label: string;
    uri: string;
    primary?: boolean;
  }
  const quickPills: QuickPill[] = [];
  const callUri = telHref(card.contact.phone);
  if (callUri) quickPills.push({ label: "Call", uri: callUri });

  const waBase = whatsappHref(card.contact.whatsapp);
  if (waBase) {
    quickPills.push({
      label: "WhatsApp",
      uri: `${waBase}?text=${encodeURIComponent(buildWhatsAppPdfContactMessage(fullName))}`,
    });
  }

  const emailUri = mailtoHref(
    card.contact.email,
    `Enquiry for ${companyName || fullName}`,
  );
  if (emailUri && isValidEmail(card.contact.email)) {
    quickPills.push({ label: "Email", uri: emailUri });
  }

  const webUri = toSafeWebUrl(card.contact.website);
  if (webUri) quickPills.push({ label: "Website", uri: webUri });

  const dirUri = directionsHref(card.contact.mapQuery || card.contact.address);
  if (dirUri && (card.contact.address || card.contact.mapQuery)) {
    quickPills.push({ label: "Directions", uri: dirUri });
  }

  quickPills.push({ label: "Save Contact (.vcf)", uri: vcardUrl, primary: true });

  const barX = 36;
  const barW = pageW - 72;
  const pillGap = 7;
  const count = quickPills.length;
  const singlePillW = (barW - pillGap * (count - 1)) / count;
  const pillH = 26;
  const pillY = 22;

  quickPills.forEach((pill, idx) => {
    const px = barX + idx * (singlePillW + pillGap);
    page2.drawRectangle({
      x: px,
      y: pillY,
      width: singlePillW,
      height: pillH,
      color: pill.primary ? STUDIO_GOLD : WHITE,
      borderColor: pill.primary ? STUDIO_GOLD : STUDIO_BORDER,
      borderWidth: 0.85,
    });
    const textSize = 8;
    const estWidth = pill.label.length * 4.4;
    const textX = px + Math.max(6, (singlePillW - estWidth) / 2);
    page2.drawText(pill.label, {
      x: textX,
      y: pillY + 9.5,
      size: textSize,
      font: sansBold,
      color: STUDIO_NAVY,
    });
    addPdfUriAnnotation(pdfDoc, page2, [px, pillY, px + singlePillW, pillY + pillH], pill.uri, linkUris);
  });

  const bytes = await pdfDoc.save({ useObjectStreams: false });
  const result: GeneratedFlipCardPdf = {
    bytes,
    filename,
    version,
    pageCount: 2,
    templateName: faces.templateName,
    renderedWith: faces.renderedWith,
    internalDestinations,
    linkUris,
  };

  if (options.useCache !== false) {
    if (flipPdfCache.size >= FLIP_PDF_CACHE_MAX_ENTRIES) {
      const oldest = flipPdfCache.keys().next().value;
      if (oldest) flipPdfCache.delete(oldest);
    }
    flipPdfCache.set(cacheKey, result);
  }

  return result;
}
