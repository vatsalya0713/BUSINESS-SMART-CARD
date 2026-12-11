// @vitest-environment node
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { CardPublicView } from "@/types";

import { generateFlipInteractiveCardPdf } from "../pdf/generate-flip-card-pdf";
import { renderExactWebsiteCardFaces } from "../pdf/render-exact-card-faces";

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
    id: "card-aditi-flip",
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

function inspectFlipPdfPage(pdfDoc: PDFDocument, pageIndex: number) {
  const page = pdfDoc.getPage(pageIndex);
  const annots = page.node.lookup(PDFName.of("Annots"), PDFArray);
  const goToTargets: number[] = [];
  const uris: string[] = [];
  let hasJavaScriptAction = false;

  const page1Ref = pdfDoc.getPage(0).ref;
  const page2Ref = pdfDoc.getPage(1).ref;

  for (let i = 0; i < annots.size(); i += 1) {
    const dict = annots.lookup(i, PDFDict);
    const action = dict.lookupMaybe(PDFName.of("A"), PDFDict);
    if (!action) continue;
    const sType = action.get(PDFName.of("S"))?.toString();
    if (sType === "/JavaScript" || sType === "/JS") {
      hasJavaScriptAction = true;
    } else if (sType === "/GoTo") {
      const dest = action.lookupMaybe(PDFName.of("D"), PDFArray);
      const targetRef = dest?.get(0);
      if (targetRef === page1Ref) goToTargets.push(1);
      else if (targetRef === page2Ref) goToTargets.push(2);
    } else if (sType === "/URI") {
      const uriObj = action.get(PDFName.of("URI"));
      if (uriObj instanceof PDFString) uris.push(uriObj.decodeText());
    }
  }

  return { goToTargets, uris, hasJavaScriptAction };
}

describe("Exact Design Interactive Flip PDF (?mode=flip)", () => {
  beforeEach(() => {
    mockResolveSlug.mockReset();
    mockGetById.mockReset();
    mockGetCurrentContext.mockReset();
  });

  it("renders Aditi Sharma Noir Luxe exact website Front & Back faces and builds 2-page internal Flip PDF", async () => {
    const card = makeCard({ templateId: "noir-luxe" });
    const faces = await renderExactWebsiteCardFaces(card, {
      origin: "https://business-smart-card.vercel.app",
    });

    expect(faces.renderedWith).toBe("satori");
    expect(faces.width).toBe(1400);
    expect(faces.height).toBe(800);
    expect(faces.templateName).toBe("Noir Luxe");
    expect(faces.backHotspots.map((h) => h.kind)).toEqual(
      expect.arrayContaining(["qr", "vcard", "phone", "whatsapp", "email", "website", "directions", "social"]),
    );

    const generated = await generateFlipInteractiveCardPdf(card, {
      origin: "https://business-smart-card.vercel.app",
      useCache: false,
    });

    expect(generated.pageCount).toBe(2);
    expect(generated.filename).toBe("Aditi-Sharma-Interactive-Flip-Card.pdf");
    expect(generated.renderedWith).toBe("satori");

    const rawText = Buffer.from(generated.bytes).toString("latin1");
    expect(rawText.startsWith("%PDF-")).toBe(true);
    expect(rawText).not.toContain("/S /JavaScript");
    expect(rawText).not.toContain("/JS");

    const pdfDoc = await PDFDocument.load(generated.bytes);
    expect(pdfDoc.getPageCount()).toBe(2);
    expect(pdfDoc.getPage(0).getSize()).toEqual({ width: 720, height: 540 });
    expect(pdfDoc.getPage(1).getSize()).toEqual({ width: 720, height: 540 });
    expect(pdfDoc.catalog.get(PDFName.of("PageLayout"))?.toString()).toBe("/SinglePage");

    const p1 = inspectFlipPdfPage(pdfDoc, 0);
    expect(p1.hasJavaScriptAction).toBe(false);
    // Reset -> page 1, Flip -> page 2
    expect(p1.goToTargets).toEqual([1, 2]);
    expect(p1.uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");

    const p2 = inspectFlipPdfPage(pdfDoc, 1);
    expect(p2.hasJavaScriptAction).toBe(false);
    // Front -> page 1
    expect(p2.goToTargets).toEqual([1]);
    expect(p2.uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");
    expect(p2.uris).toContain("tel:+918521806846");
    expect(p2.uris).toContain(
      "https://wa.me/918521806846?text=Hello%20Aditi%20Sharma%2C%20I%20received%20your%20digital%20business%20card%20and%20would%20like%20to%20connect.",
    );
    expect(p2.uris).toContain("mailto:aditi@zoomdigital.in?subject=Enquiry%20for%20ZoomDigital");
    expect(p2.uris).toContain("https://zoomdigital.in/");
    expect(p2.uris).toContain("https://www.google.com/maps/dir/?api=1&destination=Patna%2C%20India");
    expect(p2.uris).toContain("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard");
    expect(p2.uris).toContain("https://www.linkedin.com/in/aditi-sharma");
  }, 25000);

  it("renders all 16 templates with Satori and builds valid 2-page Interactive Flip PDFs", async () => {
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

      const generated = await generateFlipInteractiveCardPdf(card, {
        origin: "https://business-smart-card.vercel.app",
        useCache: false,
      });

      expect(generated.renderedWith, `${tpl.id} fell back from Satori`).toBe("satori");
      const pdfDoc = await PDFDocument.load(generated.bytes);
      expect(pdfDoc.getPageCount()).toBe(2);

      const p1 = inspectFlipPdfPage(pdfDoc, 0);
      const p2 = inspectFlipPdfPage(pdfDoc, 1);
      expect(p1.goToTargets, `${tpl.id} Page 1 GoTo targets`).toEqual([1, 2]);
      expect(p2.goToTargets, `${tpl.id} Page 2 GoTo targets`).toEqual([1]);
    }
  }, 45000);

  it("enforces 404/401 authorization on ?mode=flip routes while serving valid published flip PDFs", async () => {
    mockResolveSlug.mockResolvedValue({ status: "not_found" });
    const missingRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/private-card/pdf?mode=flip"),
      { params: Promise.resolve({ slug: "private-card" }) },
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get("cache-control")).toBe("no-store");

    mockGetCurrentContext.mockResolvedValue(null);
    const unauthOwnerRes = await ownerCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/dashboard/cards/card_123/pdf?mode=flip"),
      { params: Promise.resolve({ cardId: "card_123" }) },
    );
    expect(unauthOwnerRes.status).toBe(401);

    const card = makeCard();
    mockResolveSlug.mockResolvedValue({ status: "active", canonicalSlug: "aditi-sharma", card });
    const okRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/pdf?mode=flip&download=1"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("application/pdf");
    expect(okRes.headers.get("content-disposition")).toContain("Aditi-Sharma-Interactive-Flip-Card.pdf");

    const parsed = await PDFDocument.load(new Uint8Array(await okRes.arrayBuffer()));
    expect(parsed.getPageCount()).toBe(2);
    expect(inspectFlipPdfPage(parsed, 0).goToTargets).toEqual([1, 2]);
  }, 25000);
});
