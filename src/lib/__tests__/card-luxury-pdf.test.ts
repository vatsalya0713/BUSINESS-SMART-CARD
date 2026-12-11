// @vitest-environment node
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { CardPublicView } from "@/types";

import {
  buildLuxuryCardPdfFilename,
  generateLuxuryOnePageCardPdf,
} from "../pdf/generate-luxury-card-pdf";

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
    id: "card-aditi-luxury",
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

function inspectLuxuryPdfPage(pdfDoc: PDFDocument) {
  const page = pdfDoc.getPage(0);
  const annots = page.node.lookup(PDFName.of("Annots"), PDFArray);
  const uris: string[] = [];
  let hasJavaScriptAction = false;

  for (let i = 0; i < annots.size(); i += 1) {
    const dict = annots.lookup(i, PDFDict);
    const action = dict.lookupMaybe(PDFName.of("A"), PDFDict);
    if (!action) continue;
    const sType = action.get(PDFName.of("S"))?.toString();
    if (sType === "/JavaScript" || sType === "/JS") {
      hasJavaScriptAction = true;
    } else if (sType === "/URI") {
      const uriObj = action.get(PDFName.of("URI"));
      if (uriObj instanceof PDFString) uris.push(uriObj.decodeText());
    }
  }

  return { uris, hasJavaScriptAction };
}

describe("Ultra Premium One-Page Luxury PDF (?mode=luxury)", () => {
  beforeEach(() => {
    mockResolveSlug.mockReset();
    mockGetById.mockReset();
    mockGetCurrentContext.mockReset();
  });

  it("generates Aditi Sharma Noir Luxe Desktop A4 Landscape 1-page PDF with contact actions & Open Live Digital Card CTA", async () => {
    const card = makeCard();
    const generated = await generateLuxuryOnePageCardPdf(card, {
      origin: "https://business-smart-card.vercel.app",
      layout: "desktop",
      useCache: false,
    });

    expect(generated.pageCount).toBe(1);
    expect(generated.layout).toBe("desktop");
    expect(generated.filename).toBe("Business-Card-Aditi-Sharma.pdf");
    expect(generated.renderedWith).toBe("satori");
    expect(generated.pageSize.width).toBeCloseTo(841.89, 1);
    expect(generated.pageSize.height).toBeCloseTo(595.28, 1);

    const parsed = await PDFDocument.load(generated.bytes);
    expect(parsed.getPageCount()).toBe(1);
    expect(parsed.catalog.get(PDFName.of("PageLayout"))?.toString()).toBe("/SinglePage");

    const rawText = Buffer.from(generated.bytes).toString("latin1");
    expect(rawText).not.toContain("/JavaScript");

    const inspected = inspectLuxuryPdfPage(parsed);
    expect(inspected.hasJavaScriptAction).toBe(false);
    expect(inspected.uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");
    expect(inspected.uris).toContain("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard");
    expect(inspected.uris).toContain("tel:+918521806846");
    expect(inspected.uris.some((u) => u.startsWith("https://wa.me/918521806846"))).toBe(true);
    expect(inspected.uris.some((u) => u.startsWith("mailto:aditi@zoomdigital.in"))).toBe(true);
    expect(inspected.uris).toContain("https://zoomdigital.in/");
    expect(inspected.uris.some((u) => u.startsWith("https://www.google.com/maps/dir/"))).toBe(true);
  });

  it("generates Aditi Sharma Noir Luxe Mobile A4 Portrait 1-page PDF with mobile filename and all links", async () => {
    const card = makeCard();
    const generated = await generateLuxuryOnePageCardPdf(card, {
      origin: "https://business-smart-card.vercel.app",
      layout: "mobile",
      useCache: false,
    });

    expect(generated.pageCount).toBe(1);
    expect(generated.layout).toBe("mobile");
    expect(generated.filename).toBe("Business-Card-Aditi-Sharma-Mobile.pdf");
    expect(generated.pageSize.width).toBeCloseTo(595.28, 1);
    expect(generated.pageSize.height).toBeCloseTo(841.89, 1);
    expect(buildLuxuryCardPdfFilename(card, "desktop")).toBe("Business-Card-Aditi-Sharma.pdf");
    expect(buildLuxuryCardPdfFilename(card, "mobile")).toBe("Business-Card-Aditi-Sharma-Mobile.pdf");

    const parsed = await PDFDocument.load(generated.bytes);
    const inspected = inspectLuxuryPdfPage(parsed);
    expect(inspected.hasJavaScriptAction).toBe(false);
    expect(inspected.uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");
    expect(inspected.uris).toContain("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard");
    expect(inspected.uris).toContain("tel:+918521806846");
  });

  it("generates valid 1-page Luxury PDFs across all 16 templates with Satori rendering", async () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(16);

    for (const tpl of TEMPLATE_REGISTRY) {
      const card = makeCard({
        id: `luxury-${tpl.id}`,
        slug: `slug-${tpl.id}`,
        templateId: tpl.id,
        theme: {},
      });
      const generated = await generateLuxuryOnePageCardPdf(card, {
        origin: "https://business-smart-card.vercel.app",
        layout: "desktop",
        useCache: false,
      });

      expect(generated.renderedWith, `Template ${tpl.id} should render exact faces via Satori`).toBe("satori");
      expect(generated.pageCount).toBe(1);
      expect(generated.bytes.byteLength).toBeGreaterThan(20_000);
    }
  }, 30_000);

  it("enforces 404/401 authorization on ?mode=luxury API routes and serves Desktop & Mobile filenames", async () => {
    mockResolveSlug.mockResolvedValueOnce({ status: "not_found", card: null });
    const missingRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/private-card/pdf?mode=luxury"),
      { params: Promise.resolve({ slug: "private-card" }) },
    );
    expect(missingRes.status).toBe(404);

    mockGetCurrentContext.mockResolvedValueOnce(null);
    const unauthOwnerRes = await ownerCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/dashboard/cards/card-123/pdf?mode=luxury"),
      { params: Promise.resolve({ cardId: "card-123" }) },
    );
    expect(unauthOwnerRes.status).toBe(401);

    mockResolveSlug.mockResolvedValueOnce({ status: "ok", card: makeCard() });
    const mobileRes = await publicCardPdfGET(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/pdf?mode=luxury&layout=mobile&download=1"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(mobileRes.status).toBe(200);
    expect(mobileRes.headers.get("content-type")).toBe("application/pdf");
    expect(mobileRes.headers.get("content-disposition")).toContain(
      'filename="Business-Card-Aditi-Sharma-Mobile.pdf"',
    );
    const body = new Uint8Array(await mobileRes.arrayBuffer());
    expect(Buffer.from(body.slice(0, 4)).toString("ascii")).toBe("%PDF");
  });
});
