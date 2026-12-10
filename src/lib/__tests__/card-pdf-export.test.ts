// @vitest-environment node
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET as getPublicCardPdf } from "@/app/api/cards/[slug]/pdf/route";
import { GET as getPublicCardVcard } from "@/app/api/cards/[slug]/vcard/route";
import { GET as getDashboardCardPdf } from "@/app/api/dashboard/cards/[cardId]/pdf/route";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import {
  buildCardPdfFilename,
  computeCardPdfVersion,
  generateInteractiveCardPdf,
  sanitizePdfText,
} from "@/lib/pdf/generate-card-pdf";
import { getServerServices } from "@/services/server";
import type { CardPublicView } from "@/types";

async function extractPdfPageUris(pdfBytes: Uint8Array, pageIndex: number): Promise<string[]> {
  const doc = await PDFDocument.load(pdfBytes);
  const page = doc.getPage(pageIndex);
  const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (!annots) return [];

  const uris: string[] = [];
  for (let i = 0; i < annots.size(); i += 1) {
    const annot = annots.lookupMaybe(i, PDFDict);
    if (!annot) continue;
    const subtype = annot.lookupMaybe(PDFName.of("Subtype"), PDFName);
    if (subtype?.toString() !== "/Link") continue;
    const action = annot.lookupMaybe(PDFName.of("A"), PDFDict);
    if (!action) continue;
    const uriObj = action.lookupMaybe(PDFName.of("URI"), PDFString);
    if (uriObj) {
      uris.push(uriObj.decodeText());
    }
  }
  return uris;
}

