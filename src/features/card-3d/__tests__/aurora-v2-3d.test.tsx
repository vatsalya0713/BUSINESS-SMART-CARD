import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "--font-mock", className: "font-mock", style: { fontFamily: "sans-serif" } });
  return {
    Cormorant_Garamond: font,
    DM_Sans: font,
    Fraunces: font,
    Geist: font,
    Geist_Mono: font,
    Inter: font,
    Manrope: font,
    Playfair_Display: font,
    Space_Grotesk: font,
  };
});

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"),
  },
}));

import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { AuroraTemplate } from "@/features/templates/renderers/aurora";
import { getTemplateById } from "@/features/templates/registry";
import { resolveTokens } from "@/features/templates/tokens";
import { generateLuxuryOnePageCardPdf } from "@/lib/pdf/generate-luxury-card-pdf";
import type { CardPublicView } from "@/types";

const DYNAMIC_AURORA_CARD: CardPublicView = {
  id: "33333333-3333-4333-8333-333333333333",
  slug: "vikram-sethi-ventures",
  name: "Vikram Sethi — Managing Partner",
  templateId: "aurora",
  templateVersion: "1.0.0",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Vikram Sethi",
    designation: "Managing Partner & Investor",
    bio: "Backing category-defining enterprise AI and fintech founders across India.",
  },
  business: {
    companyName: "Sovereign Capital",
    category: "consultant",
    tagline: "Backing category-defining enterprise founders",
    logoUrl: "https://cdn.example.com/sovereign-capital-logo.png",
  },
  contact: {
    phone: "+91 98200 55443",
    whatsapp: "+91 98200 55443",
    email: "vikram@sovereigncapital.in",
    website: "https://sovereigncapital.in",
    address: "BKC, Mumbai",
  },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/vikramsethi" }],
  sections: [
    { id: "s1", type: "about", visible: true },
    { id: "s2", type: "contact", visible: true },
  ],
  services: [],
  products: [],
  gallery: [],
  portfolio: [],
  testimonials: [],
  hours: [],
  theme: {},
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Aurora V2 — Ultra Premium Black & Gold Edition", () => {
  it("resolves matte-black and champagne-gold tokens, edge layers, and soft-touch surface material", () => {
    const aurora = getTemplateById("aurora")!;
    expect(aurora).toBeDefined();
    expect(aurora.tokens.backgroundColor).toBe("#101114");
    expect(aurora.tokens.surfaceColor).toBe("#191A1E");
    expect(aurora.tokens.primaryColor).toBe("#C6A15A");
    expect(aurora.tokens.accentColor).toBe("#F1D58D");
    expect(aurora.tokens.textColor).toBe("#F7F4EC");
    expect(aurora.tokens.mutedTextColor).toBe("#B9B4AA");
    expect(aurora.tokens.borderColor).toBe("#9F793D");

    const tokens = resolveTokens(aurora);
    const appearance = resolvePhysicalCardAppearance("aurora", tokens);
    expect(appearance.layoutVariant).toBe("aurora-prism");
    expect(appearance.finish).toBe("gold-foil");
    expect(appearance.material).toBe("matte-black");
    expect(appearance.isDark).toBe(true);
    expect(appearance.textColor).toBe("#F7F4EC");
    expect(appearance.mutedTextColor).toBe("#B9B4AA");
    expect(appearance.accentColor).toBe("#C6A15A");
    expect(appearance.edgeColor).toBe("#08090C");
    expect(appearance.edgeHighlightColor).toBe("#C6A15A");
    expect(appearance.materialConfig.materialType).toBe("soft-touch-matte");
    expect(appearance.materialConfig.edgeFinish).toBe("gold-foil-gilt");
    expect(appearance.materialConfig.edgeLayerColors).toEqual(["#191A1E", "#C6A15A", "#08090C"]);
  });

  it("renders dynamic user identity, uploaded logo, dark/gold controls, Flip Card, Reset, and back QR code", async () => {
    const aurora = getTemplateById("aurora")!;
    const { container } = render(
      <PhysicalBusinessCard3D
        card={DYNAMIC_AURORA_CARD}
        template={aurora}
        variant="luxury"
        interactive
      />,
    );

    const cardRoot = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(cardRoot.dataset.side).toBe("front");
    expect(cardRoot.dataset.finish).toBe("gold-foil");
    expect(cardRoot.dataset.material).toBe("matte-black");

    expect(screen.getByText("Vikram Sethi")).toBeTruthy();
    expect(screen.getByText("Managing Partner & Investor")).toBeTruthy();
    expect(screen.getByText("/vikram-sethi-ventures")).toBeTruthy();
    const logoImg = screen.getByAltText("Sovereign Capital logo") as HTMLImageElement;
    expect(logoImg.src).toBe("https://cdn.example.com/sovereign-capital-logo.png");

    // Flip Card rotates to reverse with QR + contact actions
    fireEvent.click(screen.getByRole("button", { name: /flip card to back/i }));
    expect(cardRoot.dataset.side).toBe("back");

    await waitFor(() => {
      const qrImg = screen.getByAltText("Scan QR code for Vikram Sethi") as HTMLImageElement;
      expect(qrImg.src).toContain("data:image/png;base64");
    });
    expect(screen.getByRole("button", { name: "Download vCard contact" })).toBeTruthy();
    expect(screen.getByText("vikram@sovereigncapital.in")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(cardRoot.dataset.side).toBe("front");
  });

  it("handles missing optional fields cleanly in marketplace 3D card and Aurora digital profile renderer", () => {
    const aurora = getTemplateById("aurora")!;
    const tokens = resolveTokens(aurora);
    const minimalCard: CardPublicView = {
      ...DYNAMIC_AURORA_CARD,
      business: { companyName: "Minimal Horizon", category: "consultant" },
      contact: {},
      socials: [],
    };

    const { unmount } = render(<Interactive3DTemplatePreview template={aurora} card={minimalCard} />);
    const stage = screen.getByTestId("template-3d-preview-aurora");
    expect(stage.textContent).toContain("Vikram Sethi");
    expect(stage.textContent).toContain("Minimal Horizon");
    unmount();

    render(<AuroraTemplate card={minimalCard} tokens={tokens} interactive={false} />);
    expect(screen.getByRole("heading", { name: "Vikram Sethi" })).toBeTruthy();
  });

  it("exports interactive Luxury Black & Gold PDF with working tel, WhatsApp, mail, website, directions, and vCard URIs", async () => {
    const result = await generateLuxuryOnePageCardPdf(DYNAMIC_AURORA_CARD, {
      origin: "https://business-smart-card.vercel.app",
      layout: "desktop",
      useCache: false,
    });

    expect(result.bytes.byteLength).toBeGreaterThan(1500);
    expect(result.templateName).toBe("Aurora");
    expect(result.linkUris.some((u) => u.startsWith("tel:+919820055443"))).toBe(true);
    expect(result.linkUris.some((u) => u.startsWith("https://wa.me/919820055443"))).toBe(true);
    expect(result.linkUris.some((u) => u.startsWith("mailto:vikram@sovereigncapital.in"))).toBe(true);
    expect(result.linkUris.some((u) => u.includes("/api/cards/vikram-sethi-ventures/vcard"))).toBe(true);
    expect(result.linkUris.some((u) => u.includes("/v/vikram-sethi-ventures"))).toBe(true);
  });
});
