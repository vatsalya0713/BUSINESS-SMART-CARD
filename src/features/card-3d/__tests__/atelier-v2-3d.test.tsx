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
import { AtelierTemplate } from "@/features/templates/renderers/atelier";
import { getTemplateById } from "@/features/templates/registry";
import { resolveTokens } from "@/features/templates/tokens";
import { generateLuxuryOnePageCardPdf } from "@/lib/pdf/generate-luxury-card-pdf";
import type { CardPublicView } from "@/types";

const DYNAMIC_ATELIER_CARD: CardPublicView = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "kabir-malhotra-couture",
  name: "Kabir Malhotra Atelier",
  templateId: "atelier",
  templateVersion: "1.0.0",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Kabir Malhotra",
    designation: "Bridal Couturier & Textile Director",
    bio: "Bespoke hand-embroidered menswear and bridal silhouettes crafted in New Delhi.",
  },
  business: {
    companyName: "Maison Malhotra",
    category: "other",
    tagline: "Heirloom zari & architectural tailoring",
    logoUrl: "https://cdn.example.com/maison-malhotra-logo.png",
  },
  contact: {
    phone: "+91 98111 22334",
    whatsapp: "+91 98111 22334",
    email: "concierge@maisonmalhotra.in",
    website: "https://maisonmalhotra.in",
    address: "Mehrauli, New Delhi",
  },
  socials: [{ platform: "instagram", url: "https://instagram.com/maisonmalhotra" }],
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

describe("Atelier V2.0 Haute Couture 3D Card", () => {
  it("resolves exact Warm Champagne Ivory, Deep Espresso, and Antique Champagne tokens", () => {
    const atelier = getTemplateById("atelier")!;
    expect(atelier).toBeDefined();
    expect(atelier.tokens.backgroundColor).toBe("#F2E7D4");
    expect(atelier.tokens.surfaceColor).toBe("#FAF7F0");
    expect(atelier.tokens.textColor).toBe("#382719");
    expect(atelier.tokens.accentColor).toBe("#B18A4A");
    expect(atelier.tokens.mutedTextColor).toBe("#827464");
    expect(atelier.tokens.borderColor).toBe("#C6A46A");
    expect(atelier.tokens.headingFont).toBe("cormorant");
    expect(atelier.tokens.bodyFont).toBe("manrope");

    const tokens = resolveTokens(atelier);
    const appearance = resolvePhysicalCardAppearance("atelier", tokens);
    expect(appearance.layoutVariant).toBe("atelier-couture");
    expect(appearance.isDark).toBe(false);
    expect(appearance.textColor).toBe("#382719");
    expect(appearance.mutedTextColor).toBe("#827464");
    expect(appearance.accentColor).toBe("#B18A4A");
    expect(appearance.edgeColor).toBe("#C6A46A");
    expect(appearance.edgeHighlightColor).toBe("#E5CB91");
    expect(appearance.materialConfig.texture).toBe("silk-cotton");
  });

  it("renders dynamic Front & Back faces, uploaded logo, ivory luxury controls, and flip/reset interactions", async () => {
    const atelier = getTemplateById("atelier")!;
    const { container } = render(
      <PhysicalBusinessCard3D
        card={DYNAMIC_ATELIER_CARD}
        template={atelier}
        variant="luxury"
        interactive
      />,
    );

    const cardRoot = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(cardRoot.dataset.side).toBe("front");
    expect(cardRoot.dataset.finish).toBe("gold-foil");

    // Front content & uploaded logo rendered dynamically (no hardcoded Riya Chauhan fallback)
    expect(screen.getByText("Kabir Malhotra")).toBeTruthy();
    expect(screen.getByText("Bridal Couturier & Textile Director")).toBeTruthy();
    expect(screen.getByText("/kabir-malhotra-couture")).toBeTruthy();
    const uploadedLogo = screen.getByAltText("Maison Malhotra logo") as HTMLImageElement;
    expect(uploadedLogo.src).toBe("https://cdn.example.com/maison-malhotra-logo.png");

    // Flip, check QR + Save Contact + WhatsApp, then Reset
    fireEvent.click(screen.getByRole("button", { name: /flip card to back/i }));
    expect(cardRoot.dataset.side).toBe("back");

    await waitFor(() => {
      const qrImg = screen.getByAltText("Scan QR code for Kabir Malhotra") as HTMLImageElement;
      expect(qrImg.src).toContain("data:image/png;base64");
    });
    expect(screen.getByRole("button", { name: "Download vCard contact" })).toBeTruthy();
    expect(screen.getByText("concierge@maisonmalhotra.in")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(cardRoot.dataset.side).toBe("front");
  });

  it("handles missing optional fields gracefully across marketplace 3D preview and profile template", () => {
    const atelier = getTemplateById("atelier")!;
    const tokens = resolveTokens(atelier);
    const minimalCard: CardPublicView = {
      ...DYNAMIC_ATELIER_CARD,
      business: { companyName: "Minimal Atelier", category: "other" },
      contact: {},
      socials: [],
    };

    const { unmount } = render(<Interactive3DTemplatePreview template={atelier} card={minimalCard} />);
    const stage = screen.getByTestId("template-3d-preview-atelier");
    expect(stage.textContent).toContain("Kabir Malhotra");
    expect(stage.textContent).toContain("Minimal Atelier");
    unmount();

    render(<AtelierTemplate card={minimalCard} tokens={tokens} interactive={false} />);
    expect(screen.getByRole("heading", { name: "Kabir Malhotra" })).toBeTruthy();
  });

  it("exports interactive Luxury PDF for Atelier cards preserving tel, WhatsApp, mail, website, directions, and vCard actions", async () => {
    const result = await generateLuxuryOnePageCardPdf(DYNAMIC_ATELIER_CARD, {
      origin: "https://business-smart-card.vercel.app",
      layout: "desktop",
      useCache: false,
    });

    expect(result.bytes.byteLength).toBeGreaterThan(1500);
    expect(result.templateName).toBe("Atelier");
    expect(result.linkUris.some((u) => u.startsWith("tel:+919811122334"))).toBe(true);
    expect(result.linkUris.some((u) => u.startsWith("https://wa.me/919811122334"))).toBe(true);
    expect(result.linkUris.some((u) => u.startsWith("mailto:concierge@maisonmalhotra.in"))).toBe(true);
    expect(result.linkUris.some((u) => u.includes("/api/cards/kabir-malhotra-couture/vcard"))).toBe(true);
    expect(result.linkUris.some((u) => u.includes("/v/kabir-malhotra-couture"))).toBe(true);
  });
});
