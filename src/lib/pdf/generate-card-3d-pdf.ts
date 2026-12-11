import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFString,
  StandardFonts,
  concatTransformationMatrix,
  drawObject,
  beginText,
  endText,
  fill,
  fillAndStroke,
  moveText,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  setFillingRgbColor,
  setFontAndSize,
  setLineWidth,
  setStrokingRgbColor,
  showText,
} from "pdf-lib";
import QRCode from "qrcode";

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

import { type Vec3, buildBusinessCard3DGeometry } from "./card-3d-geometry";
import { renderCard3DFaceTextures, resolveCard3DMaterialProfile } from "./card-3d-textures";
import { computeCardPdfVersion, sanitizePdfText } from "./generate-card-pdf";
import { resolvePdfTemplateTheme } from "./pdf-templates";
import { encodeBusinessCardU3D } from "./u3d-encoder";

export interface GenerateCard3DPdfOptions {
  origin?: string;
  useCache?: boolean;
}

export interface GeneratedCard3DPdf {
  bytes: Uint8Array;
  filename: string;
  version: string;
  pageCount: number;
  u3dBytes: number;
  namedViews: string[];
  linkUris: string[];
}

const PDF_3D_CACHE_MAX_ENTRIES = 20;
const pdf3dCache = new Map<string, GeneratedCard3DPdf>();

const STUDIO_IVORY = rgb(247 / 255, 244 / 255, 237 / 255);
const STUDIO_CREAM = rgb(252 / 255, 249 / 255, 243 / 255);
const STUDIO_NAVY = rgb(16 / 255, 31 / 255, 60 / 255);
const STUDIO_GOLD = rgb(198 / 255, 154 / 255, 67 / 255);
const STUDIO_MUTED = rgb(92 / 255, 83 / 255, 70 / 255);
const STUDIO_BORDER = rgb(222 / 255, 202 / 255, 168 / 255);
const STUDIO_GREEN_BG = rgb(236 / 255, 250 / 255, 243 / 255);
const STUDIO_GREEN_BORDER = rgb(36 / 255, 118 / 255, 84 / 255);
const STUDIO_GREEN_TEXT = rgb(20 / 255, 83 / 255, 58 / 255);
const WHITE = rgb(1, 1, 1);

