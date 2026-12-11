// @vitest-environment node
import { inflateSync } from "node:zlib";

import { PDFArray, PDFDict, PDFDocument, PDFName, type PDFRawStream, PDFStream, PDFString } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { CardPublicView } from "@/types";

import { buildBusinessCard3DGeometry } from "../pdf/card-3d-geometry";
import { encodeSolidCardPng, resolveCard3DMaterialProfile } from "../pdf/card-3d-textures";
import { generate3DInteractiveCardPdf } from "../pdf/generate-card-3d-pdf";
import { U3DBitStreamWriter, U3DDynamicHistogram, encodeBusinessCardU3D } from "../pdf/u3d-encoder";
import { U3DBitStreamReader, validateU3DBuffer } from "../pdf/u3d-validator";

const { mockResolveSlug, mockGetById, mockGetCurrentContext } = vi.hoisted(() => ({
  mockResolveSlug: vi.fn(),
  mockGetById: vi.fn(),
  mockGetCurrentContext: vi.fn(),
}));

vi.mock("@/services/server", () => ({
  getServerServices: () => ({
    cards: {
      resolveSlug: mockResolveSlug,
      getById: mockGetById,
    },
    session: {
      getCurrentContext: mockGetCurrentContext,
    },
  }),
}));

vi.mock("@/lib/supabase/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase/env")>();
  return {
    ...actual,
    isSupabaseProviderEnabled: () => true,
  };
});

import { GET as publicCardPdfGET } from "@/app/api/cards/[slug]/pdf/route";
import { GET as ownerCardPdfGET } from "@/app/api/dashboard/cards/[cardId]/pdf/route";

function makeCard(overrides: Partial<CardPublicView> = {}): CardPublicView {
  return {
    id: "card-aditi-3d",
    slug: "aditi-sharma",
    name: "Aditi Sharma",
    templateId: "noir-luxe",
    templateVersion: "1.0.0",
    visibility: "public",
    accountType: "individual",
    publishedAt: "2026-12-10T12:00:00.000Z",
    profile: {
      fullName: "Aditi Sharma",
      designation: "Founder & Growth Strategist",
      bio: "Helping digital brands convert identity into measurable growth.",
    },
    business: {
      companyName: "ZoomDigital",
      category: "consultant",
      tagline: "Digital Strategy & Brand Performance",
    },
    contact: {
      phone: "+91 85218 06846",
      whatsapp: "+91 85218 06846",
      email: "aditi@zoomdigital.in",
      website: "https://zoomdigital.in",
      address: "Patna, India",
      mapQuery: "Patna, India",
    },
    socials: [
      { platform: "linkedin", url: "https://www.linkedin.com/in/aditi-sharma" },
      { platform: "instagram", url: "https://www.instagram.com/zoomdigital" },
    ],
    theme: {
      primaryColor: "#11141B",
      accentColor: "#E8C66A",
      headingFont: "playfair",
      cardFinish: "matte",
      cardMaterialPreset: "matte-black",
    },
    sections: [],
    services: [],
    products: [],
    gallery: [],
    portfolio: [],
    testimonials: [],
    hours: [],
    ...overrides,
  };
}

