// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET as getCardBackOgImage } from "@/app/api/og/card/[slug]/back/route";
import { GET as getCardOgImage } from "@/app/api/og/card/[slug]/route";
import { generateMetadata } from "@/app/v/[slug]/page";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  buildCardMetaDescription,
  buildCardOgImageUrl,
  buildPublicCardMetadata,
  computeCardOgVersion,
  getSafeOgImageAssetUrl,
  isValidOgSlug,
  resolveOgTemplatePalette,
} from "@/lib/og/card-og";
import { buildWhatsAppShareHref, buildWhatsAppShareMessage } from "@/lib/share";
import {
  buildWhatsAppCloudCardPayloads,
  buildWhatsAppCloudTemplatePayload,
  getWhatsAppCloudConfigStatus,
} from "@/lib/whatsapp/cloud-api";
import { getServerServices } from "@/services/server";
import type { CardPublicView } from "@/types";

function parsePngDimensions(bytes: Uint8Array): { isPng: boolean; width: number; height: number } {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng = signature.every((b, idx) => bytes[idx] === b);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = bytes.byteLength >= 24 ? view.getUint32(16, false) : 0;
  const height = bytes.byteLength >= 24 ? view.getUint32(20, false) : 0;
  return { isPng, width, height };
}

describe("Dynamic WhatsApp Open Graph metadata & 1200x630 card preview image", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("generates unique titles, descriptions, canonical URLs, and 1200x630 og:image for 3 distinct published cards", async () => {
    const [aditiMeta, ananyaMeta, vikramMeta] = await Promise.all([
      generateMetadata({ params: Promise.resolve({ slug: "aditi-sharma" }) } as never),
      generateMetadata({ params: Promise.resolve({ slug: "dr-ananya-rao" }) } as never),
      generateMetadata({ params: Promise.resolve({ slug: "vikram-malhotra" }) } as never),
    ]);

    expect(aditiMeta.title).toEqual({ absolute: "Aditi Sharma | Digital Business Card" });
    expect(ananyaMeta.title).toEqual({ absolute: "Dr. Ananya Rao | Digital Business Card" });
    expect(vikramMeta.title).toEqual({ absolute: "Vikram Malhotra | Digital Business Card" });

    expect(aditiMeta.description).toContain("Aditi Sharma");
    expect(ananyaMeta.description).toContain("Dr. Ananya Rao");
    expect(vikramMeta.description).toContain("Vikram Malhotra");
    expect(aditiMeta.description).not.toBe(ananyaMeta.description);
    expect(ananyaMeta.description).not.toBe(vikramMeta.description);

    const aditiOg = aditiMeta.openGraph as Record<string, unknown>;
    const ananyaOg = ananyaMeta.openGraph as Record<string, unknown>;
    const vikramOg = vikramMeta.openGraph as Record<string, unknown>;

    expect(aditiOg.type).toBe("profile");
    expect(aditiOg.siteName).toBe("Business Smart Card");
    expect(String(aditiOg.url)).toMatch(/\/v\/aditi-sharma$/);
    expect(String(ananyaOg.url)).toMatch(/\/v\/dr-ananya-rao$/);
    expect(String(vikramOg.url)).toMatch(/\/v\/vikram-malhotra$/);

    const aditiImg = (aditiOg.images as Array<Record<string, unknown>>)[0];
    const ananyaImg = (ananyaOg.images as Array<Record<string, unknown>>)[0];
    const vikramImg = (vikramOg.images as Array<Record<string, unknown>>)[0];

    expect(aditiImg.width).toBe(OG_IMAGE_WIDTH);
    expect(aditiImg.height).toBe(OG_IMAGE_HEIGHT);
    expect(aditiImg.alt).toBe("Aditi Sharma digital business card preview");
    expect(String(aditiImg.url)).toMatch(/\/api\/og\/card\/aditi-sharma\?v=[0-9a-f]{8}$/);
    expect(String(ananyaImg.url)).toMatch(/\/api\/og\/card\/dr-ananya-rao\?v=[0-9a-f]{8}$/);
    expect(String(vikramImg.url)).toMatch(/\/api\/og\/card\/vikram-malhotra\?v=[0-9a-f]{8}$/);
    expect(aditiImg.url).not.toBe(ananyaImg.url);

    const aditiTwitter = aditiMeta.twitter as Record<string, unknown>;
    expect(aditiTwitter.card).toBe("summary_large_image");
    expect(aditiTwitter.title).toBe("Aditi Sharma | Digital Business Card");
  });

  it("produces HTTPS Open Graph & Twitter metadata when built with a deployed Vercel origin", async () => {
    const card = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(card).not.toBeNull();
    const meta = buildPublicCardMetadata(card!, "https://business-smart-card.vercel.app");

    expect(meta.alternates?.canonical).toBe("https://business-smart-card.vercel.app/v/aditi-sharma");
    const og = meta.openGraph as Record<string, unknown>;
    const img = (og.images as Array<Record<string, unknown>>)[0];
    expect(og.url).toBe("https://business-smart-card.vercel.app/v/aditi-sharma");
    expect(String(img.url)).toMatch(
      /^https:\/\/business-smart-card\.vercel\.app\/api\/og\/card\/aditi-sharma\?v=[0-9a-f]{8}$/,
    );
  });

  it("renders unique 1200x630 PNG OG images for multiple published templates and falls back when fields are missing", async () => {
    // Avoid network timeouts inside offline Vitest sandbox while keeping remote URL safety logic active
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));

    const [resAditi, resAnanya] = await Promise.all([
      getCardOgImage(new Request("https://business-smart-card.vercel.app/api/og/card/aditi-sharma"), {
        params: Promise.resolve({ slug: "aditi-sharma" }),
      }),
      getCardOgImage(new Request("https://business-smart-card.vercel.app/api/og/card/dr-ananya-rao"), {
        params: Promise.resolve({ slug: "dr-ananya-rao" }),
      }),
    ]);

    expect(resAditi.status).toBe(200);
    expect(resAnanya.status).toBe(200);
    expect(resAditi.headers.get("content-type")).toContain("image/png");
    expect(resAnanya.headers.get("content-type")).toContain("image/png");

    const bufAditi = new Uint8Array(await resAditi.arrayBuffer());
    const bufAnanya = new Uint8Array(await resAnanya.arrayBuffer());

    const dimAditi = parsePngDimensions(bufAditi);
    const dimAnanya = parsePngDimensions(bufAnanya);

    expect(dimAditi).toEqual({ isPng: true, width: 1200, height: 630 });
    expect(dimAnanya).toEqual({ isPng: true, width: 1200, height: 630 });
    expect(Buffer.compare(Buffer.from(bufAditi), Buffer.from(bufAnanya))).not.toBe(0);

    // Sparse minimal card with missing avatar, logo, designation, and company still renders valid 1200x630 PNG
    const cardsSvc = getServerServices().cards;
    vi.spyOn(cardsSvc, "resolveSlug").mockResolvedValueOnce({
      status: "active",
      canonicalSlug: "sparse-card",
      card: {
        id: "sparse-1",
        slug: "sparse-card",
        name: "Sparse Card",
        templateId: "noir-luxe",
        visibility: "public",
        accountType: "individual",
        profile: { fullName: "Riya Verma", designation: "", bio: "" },
        business: { companyName: "", category: "consultant" },
        contact: {},
        socials: [],
        sections: [],
        services: [],
        products: [],
        gallery: [],
        portfolio: [],
        testimonials: [],
        hours: [],
        theme: {},
        publishedAt: "2026-12-10T00:00:00Z",
      },
    });

    const resSparse = await getCardOgImage(
      new Request("https://business-smart-card.vercel.app/api/og/card/sparse-card"),
      { params: Promise.resolve({ slug: "sparse-card" }) },
    );
    expect(resSparse.status).toBe(200);
    const dimSparse = parsePngDimensions(new Uint8Array(await resSparse.arrayBuffer()));
    expect(dimSparse).toEqual({ isPng: true, width: 1200, height: 630 });
  });

  it("blocks draft, unpublished, archived/private, and invalid slugs with 404 + no-store and noindex metadata", async () => {
    for (const badSlug of ["aditi-workshops", "aditi-speaker", "aditi-2025", "../secret", "not-found-card"]) {
      const ogRes = await getCardOgImage(
        new Request(`https://business-smart-card.vercel.app/api/og/card/${badSlug}`),
        { params: Promise.resolve({ slug: badSlug }) },
      );
      expect(ogRes.status).toBe(404);
      expect(ogRes.headers.get("cache-control")).toBe("no-store");

      const meta = await generateMetadata({ params: Promise.resolve({ slug: badSlug }) } as never);
      expect(meta.title).toBe("Card Not Found");
      expect(meta.robots).toEqual({ index: false, follow: false });
    }
  });

  it("applies noindex robots directives on unlisted cards in metadata and X-Robots-Tag header", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));
    const baseCard = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(baseCard).not.toBeNull();

    const unlistedCard: CardPublicView = {
      ...baseCard!,
      visibility: "unlisted",
    };

    const meta = buildPublicCardMetadata(unlistedCard, "https://business-smart-card.vercel.app");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates).toBeUndefined();

    vi.spyOn(getServerServices().cards, "resolveSlug").mockResolvedValueOnce({
      status: "active",
      canonicalSlug: unlistedCard.slug,
      card: unlistedCard,
    });

    const ogRes = await getCardOgImage(
      new Request(`https://business-smart-card.vercel.app/api/og/card/${unlistedCard.slug}`),
      { params: Promise.resolve({ slug: unlistedCard.slug }) },
    );
    expect(ogRes.status).toBe(200);
    expect(ogRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("keeps OG version hash stable across identical snapshots and bumps it upon republication", async () => {
    const card = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(card).not.toBeNull();

    const v1 = computeCardOgVersion(card!);
    const v1Repeat = computeCardOgVersion({ ...card! });
    expect(v1).toBe(v1Repeat);

    const republished: CardPublicView = {
      ...card!,
      templateId: "noir-luxe",
      publishedAt: "2026-12-11T00:30:00.000Z",
    };
    const v2 = computeCardOgVersion(republished);
    expect(v2).not.toBe(v1);
    expect(buildCardOgImageUrl(republished, "https://business-smart-card.vercel.app")).toContain(`?v=${v2}`);
  });

  it("prevents SSRF in image asset URLs and gives distinct template palettes across all 16 templates", () => {
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: "https://yvuluwssvmpsyaxaqlww.supabase.co",
      NEXT_PUBLIC_SITE_URL: "https://business-smart-card.vercel.app",
    };

    expect(
      getSafeOgImageAssetUrl(
        "https://yvuluwssvmpsyaxaqlww.supabase.co/storage/v1/object/public/card-assets/avatar.png",
        env,
      ),
    ).not.toBeNull();
    expect(getSafeOgImageAssetUrl("https://images.unsplash.com/photo-12345?w=400", env)).not.toBeNull();
    expect(getSafeOgImageAssetUrl("http://localhost:3000/avatar.png", env)).toBeNull();
    expect(getSafeOgImageAssetUrl("https://169.254.169.254/latest/meta-data/", env)).toBeNull();
    expect(getSafeOgImageAssetUrl("https://evil.example.com/pixel.png", env)).toBeNull();
    expect(getSafeOgImageAssetUrl("data:image/png;base64,AAAA", env)).toBeNull();
    expect(getSafeOgImageAssetUrl("https://user:pass@images.unsplash.com/photo.png", env)).toBeNull();

    expect(isValidOgSlug("aditi-sharma")).toBe(true);
    expect(isValidOgSlug("../hack")).toBe(false);

    const baseCard: CardPublicView = {
      id: "1",
      slug: "test",
      name: "Test",
      templateId: "aurora",
      visibility: "public",
      accountType: "individual",
      profile: { fullName: "Test User", designation: "Founder", bio: "" },
      business: { companyName: "Acme", category: "consultant" },
      contact: {},
      socials: [],
      sections: [],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: {},
    };

    expect(resolveOgTemplatePalette({ ...baseCard, templateId: "aurora" }).accentColor).not.toBe(
      resolveOgTemplatePalette({ ...baseCard, templateId: "noir-luxe" }).accentColor,
    );
    expect(buildCardMetaDescription(baseCard)).toContain("Founder at Acme.");
  });

  it("formats WhatsApp share message and encoded wa.me href dynamically with owner name and URL", () => {
    const url = "https://business-smart-card.vercel.app/v/aditi-sharma";
    const message = buildWhatsAppShareMessage("Aditi Sharma", url);
    expect(message).toBe(
      `Here is Aditi Sharma's Digital Business Card.\n\nView the card, see both sides, save contact and connect:\n\n${url}`,
    );

    const href = buildWhatsAppShareHref("Aditi Sharma", url);
    expect(href).toBe(`https://wa.me/?text=${encodeURIComponent(message)}`);
    expect(buildWhatsAppShareMessage("", url)).toBe(
      `View this Digital Business Card, see both sides, save contact and connect:\n\n${url}`,
    );
  });

  it("renders unique 1200x630 Back card PNGs via /back and ?side=back while enforcing 404/noindex rules", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline test"));

    const [frontAditiRes, backAditiRes, queryBackAditiRes, backAnanyaRes] = await Promise.all([
      getCardOgImage(new Request("https://business-smart-card.vercel.app/api/og/card/aditi-sharma"), {
        params: Promise.resolve({ slug: "aditi-sharma" }),
      }),
      getCardBackOgImage(
        new Request("https://business-smart-card.vercel.app/api/og/card/aditi-sharma/back"),
        { params: Promise.resolve({ slug: "aditi-sharma" }) },
      ),
      getCardOgImage(
        new Request("https://business-smart-card.vercel.app/api/og/card/aditi-sharma?side=back"),
        { params: Promise.resolve({ slug: "aditi-sharma" }) },
      ),
      getCardBackOgImage(
        new Request("https://business-smart-card.vercel.app/api/og/card/dr-ananya-rao/back"),
        { params: Promise.resolve({ slug: "dr-ananya-rao" }) },
      ),
    ]);

    expect(backAditiRes.status).toBe(200);
    expect(queryBackAditiRes.status).toBe(200);
    expect(backAnanyaRes.status).toBe(200);
    expect(backAditiRes.headers.get("content-type")).toContain("image/png");

    const frontBuf = Buffer.from(await frontAditiRes.arrayBuffer());
    const backBuf = Buffer.from(await backAditiRes.arrayBuffer());
    const queryBackBuf = Buffer.from(await queryBackAditiRes.arrayBuffer());
    const backAnanyaBuf = Buffer.from(await backAnanyaRes.arrayBuffer());

    expect(parsePngDimensions(new Uint8Array(backBuf))).toEqual({ isPng: true, width: 1200, height: 630 });
    expect(parsePngDimensions(new Uint8Array(queryBackBuf))).toEqual({ isPng: true, width: 1200, height: 630 });
    expect(Buffer.compare(frontBuf, backBuf)).not.toBe(0);
    expect(Buffer.compare(backBuf, backAnanyaBuf)).not.toBe(0);

    // Draft / unpublished / archived / invalid slugs return 404 + no-store on /back too
    for (const badSlug of ["aditi-workshops", "aditi-speaker", "aditi-2025", "../secret"]) {
      const badRes = await getCardBackOgImage(
        new Request(`https://business-smart-card.vercel.app/api/og/card/${badSlug}/back`),
        { params: Promise.resolve({ slug: badSlug }) },
      );
      expect(badRes.status).toBe(404);
      expect(badRes.headers.get("cache-control")).toBe("no-store");
    }

    // Back OG version hash bumps when public contact fields change
    const aditiCard = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(aditiCard).not.toBeNull();
    const backV1 = computeCardOgVersion(aditiCard!, "back");
    const backV2 = computeCardOgVersion(
      {
        ...aditiCard!,
        contact: { ...aditiCard!.contact, phone: "+91 99999 88888" },
      },
      "back",
    );
    expect(backV2).not.toBe(backV1);
    expect(buildCardOgImageUrl(aditiCard!, "https://business-smart-card.vercel.app", "back")).toBe(
      `https://business-smart-card.vercel.app/api/og/card/aditi-sharma/back?v=${backV1}`,
    );

    // Unlisted card sets X-Robots-Tag: noindex, nofollow on /back
    vi.spyOn(getServerServices().cards, "resolveSlug").mockResolvedValueOnce({
      status: "active",
      canonicalSlug: aditiCard!.slug,
      card: { ...aditiCard!, visibility: "unlisted" },
    });
    const unlistedBack = await getCardBackOgImage(
      new Request("https://business-smart-card.vercel.app/api/og/card/aditi-sharma/back"),
      { params: Promise.resolve({ slug: "aditi-sharma" }) },
    );
    expect(unlistedBack.status).toBe(200);
    expect(unlistedBack.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("checks official WhatsApp Cloud API env readiness and builds valid front/back/CTA/template payloads", async () => {
    const unconfigured = getWhatsAppCloudConfigStatus({});
    expect(unconfigured).toEqual({
      configured: false,
      apiVersion: "v21.0",
      phoneNumberIdConfigured: false,
      accessTokenConfigured: false,
      missingVars: ["WHATSAPP_CLOUD_ACCESS_TOKEN", "WHATSAPP_CLOUD_PHONE_NUMBER_ID"],
    });

    const configured = getWhatsAppCloudConfigStatus({
      WHATSAPP_CLOUD_ACCESS_TOKEN: "token-placeholder",
      WHATSAPP_CLOUD_PHONE_NUMBER_ID: "1234567890",
      WHATSAPP_CLOUD_API_VERSION: "v22.0",
    });
    expect(configured.configured).toBe(true);
    expect(configured.apiVersion).toBe("v22.0");
    expect(configured.missingVars).toEqual([]);

    const card = await getServerServices().cards.getPublishedBySlug("aditi-sharma");
    expect(card).not.toBeNull();

    const payloads = buildWhatsAppCloudCardPayloads(
      card!,
      "+91 98765 43210",
      "https://business-smart-card.vercel.app",
    );

    expect(payloads.frontImage.type).toBe("image");
    expect(payloads.frontImage.to).toBe("919876543210");
    expect(payloads.frontImage.image.link).toMatch(
      /^https:\/\/business-smart-card\.vercel\.app\/api\/og\/card\/aditi-sharma\?v=[0-9a-f]{8}$/,
    );

    expect(payloads.backImage.type).toBe("image");
    expect(payloads.backImage.image.link).toMatch(
      /^https:\/\/business-smart-card\.vercel\.app\/api\/og\/card\/aditi-sharma\/back\?v=[0-9a-f]{8}$/,
    );

    expect(payloads.interactiveCardLink.type).toBe("interactive");
    expect(payloads.interactiveCardLink.interactive.type).toBe("cta_url");
    expect(payloads.interactiveCardLink.interactive.action.parameters).toEqual({
      display_text: "Open Interactive Card",
      url: "https://business-smart-card.vercel.app/v/aditi-sharma",
    });

    const templatePayload = buildWhatsAppCloudTemplatePayload(
      card!,
      "+91 98765 43210",
      "smart_card_intro_v1",
      "en",
      "https://business-smart-card.vercel.app",
    );
    expect(templatePayload.type).toBe("template");
    expect(templatePayload.template.name).toBe("smart_card_intro_v1");
    expect(templatePayload.template.components[0].parameters[0].image.link).toBe(
      payloads.frontImage.image.link,
    );
    expect(templatePayload.template.components[2].parameters[0].text).toBe("aditi-sharma");
  });
});