describe("Interactive Two-Sided Business Card PDF Export & Hyperlink Annotations", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("generates distinct valid 2-page PDFs across all 16 templates with zero WinAnsi encoding errors", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));
    expect(TEMPLATE_REGISTRY).toHaveLength(16);

    const baseCard = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(baseCard).not.toBeNull();

    const firstBytesByTemplate = new Map<string, Uint8Array>();

    for (const tpl of TEMPLATE_REGISTRY) {
      const cardVariant: CardPublicView = {
        ...baseCard!,
        templateId: tpl.id,
        profile: {
          ...baseCard!.profile,
          fullName: "Aditi Sharma — Growth ✨",
        },
      };

      const generated = await generateInteractiveCardPdf(cardVariant, {
        origin: "https://business-smart-card.vercel.app",
        side: "complete",
        format: "digital",
        useCache: false,
      });

      expect(Buffer.from(generated.bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");
      expect(generated.pageCount).toBe(2);
      expect(generated.filename).toBe("Aditi-Sharma-Growth-Business-Card.pdf");

      const loaded = await PDFDocument.load(generated.bytes);
      expect(loaded.getPageCount()).toBe(2);

      firstBytesByTemplate.set(tpl.id, generated.bytes);
    }

    // Distinct template designs produce distinct PDF documents
    const auroraBuf = Buffer.from(firstBytesByTemplate.get("aurora")!);
    const noirBuf = Buffer.from(firstBytesByTemplate.get("noir-luxe")!);
    const terminalBuf = Buffer.from(firstBytesByTemplate.get("terminal")!);
    expect(Buffer.compare(auroraBuf, noirBuf)).not.toBe(0);
    expect(Buffer.compare(noirBuf, terminalBuf)).not.toBe(0);
  });

  it("embeds real PDF URI hyperlink annotations on Front and Back pages while dropping unsafe schemes", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));

    const testCard: CardPublicView = {
      id: "11111111-1111-4111-8111-111111111111",
      slug: "aditi-sharma",
      name: "Aditi Sharma Card",
      templateId: "noir-luxe",
      templateVersion: "1.0.0",
      visibility: "public",
      accountType: "individual",
      profile: {
        fullName: "Aditi Sharma",
        designation: "Product Designer",
        bio: "Designing modern digital identities.",
      },
      business: {
        companyName: "ZoomDigital",
        category: "consultant",
        tagline: "Crafting intuitive product experiences",
      },
      contact: {
        phone: "+91 98765 43210",
        whatsapp: "+91 98765 43210",
        email: "aditi@zoomdigital.in",
        website: "https://www.zoomdigital.in",
        address: "Residency Road, Bengaluru",
      },
      socials: [
        { platform: "linkedin", url: "https://linkedin.com/in/aditi-sharma" },
        { platform: "instagram", url: "javascript:alert(1)" },
      ],
      sections: [],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: {},
      publishedAt: "2026-12-10T00:00:00Z",
    };

    const generated = await generateInteractiveCardPdf(testCard, {
      origin: "https://business-smart-card.vercel.app",
      side: "complete",
      format: "digital",
      useCache: false,
    });

    const page1Uris = await extractPdfPageUris(generated.bytes, 0);
    const page2Uris = await extractPdfPageUris(generated.bytes, 1);

    expect(page1Uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");

    expect(page2Uris).toContain("tel:+919876543210");
    expect(
      page2Uris.some((u) =>
        u.startsWith(
          "https://wa.me/919876543210?text=Hello%20Aditi%20Sharma%2C%20I%20received%20your%20digital%20business%20card%20and%20would%20like%20to%20connect.",
        ),
      ),
    ).toBe(true);
    expect(page2Uris.some((u) => u.startsWith("mailto:aditi@zoomdigital.in"))).toBe(true);
    expect(page2Uris).toContain("https://www.zoomdigital.in/");
    expect(
      page2Uris.some((u) =>
        u.startsWith("https://www.google.com/maps/dir/?api=1&destination=Residency%20Road"),
      ),
    ).toBe(true);
    expect(page2Uris).toContain("https://linkedin.com/in/aditi-sharma");
    expect(page2Uris.some((u) => u.startsWith("javascript:"))).toBe(false);
    expect(page2Uris).toContain("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard");
    expect(page2Uris).toContain("https://business-smart-card.vercel.app/v/aditi-sharma");
  });

  it("supports single-side (front/back), print format (270x162 pt bleed), filenames & version cache invalidation", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));
    const card = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(card).not.toBeNull();

    expect(buildCardPdfFilename(card!)).toBe("Aditi-Sharma-Business-Card.pdf");
    expect(buildCardPdfFilename(card!, "front")).toBe("Aditi-Sharma-Business-Card-Front.pdf");
    expect(buildCardPdfFilename(card!, "back", "print")).toBe("Aditi-Sharma-Business-Card-Back-Print.pdf");

    const frontOnly = await generateInteractiveCardPdf(card!, { side: "front", format: "digital" });
    expect(frontOnly.pageCount).toBe(1);

    const backPrint = await generateInteractiveCardPdf(card!, { side: "back", format: "print" });
    expect(backPrint.pageCount).toBe(1);
    const loadedPrint = await PDFDocument.load(backPrint.bytes);
    const { width, height } = loadedPrint.getPage(0).getSize();
    expect(Math.round(width)).toBe(270);
    expect(Math.round(height)).toBe(162);

    const v1 = computeCardPdfVersion(card!, "complete", "digital");
    const v2 = computeCardPdfVersion(
      { ...card!, contact: { ...card!.contact, email: "new@zoomdigital.in" } },
      "complete",
      "digital",
    );
    expect(v1).not.toBe(v2);

    expect(sanitizePdfText("A — B “C” • 🚀")).toBe('A - B "C" |');
  });

  it("serves public PDF & vCard endpoints cleanly and blocks draft, unpublished, private & invalid slugs", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));

    const pdfRes = await getPublicCardPdf(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/pdf?download=1"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("content-type")).toBe("application/pdf");
    expect(pdfRes.headers.get("content-disposition")).toContain("attachment; filename=");
    const pdfBuf = new Uint8Array(await pdfRes.arrayBuffer());
    expect((await PDFDocument.load(pdfBuf)).getPageCount()).toBe(2);

    const vcardRes = await getPublicCardVcard(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/vcard"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(vcardRes.status).toBe(200);
    expect(vcardRes.headers.get("content-type")).toContain("text/vcard");
    const vcfText = await vcardRes.text();
    expect(vcfText).toContain("BEGIN:VCARD\r\n");
    expect(vcfText).toContain("FN:Aditi Sharma\r\n");
    expect(vcfText).toContain("URL;TYPE=PROFILE:https://business-smart-card.vercel.app/v/aditi-sharma\r\n");

    for (const restrictedSlug of ["aditi-workshops", "aditi-speaker", "aditi-2025", "../hack"]) {
      const restrictedPdf = await getPublicCardPdf(
        new Request(`https://business-smart-card.vercel.app/api/cards/${restrictedSlug}/pdf`),
        { params: Promise.resolve({ slug: restrictedSlug }) },
      );
      expect(restrictedPdf.status).toBe(404);
      expect(restrictedPdf.headers.get("cache-control")).toBe("no-store");

      const restrictedVcard = await getPublicCardVcard(
        new Request(`https://business-smart-card.vercel.app/api/cards/${restrictedSlug}/vcard`),
        { params: Promise.resolve({ slug: restrictedSlug }) },
      );
      expect(restrictedVcard.status).toBe(404);
      expect(restrictedVcard.headers.get("cache-control")).toBe("no-store");
    }

    // Unlisted published card sets X-Robots-Tag: noindex, nofollow on PDF and vCard
    const card = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    vi.spyOn(getServerServices().cards, "resolveSlug").mockResolvedValueOnce({
      status: "active",
      canonicalSlug: card!.slug,
      card: { ...card!, visibility: "unlisted" },
    });
    const unlistedPdf = await getPublicCardPdf(
      new Request("https://business-smart-card.vercel.app/api/cards/aditi-sharma/pdf"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(unlistedPdf.status).toBe(200);
    expect(unlistedPdf.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("allows owner draft PDF export through /api/dashboard/cards/[cardId]/pdf with private no-store cache", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));

    const draftRes = await getDashboardCardPdf(
      new Request("http://localhost:3000/api/dashboard/cards/card_demo_2/pdf"),
      { params: Promise.resolve({ cardId: "card_demo_2" }) },
    );
    expect(draftRes.status).toBe(200);
    expect(draftRes.headers.get("content-type")).toBe("application/pdf");
    expect(draftRes.headers.get("cache-control")).toBe("private, no-store");
    expect(draftRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    const invalidIdRes = await getDashboardCardPdf(
      new Request("http://localhost:3000/api/dashboard/cards/!invalid!/pdf"),
      { params: Promise.resolve({ cardId: "!invalid!" }) },
    );
    expect(invalidIdRes.status).toBe(400);
  });
});