function extract3DAnnotationDetails(pdfDoc: PDFDocument) {
  const page = pdfDoc.getPage(0);
  const annots = page.node.lookup(PDFName.of("Annots"), PDFArray);
  let annot3D: PDFDict | null = null;
  const uris: string[] = [];

  for (let i = 0; i < annots.size(); i += 1) {
    const dict = annots.lookup(i, PDFDict);
    const subtype = dict.get(PDFName.of("Subtype"))?.toString();
    if (subtype === "/3D") {
      annot3D = dict;
    } else if (subtype === "/Link") {
      const action = dict.lookup(PDFName.of("A"), PDFDict);
      const uriObj = action.get(PDFName.of("URI"));
      if (uriObj instanceof PDFString) {
        uris.push(uriObj.decodeText());
      }
    }
  }

  let u3dBytes: Uint8Array = new Uint8Array(0);
  const viewNames: string[] = [];
  let hasActivation = false;
  let hasAppearance = false;
  let hasDefaultView = false;
  let hasParentPage = false;
  let hasInteractiveFlag = false;
  let hasNameKey = false;
  let activationValues: { a?: string; tb?: string; np?: string } = {};
  let hasInvalidObKey = false;
  const viewMatrices: number[][] = [];
  const viewCos: number[] = [];

  if (annot3D) {
    const stream = annot3D.lookup(PDFName.of("3DD"), PDFStream) as PDFRawStream;
    const filter = stream.dict.get(PDFName.of("Filter"))?.toString();
    u3dBytes = filter === "/FlateDecode" ? inflateSync(stream.contents) : stream.contents;

    const va = stream.dict.lookup(PDFName.of("VA"), PDFArray);
    for (let v = 0; v < va.size(); v += 1) {
      const viewDict = va.lookup(v, PDFDict);
      const xn = viewDict.get(PDFName.of("XN"));
      if (xn instanceof PDFString) {
        viewNames.push(xn.decodeText());
      }
      const pDict = viewDict.lookupMaybe(PDFName.of("P"), PDFDict);
      if (pDict?.get(PDFName.of("OB"))) {
        hasInvalidObKey = true;
      }
      const c2wArr = viewDict.lookupMaybe(PDFName.of("C2W"), PDFArray);
      if (c2wArr) {
        const nums: number[] = [];
        for (let idx = 0; idx < c2wArr.size(); idx += 1) {
          nums.push(Number(c2wArr.get(idx).toString()));
        }
        viewMatrices.push(nums);
      }
      const coVal = viewDict.get(PDFName.of("CO"));
      if (coVal) {
        viewCos.push(Number(coVal.toString()));
      }
    }

    const dict3DA = annot3D.lookupMaybe(PDFName.of("3DA"), PDFDict);
    hasActivation = Boolean(dict3DA);
    activationValues = {
      a: dict3DA?.get(PDFName.of("A"))?.toString(),
      tb: dict3DA?.get(PDFName.of("TB"))?.toString(),
      np: dict3DA?.get(PDFName.of("NP"))?.toString(),
    };
    hasDefaultView = Boolean(annot3D.lookupMaybe(PDFName.of("3DV"), PDFDict));
    hasParentPage = Boolean(annot3D.get(PDFName.of("P")));
    hasInteractiveFlag = annot3D.get(PDFName.of("3DI"))?.toString() === "true";
    hasNameKey = Boolean(annot3D.get(PDFName.of("NM")));
    const apDict = annot3D.lookupMaybe(PDFName.of("AP"), PDFDict);
    hasAppearance = Boolean(apDict?.get(PDFName.of("N")));
  }

  return {
    annot3D,
    u3dBytes,
    viewNames,
    hasActivation,
    hasAppearance,
    hasDefaultView,
    hasParentPage,
    hasInteractiveFlag,
    hasNameKey,
    activationValues,
    hasInvalidObKey,
    viewMatrices,
    viewCos,
    uris,
  };
}