function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function vecNorm(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len <= 1e-8) return { x: 0, y: 0, z: 1 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/**
 * Computes an ISO 32000-1 Section 13.6.5 Camera-to-World (`/C2W`) 12-number row-vector
 * matrix `[left, up, view, eye]` looking from `eye` toward `target` along `+Z` (`view`),
 * with screen-up `+Y` (`up`) and `+X` (`left = up × view`) forming a proper rigid rotation (`det = +1`).
 */
export function buildLookAtC2W(
  eye: Vec3,
  target: Vec3 = { x: 0, y: 0, z: 0 },
  worldUp: Vec3 = { x: 0, y: 1, z: 0 },
): { matrix: number[]; co: number } {
  const toTarget = vecSub(target, eye);
  const co = Math.hypot(toTarget.x, toTarget.y, toTarget.z);
  const view = vecNorm(toTarget);
  const left = vecNorm(vecCross(worldUp, view));
  const up = vecNorm(vecCross(view, left));

  return {
    matrix: [
      round4(left.x),
      round4(left.y),
      round4(left.z),
      round4(up.x),
      round4(up.y),
      round4(up.z),
      round4(view.x),
      round4(view.y),
      round4(view.z),
      round4(eye.x),
      round4(eye.y),
      round4(eye.z),
    ],
    co: round4(co),
  };
}

export function buildCard3DPdfFilename(card: Pick<CardPublicView, "profile" | "name" | "slug">): string {
  const baseName = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${baseName || "Digital"}-3D-Business-Card.pdf`;
}

export function computeCard3DPdfVersion(card: CardPublicView): string {
  return `3d-v2-${computeCardPdfVersion(card, "complete", "digital")}`;
}

function addPdfUriLinkAnnotation(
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
    C: [198 / 255, 154 / 255, 67 / 255],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(safeUri),
    },
  });
  const ref = pdfDoc.context.register(linkAnnot);
  const existing = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (existing) {
    existing.push(ref);
  } else {
    page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([ref]));
  }
}

function buildPublicCardUrlForOrigin(slug: string, origin?: string): string {
  if (!origin) return publicCardUrl(slug);
  return `${origin.replace(/\/+$/, "")}/v/${encodeURIComponent(slug)}`;
}

function buildPublicVCardUrlForOrigin(slug: string, origin?: string): string {
  const base = origin ? origin.replace(/\/+$/, "") : siteConfig.url.replace(/\/+$/, "");
  return `${base}/api/cards/${encodeURIComponent(slug)}/vcard`;
}

function formatSocialLabel(platform: string): string {
  const map: Record<string, string> = {
    linkedin: "LinkedIn",
    instagram: "Instagram",
    youtube: "YouTube",
    x: "X / Twitter",
    facebook: "Facebook",
    github: "GitHub",
    behance: "Behance",
    dribbble: "Dribbble",
    custom: "Profile",
  };
  return map[platform] ?? platform;
}

/**
 * Generates a single-page Landscape Letter interactive 3D PDF embedding a genuine
 * ECMA-363 U3D business card model (`/Subtype /3D`, `/Subtype /U3D`) with 4 named views,
 * Acrobat auto-activation (`/3DA`), fallback normal appearance (`/AP`), and a dedicated
 * right-hand clickable contact action panel + bottom QR & Save Contact bar.
 */
export async function generate3DInteractiveCardPdf(
  card: CardPublicView | BusinessCard,
  options: GenerateCard3DPdfOptions = {},
): Promise<GeneratedCard3DPdf> {
  const origin = options.origin?.replace(/\/+$/, "");
  const version = computeCard3DPdfVersion(card);
  const cacheKey = `${card.slug}:${version}:${origin ?? "default"}`;

  if (options.useCache !== false) {
    const cached = pdf3dCache.get(cacheKey);
    if (cached) return cached;
  }

  const geometry = buildBusinessCard3DGeometry();
  const materials = resolveCard3DMaterialProfile(card);
  const textures = await renderCard3DFaceTextures(card, { origin });

  const u3d = encodeBusinessCardU3D({
    geometry,
    materials,
    frontPng: textures.frontPng,
    backPng: textures.backPng,
    textureWidth: textures.width,
    textureHeight: textures.height,
  });

  const pdfDoc = await PDFDocument.create();
  const fullName = sanitizePdfText(card.profile.fullName || card.name || "Digital Business Card", 44);
  const companyName = sanitizePdfText(card.business.companyName, 44);
  const designation = sanitizePdfText(card.profile.designation, 56);
  const theme = resolvePdfTemplateTheme(card);
  const publicUrl = buildPublicCardUrlForOrigin(card.slug, origin);
  const vcardUrl = buildPublicVCardUrlForOrigin(card.slug, origin);
  const filename = buildCard3DPdfFilename(card);

  pdfDoc.setTitle(`${fullName} — 3D Interactive Business Card`, { showInWindowTitleBar: true });
  pdfDoc.setAuthor(fullName || siteConfig.name);
  pdfDoc.setCreator(`${siteConfig.name} (ECMA-363 U3D Exporter)`);
  pdfDoc.setSubject(
    sanitizePdfText(
      [designation, companyName, "3D Interactive Business Card"].filter(Boolean).join(" | "),
    ),
  );
  pdfDoc.setKeywords(["3D Business Card", "U3D", fullName, companyName, siteConfig.name].filter(Boolean));

  const pageW = 792;
  const pageH = 612;
  const page = pdfDoc.addPage([pageW, pageH]);

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);

  const linkUris: string[] = [];

  // Background + Top Studio Header Bar
  page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: STUDIO_IVORY });

  page.drawRectangle({ x: 34, y: pageH - 46, width: 24, height: 24, color: STUDIO_NAVY });
  page.drawText("B", { x: 42, y: pageH - 38.5, size: 12, font: serifBold, color: STUDIO_GOLD });
  page.drawText("Business Smart Card", {
    x: 66,
    y: pageH - 33,
    size: 12,
    font: sansBold,
    color: STUDIO_NAVY,
  });
  page.drawText("TRUE 3D INTERACTIVE EDITION | ECMA-363 U3D", {
    x: 66,
    y: pageH - 44,
    size: 7.2,
    font: sansBold,
    color: STUDIO_GOLD,
  });

  // Top Right Template Edition Pill
  const topPill = sanitizePdfText(`3D MODEL | ${theme.editionLabel}`, 34);
  const pillW = Math.max(150, topPill.length * 5.2 + 22);
  page.drawRectangle({
    x: pageW - 34 - pillW,
    y: pageH - 44,
    width: pillW,
    height: 20,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 0.9,
  });
  page.drawText(topPill, {
    x: pageW - 34 - pillW + 11,
    y: pageH - 37.5,
    size: 7.5,
    font: sansBold,
    color: STUDIO_NAVY,
  });

  // ---------------------------------------------------------------------------
  // LEFT / MAIN 3D VIEWPORT: Genuine Embedded ISO 32000-1 3D Annotation
  // ---------------------------------------------------------------------------
  const annotRect: [number, number, number, number] = [34, 98, 496, 548];
  const rectW = annotRect[2] - annotRect[0];
  const rectH = annotRect[3] - annotRect[1];

  const frontImage = await pdfDoc.embedPng(Uint8Array.from(textures.frontPng));
  const qrPngBytes = await QRCode.toBuffer(publicUrl, {
    type: "png",
    width: 240,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#101F3C", light: "#FFFFFF" },
  });
  const qrImage = await pdfDoc.embedPng(Uint8Array.from(qrPngBytes));

  // Build 4 Named 3DViews aligned for ISO 32000-1 +Z-forward camera views
  const viewConfigs: Array<{
    name: string;
    internal: string;
    eye: Vec3;
    bg: [number, number, number];
  }> = [
    {
      name: "Front View",
      internal: "FrontView",
      eye: { x: 20, y: -9, z: 138 },
      bg: [247 / 255, 244 / 255, 237 / 255],
    },
    {
      name: "Back View",
      internal: "BackView",
      eye: { x: -20, y: -9, z: -138 },
      bg: [247 / 255, 244 / 255, 237 / 255],
    },
    {
      name: "Perspective View",
      internal: "PerspectiveView",
      eye: { x: 64, y: 28, z: 112 },
      bg: [247 / 255, 244 / 255, 237 / 255],
    },
    {
      name: "Edge View",
      internal: "EdgeView",
      eye: { x: 122, y: 18, z: 52 },
      bg: [247 / 255, 244 / 255, 237 / 255],
    },
  ];

  const viewRefs = viewConfigs.map((cfg) => {
    const cam = buildLookAtC2W(cfg.eye);
    const viewDict = pdfDoc.context.obj({
      Type: "3DView",
      XN: PDFString.of(cfg.name),
      IN: PDFString.of(cfg.internal),
      MS: "M",
      C2W: cam.matrix.map((n) => PDFNumber.of(n)),
      CO: cam.co,
      P: {
        Subtype: "P",
        CS: "XNF",
        FOV: 32,
        PS: "Min",
      },
      LS: {
        Type: "3DLightingScheme",
        Subtype: "CAD",
      },
      RM: {
        Type: "3DRenderMode",
        Subtype: "Solid",
      },
      BG: {
        Type: "3DBG",
        Subtype: "SC",
        CS: "DeviceRGB",
        C: cfg.bg.map((n) => PDFNumber.of(round4(n))),
      },
    });
    return pdfDoc.context.register(viewDict);
  });

  // U3D 3D Stream (/3DD)
  const stream3D = pdfDoc.context.flateStream(u3d.bytes, {
    Type: "3D",
    Subtype: "U3D",
    VA: viewRefs,
    DV: 0,
  });
  const stream3DRef = pdfDoc.context.register(stream3D);

  // Normal Appearance Stream (/AP /N) — visible before Acrobat activation and in non-3D viewers
  const apCardW = 408;
  const apCardH = 233;
  const apCardX = (rectW - apCardW) / 2 - 4;
  const apCardY = 132;
  const edgeR = materials.edge.diffuse.r;
  const edgeG = materials.edge.diffuse.g;
  const edgeB = materials.edge.diffuse.b;

  const line1 = "3D INTERACTIVE MODEL (ECMA-363 U3D) EMBEDDED";
  const line2Top = "OPEN IN ADOBE ACROBAT READER DESKTOP TO ROTATE 360° & INSPECT BACK SIDE.";
  const line2Bottom = "Browser / WhatsApp PDF previews show the static front appearance only.";
  const line3 = "Named Views: Front View | Back View | Perspective View | Edge View";

  const rimSteps = [6, 5, 4, 3, 2, 1].flatMap((step) => {
    const shade = 0.68 + (6 - step) * 0.055;
    return [
      setFillingRgbColor(
        Math.min(1, edgeR * shade),
        Math.min(1, edgeG * shade),
        Math.min(1, edgeB * shade),
      ),
      rectangle(apCardX + step * 1.15, apCardY - step * 1.15, apCardW, apCardH),
      fill(),
    ];
  });

  const apOperators = [
    pushGraphicsState(),
    setFillingRgbColor(242 / 255, 235 / 255, 223 / 255),
    setStrokingRgbColor(222 / 255, 202 / 255, 168 / 255),
    setLineWidth(1.2),
    rectangle(0.6, 0.6, rectW - 1.2, rectH - 1.2),
    fillAndStroke(),
    // Soft ambient + contact shadow plates
    setFillingRgbColor(226 / 255, 217 / 255, 203 / 255),
    rectangle(apCardX + 14, apCardY - 14, apCardW, apCardH),
    fill(),
    setFillingRgbColor(204 / 255, 193 / 255, 176 / 255),
    rectangle(apCardX + 9, apCardY - 9, apCardW, apCardH),
    fill(),
    // 6-step beveled metallic physical edge thickness extrusion
    ...rimSteps,
    // Crisp Front PNG texture
    pushGraphicsState(),
    concatTransformationMatrix(apCardW, 0, 0, apCardH, apCardX, apCardY),
    drawObject("ImFront"),
    popGraphicsState(),
    // Subtle corner badge indicating embedded U3D asset
    setFillingRgbColor(16 / 255, 31 / 255, 60 / 255),
    setStrokingRgbColor(198 / 255, 154 / 255, 67 / 255),
    setLineWidth(0.8),
    rectangle(20, rectH - 36, 156, 18),
    fillAndStroke(),
    beginText(),
    setFontAndSize("F2", 7.2),
    setFillingRgbColor(232 / 255, 198 / 255, 106 / 255),
    moveText(28, rectH - 29.5),
    showText(sansBold.encodeText("EMBEDDED 3D U3D MODEL")),
    endText(),
    // Bottom viewer guidance box inside AP
    setFillingRgbColor(16 / 255, 31 / 255, 60 / 255),
    rectangle(20, 22, rectW - 40, 78),
    fill(),
    beginText(),
    setFontAndSize("F2", 9.2),
    setFillingRgbColor(232 / 255, 198 / 255, 106 / 255),
    moveText(32, 78),
    showText(sansBold.encodeText(line1)),
    endText(),
    beginText(),
    setFontAndSize("F2", 7.6),
    setFillingRgbColor(1, 1, 1),
    moveText(32, 60),
    showText(sansBold.encodeText(line2Top)),
    endText(),
    beginText(),
    setFontAndSize("F1", 7.6),
    setFillingRgbColor(228 / 255, 222 / 255, 212 / 255),
    moveText(32, 47),
    showText(sans.encodeText(line2Bottom)),
    endText(),
    beginText(),
    setFontAndSize("F2", 7.5),
    setFillingRgbColor(214 / 255, 203 / 255, 184 / 255),
    moveText(32, 32),
    showText(sansBold.encodeText(line3)),
    endText(),
    popGraphicsState(),
  ];
  const cleanApForm = pdfDoc.context.formXObject(apOperators, {
    BBox: [0, 0, rectW, rectH],
    Matrix: [1, 0, 0, 1, 0, 0],
    Resources: {
      XObject: { ImFront: frontImage.ref },
      Font: { F1: sans.ref, F2: sansBold.ref },
    },
  });
  const apFormRef = pdfDoc.context.register(cleanApForm);

  const annot3D = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "3D",
    P: page.ref,
    NM: PDFString.of("BusinessCard3D"),
    Rect: annotRect,
    F: 4, // Print flag
    "3DI": true,
    Contents: PDFString.of("Interactive 3D Business Card — Drag to rotate or switch views"),
    "3DD": stream3DRef,
    "3DV": viewRefs[0],
    "3DA": {
      A: "PO", // Activate on Page Open
      AIS: "L", // Interactive Live mode
      D: "PC", // Deactivate when Page Closes
      DIS: "I",
      TB: true, // Show Adobe 3D toolbar
      NP: false, // Keep Model Tree collapsed so card fills viewport
    },
    AP: {
      N: apFormRef,
    },
  });
  const annot3DRef = pdfDoc.context.register(annot3D);
  page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([annot3DRef]));

  // Instructions bar under 3D viewport
  page.drawText("3D CONTROLS: Drag to rotate 360° | Scroll to zoom | Switch named Front / Back / Edge / Perspective views.", {
    x: 34,
    y: 84,
    size: 7.4,
    font: sans,
    color: STUDIO_MUTED,
  });

  // ---------------------------------------------------------------------------
  // RIGHT / DEDICATED CLICKABLE CONTACT ACTION PANEL
  // ---------------------------------------------------------------------------
  const panelX = 514;
  const panelW = 244;
  const panelTop = 548;
  const panelBottom = 98;

  page.drawRectangle({
    x: panelX,
    y: panelBottom,
    width: panelW,
    height: panelTop - panelBottom,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 1,
  });

  // Gold top accent strip on contact panel
  page.drawRectangle({
    x: panelX,
    y: panelTop - 5,
    width: panelW,
    height: 5,
    color: STUDIO_GOLD,
  });

  let curY = panelTop - 26;
  page.drawText(fullName, {
    x: panelX + 16,
    y: curY,
    size: 15,
    font: serifBold,
    color: STUDIO_NAVY,
  });

  if (designation) {
    curY -= 15;
    page.drawText(sanitizePdfText(designation, 40), {
      x: panelX + 16,
      y: curY,
      size: 9,
      font: sansBold,
      color: STUDIO_GOLD,
    });
  }

  if (companyName) {
    curY -= 13;
    page.drawText(sanitizePdfText(companyName, 40), {
      x: panelX + 16,
      y: curY,
      size: 8.5,
      font: sans,
      color: STUDIO_MUTED,
    });
  }

  curY -= 11;
  page.drawLine({
    start: { x: panelX + 16, y: curY },
    end: { x: panelX + panelW - 16, y: curY },
    color: STUDIO_BORDER,
    thickness: 0.7,
  });

  curY -= 14;
  page.drawText("CLICKABLE DIRECT ACTIONS", {
    x: panelX + 16,
    y: curY,
    size: 7.2,
    font: sansBold,
    color: STUDIO_NAVY,
  });

  interface ActionButtonSpec {
    label: string;
    value: string;
    uri: string;
    variant: "primary" | "whatsapp" | "save" | "default";
  }

  const actions: ActionButtonSpec[] = [];

  const callUri = telHref(card.contact.phone);
  if (callUri) {
    actions.push({
      label: "CALL",
      value: sanitizePdfText(card.contact.phone, 28),
      uri: callUri,
      variant: "primary",
    });
  }

  const waBase = whatsappHref(card.contact.whatsapp);
  if (waBase) {
    const waUri = `${waBase}?text=${encodeURIComponent(buildWhatsAppPdfContactMessage(fullName))}`;
    actions.push({
      label: "WHATSAPP",
      value: sanitizePdfText(card.contact.whatsapp, 26),
      uri: waUri,
      variant: "whatsapp",
    });
  }

  const emailUri = mailtoHref(
    card.contact.email,
    `Enquiry for ${companyName || fullName}`,
  );
  if (emailUri && isValidEmail(card.contact.email)) {
    actions.push({
      label: "EMAIL",
      value: sanitizePdfText(card.contact.email, 30),
      uri: emailUri,
      variant: "default",
    });
  }

  const webUri = toSafeWebUrl(card.contact.website);
  if (webUri) {
    actions.push({
      label: "WEBSITE",
      value: sanitizePdfText(prettyUrl(webUri), 28),
      uri: webUri,
      variant: "default",
    });
  }

  const dirUri = directionsHref(card.contact.mapQuery || card.contact.address);
  if (dirUri && (card.contact.address || card.contact.mapQuery)) {
    actions.push({
      label: "DIRECTIONS",
      value: sanitizePdfText(card.contact.address || card.contact.mapQuery, 28),
      uri: dirUri,
      variant: "default",
    });
  }

  // Always include Save Contact (.vcf) button
  actions.push({
    label: "SAVE CONTACT",
    value: "Download .vcf vCard",
    uri: vcardUrl,
    variant: "save",
  });

  const btnX = panelX + 14;
  const btnW = panelW - 28;
  const btnH = 26;
  const btnGap = 5.5;

  curY -= 8;
  for (const act of actions.slice(0, 6)) {
    const btnY = curY - btnH;
    const isPrimary = act.variant === "primary";
    const isSave = act.variant === "save";
    const isWa = act.variant === "whatsapp";

    const bgColor = isPrimary
      ? STUDIO_NAVY
      : isSave
        ? STUDIO_GOLD
        : isWa
          ? STUDIO_GREEN_BG
          : STUDIO_CREAM;
    const borderColor = isPrimary
      ? STUDIO_NAVY
      : isSave
        ? STUDIO_GOLD
        : isWa
          ? STUDIO_GREEN_BORDER
          : STUDIO_BORDER;
    const labelColor = isPrimary
      ? STUDIO_GOLD
      : isSave
        ? STUDIO_NAVY
        : isWa
          ? STUDIO_GREEN_TEXT
          : STUDIO_GOLD;
    const valueColor = isPrimary
      ? WHITE
      : isSave
        ? STUDIO_NAVY
        : isWa
          ? STUDIO_GREEN_TEXT
          : STUDIO_NAVY;

    page.drawRectangle({
      x: btnX,
      y: btnY,
      width: btnW,
      height: btnH,
      color: bgColor,
      borderColor,
      borderWidth: 0.75,
    });
    page.drawText(act.label, {
      x: btnX + 9,
      y: btnY + 15.5,
      size: 6.5,
      font: sansBold,
      color: labelColor,
    });
    page.drawText(act.value, {
      x: btnX + 9,
      y: btnY + 6,
      size: 8.5,
      font: isSave || isPrimary ? sansBold : sans,
      color: valueColor,
    });

    addPdfUriLinkAnnotation(pdfDoc, page, [btnX, btnY, btnX + btnW, btnY + btnH], act.uri, linkUris);
    curY = btnY - btnGap;
  }

  // Social Links (compact 2-column grid of clickable buttons)
  const validSocials = card.socials
    .map((s) => ({ platform: formatSocialLabel(s.platform), url: toSafeWebUrl(s.url) }))
    .filter((s): s is { platform: string; url: string } => Boolean(s.url))
    .slice(0, 4);

  if (validSocials.length > 0 && curY - 46 >= panelBottom + 36) {
    curY -= 4;
    page.drawText("SOCIAL PROFILES", {
      x: panelX + 16,
      y: curY,
      size: 7,
      font: sansBold,
      color: STUDIO_MUTED,
    });
    curY -= 6;
    const chipW = (btnW - 6) / 2;
    const chipH = 19;
    validSocials.forEach((social, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = btnX + col * (chipW + 6);
      const sy = curY - (row + 1) * chipH - row * 4;
      if (sy < panelBottom + 32) return;
      page.drawRectangle({
        x: sx,
        y: sy,
        width: chipW,
        height: chipH,
        color: STUDIO_CREAM,
        borderColor: STUDIO_BORDER,
        borderWidth: 0.7,
      });
      page.drawText(`${social.platform} ->`, {
        x: sx + 7,
        y: sy + 6.5,
        size: 7.4,
        font: sansBold,
        color: STUDIO_NAVY,
      });
      addPdfUriLinkAnnotation(pdfDoc, page, [sx, sy, sx + chipW, sy + chipH], social.url, linkUris);
    });
  }

  // Bottom CTA inside Contact Panel: View Interactive Card Online
  const onlineBtnH = 24;
  const onlineBtnY = panelBottom + 10;
  page.drawRectangle({
    x: btnX,
    y: onlineBtnY,
    width: btnW,
    height: onlineBtnH,
    color: STUDIO_NAVY,
    borderColor: STUDIO_GOLD,
    borderWidth: 0.9,
  });
  page.drawText("View Interactive Card Online ->", {
    x: btnX + 26,
    y: onlineBtnY + 8.5,
    size: 8.6,
    font: sansBold,
    color: WHITE,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [btnX, onlineBtnY, btnX + btnW, onlineBtnY + onlineBtnH],
    publicUrl,
    linkUris,
  );

  // ---------------------------------------------------------------------------
  // BOTTOM FOOTER BAR: QR Code + Public URL + Acrobat Viewer Note + Branding
  // ---------------------------------------------------------------------------
  page.drawRectangle({
    x: 34,
    y: 16,
    width: pageW - 68,
    height: 60,
    color: WHITE,
    borderColor: STUDIO_BORDER,
    borderWidth: 0.9,
  });

  // Scannable QR Code on bottom-left
  page.drawImage(qrImage, { x: 44, y: 22, width: 48, height: 48 });
  addPdfUriLinkAnnotation(pdfDoc, page, [44, 22, 92, 70], publicUrl, linkUris);

  page.drawText(sanitizePdfText(prettyUrl(publicUrl), 64), {
    x: 102,
    y: 52,
    size: 8.6,
    font: mono,
    color: STUDIO_NAVY,
  });
  addPdfUriLinkAnnotation(pdfDoc, page, [102, 48, 430, 66], publicUrl, linkUris);

  page.drawText(
    "For the full interactive 3D experience, open this PDF in a compatible Adobe Acrobat Reader version.",
    {
      x: 102,
      y: 36,
      size: 7.4,
      font: sans,
      color: STUDIO_MUTED,
    },
  );
  page.drawText("Scan QR or click any button to Save Contact or view the interactive 3D web card.", {
    x: 102,
    y: 24,
    size: 7.2,
    font: sans,
    color: STUDIO_GOLD,
  });

  // Right-side "View Interactive Card Online" pill in Footer
  const footerBtnX = pageW - 196;
  const footerBtnY = 30;
  const footerBtnW = 150;
  const footerBtnH = 30;
  page.drawRectangle({
    x: footerBtnX,
    y: footerBtnY,
    width: footerBtnW,
    height: footerBtnH,
    color: STUDIO_GOLD,
  });
  page.drawText("View Interactive Card Online", {
    x: footerBtnX + 12,
    y: footerBtnY + 11.5,
    size: 8.2,
    font: sansBold,
    color: STUDIO_NAVY,
  });
  addPdfUriLinkAnnotation(
    pdfDoc,
    page,
    [footerBtnX, footerBtnY, footerBtnX + footerBtnW, footerBtnY + footerBtnH],
    publicUrl,
    linkUris,
  );

  const bytes = await pdfDoc.save();
  const result: GeneratedCard3DPdf = {
    bytes,
    filename,
    version,
    pageCount: 1,
    u3dBytes: u3d.bytes.length,
    namedViews: viewConfigs.map((v) => v.name),
    linkUris,
  };

  if (options.useCache !== false) {
    if (pdf3dCache.size >= PDF_3D_CACHE_MAX_ENTRIES) {
      const oldestKey = pdf3dCache.keys().next().value;
      if (oldestKey) pdf3dCache.delete(oldestKey);
    }
    pdf3dCache.set(cacheKey, result);
  }

  return result;
}