describe("ECMA-363 U3D encoding and True 3D Interactive PDF export", () => {
  beforeEach(() => {
    mockResolveSlug.mockReset();
    mockGetById.mockReset();
    mockGetCurrentContext.mockReset();
  });

  it("preserves escape symbol frequency = 1 during U3D arithmetic coding and round-trips dynamic sequences", () => {
    const hist = new U3DDynamicHistogram();
    expect(hist.getSymbolFreq(0)).toBe(1);

    const writer = new U3DBitStreamWriter();
    const sequence = [0, 1, 2, 0, 2, 1, 1, 2, 0, 2, 2, 0, 1];
    for (const sym of sequence) {
      writer.writeCompressedU32(1, sym);
    }
    writer.writeU32(0);
    const bytes = writer.finish();

    const reader = new U3DBitStreamReader(bytes);
    const decoded: number[] = [];
    for (let i = 0; i < sequence.length; i += 1) {
      decoded.push(reader.readCompressedU32(1));
    }
    expect(decoded).toEqual(sequence);
  });

  it("constructs rounded beveled 3D card geometry with mirrored back UVs and round-trips through ECMA-363 U3D", () => {
    const geometry = buildBusinessCard3DGeometry();
    expect(geometry.dimensions.width).toBe(88.9);
    expect(geometry.dimensions.height).toBe(50.8);
    expect(geometry.dimensions.thickness).toBe(2.0);
    expect(geometry.dimensions.bevelSize).toBe(0.42);
    expect(geometry.stats.frontFaceCount).toBe(36);
    expect(geometry.stats.backFaceCount).toBe(36);
    expect(geometry.stats.edgeFaceCount).toBe(36 * 6);

    const card = makeCard();
    const materials = resolveCard3DMaterialProfile(card);
    const frontPng = encodeSolidCardPng(16, 10, { r: 0.08, g: 0.1, b: 0.14 }, { r: 0.9, g: 0.78, b: 0.42 });
    const backPng = encodeSolidCardPng(16, 10, { r: 0.08, g: 0.1, b: 0.14 }, { r: 0.9, g: 0.78, b: 0.42 });

    const u3d = encodeBusinessCardU3D({
      geometry,
      materials,
      frontPng,
      backPng,
      textureWidth: 16,
      textureHeight: 10,
    });

    const report = validateU3DBuffer(u3d.bytes);
    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.majorVersion).toBe(0);
    expect(report.minorVersion).toBe(0);
    expect(report.profileIdentifier).toBe(0x00000000);
    expect(report.texturePngCount).toBe(2);
    expect(report.parsedMetadata.shadingModifierLists).toEqual([
      ["CardFrontShader"],
      ["CardBackShader"],
      ["CardEdgeShader"],
    ]);
    expect(report.parsedMetadata.zSpan).toBeGreaterThanOrEqual(1.9);
    expect(report.parsedMetadata.frontFaceCount).toBe(36);
    expect(report.parsedMetadata.backFaceCount).toBe(36);
    expect(report.parsedMetadata.edgeFaceCount).toBe(216);
    expect(report.parsedMetadata.decodedTextures.size).toBe(2);

    expect(report.decodedBaseMesh?.faceCount).toBe(geometry.stats.faceCount);
    expect(report.decodedBaseMesh?.positionCount).toBe(geometry.stats.positionCount);
    expect(report.decodedBaseMesh?.normalCount).toBe(geometry.stats.normalCount);
    expect(report.decodedBaseMesh?.texCoordCount).toBe(geometry.stats.texCoordCount);

    for (let i = 0; i < geometry.faces.length; i += 1) {
      expect(report.decodedBaseMesh?.faces[i]).toEqual(geometry.faces[i]);
    }
  });

  it("embeds a valid Acrobat-ready Noir Luxe 3D U3D model with 4 named views and all clickable contact actions", async () => {
    const card = makeCard({ templateId: "noir-luxe" });
    const generated = await generate3DInteractiveCardPdf(card, {
      origin: "https://business-smart-card.vercel.app",
      useCache: false,
    });

    expect(generated.pageCount).toBe(1);
    expect(generated.filename).toBe("Aditi-Sharma-3D-Business-Card.pdf");
    expect(generated.u3dBytes).toBeGreaterThan(500);
    expect(Buffer.from(generated.bytes.slice(0, 5)).toString("utf8")).toBe("%PDF-");

    const pdfDoc = await PDFDocument.load(generated.bytes);
    expect(pdfDoc.getPageCount()).toBe(1);
    expect(pdfDoc.getPage(0).getSize()).toEqual({ width: 792, height: 612 });

    const details = extract3DAnnotationDetails(pdfDoc);
    expect(details.annot3D).toBeTruthy();
    expect(details.hasParentPage).toBe(true);
    expect(details.hasInteractiveFlag).toBe(true);
    expect(details.hasNameKey).toBe(true);
    expect(details.hasActivation).toBe(true);
    expect(details.activationValues).toEqual({ a: "/PO", tb: "true", np: "false" });
    expect(details.hasDefaultView).toBe(true);
    expect(details.hasAppearance).toBe(true);
    expect(details.hasInvalidObKey).toBe(false);
    expect(details.viewNames).toEqual([
      "Front View",
      "Back View",
      "Perspective View",
      "Edge View",
    ]);

    // Verify all 4 C2W camera matrices aim toward (0,0,0) along +Z view vector
    for (let i = 0; i < details.viewMatrices.length; i += 1) {
      const m = details.viewMatrices[i]!;
      const co = details.viewCos[i]!;
      const aimX = m[9]! + m[6]! * co;
      const aimY = m[10]! + m[7]! * co;
      const aimZ = m[11]! + m[8]! * co;
      expect(Math.hypot(aimX, aimY, aimZ)).toBeLessThan(0.1);
    }

    const u3dReport = validateU3DBuffer(details.u3dBytes);
    expect(u3dReport.valid).toBe(true);
    expect(u3dReport.errors).toEqual([]);
    expect(u3dReport.texturePngCount).toBe(2);
    expect(u3dReport.parsedMetadata.decodedTextures.size).toBe(2);
    expect(u3dReport.parsedMetadata.zSpan).toBeGreaterThanOrEqual(1.9);

    expect(details.uris).toContain("tel:+918521806846");
    expect(details.uris).toContain(
      "https://wa.me/918521806846?text=Hello%20Aditi%20Sharma%2C%20I%20received%20your%20digital%20business%20card%20and%20would%20like%20to%20connect.",
    );
    expect(details.uris).toContain("mailto:aditi@zoomdigital.in?subject=Enquiry%20for%20ZoomDigital");
    expect(details.uris).toContain("https://zoomdigital.in/");
    expect(details.uris).toContain("https://www.google.com/maps/dir/?api=1&destination=Patna%2C%20India");
    expect(details.uris).toContain("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard");
    expect(details.uris).toContain("https://www.linkedin.com/in/aditi-sharma");
    expect(details.uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");
  }, 20000);

  it("supports genuine 3D U3D PDF generation across all 16 templates", async () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(16);

    for (const tpl of TEMPLATE_REGISTRY) {
      const card = makeCard({
        id: `card-${tpl.id}`,
        slug: `slug-${tpl.id}`,
        templateId: tpl.id,
        theme: {
          primaryColor: tpl.tokens.primaryColor,
          accentColor: tpl.tokens.accentColor,
        },
      });

      const generated = await generate3DInteractiveCardPdf(card, {
        origin: "https://business-smart-card.vercel.app",
        useCache: false,
      });
      const pdfDoc = await PDFDocument.load(generated.bytes);
      const details = extract3DAnnotationDetails(pdfDoc);

      expect(details.annot3D, `${tpl.id} missing 3D annotation`).toBeTruthy();
      expect(details.viewNames).toHaveLength(4);
      const u3dReport = validateU3DBuffer(details.u3dBytes);
      expect(u3dReport.valid, `${tpl.id} invalid U3D: ${u3dReport.errors.join(", ")}`).toBe(true);
    }
  }, 45000);

  it("enforces 404/401 authorization on 3D PDF routes while serving valid published 3D PDFs", async () => {
    mockResolveSlug.mockResolvedValue({ status: "not_found" });
    const missingRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/secret-draft/pdf?mode=3d"),
      { params: Promise.resolve({ slug: "secret-draft" }) },
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get("cache-control")).toBe("no-store");

    mockGetCurrentContext.mockResolvedValue(null);
    const unauthOwnerRes = await ownerCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/dashboard/cards/card_123/pdf?mode=3d"),
      { params: Promise.resolve({ cardId: "card_123" }) },
    );
    expect(unauthOwnerRes.status).toBe(401);

    const card = makeCard();
    mockResolveSlug.mockResolvedValue({ status: "active", canonicalSlug: "aditi-sharma", card });
    const okRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/pdf?mode=3d&download=1"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("application/pdf");
    expect(okRes.headers.get("content-disposition")).toContain("Aditi-Sharma-3D-Business-Card.pdf");

    const parsed = await PDFDocument.load(new Uint8Array(await okRes.arrayBuffer()));
    const details = extract3DAnnotationDetails(parsed);
    expect(details.annot3D).toBeTruthy();
    expect(validateU3DBuffer(details.u3dBytes).valid).toBe(true);
  }, 20000);
});
