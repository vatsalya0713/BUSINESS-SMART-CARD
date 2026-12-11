import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { PublicCardContactActions } from "@/features/card-3d/public-card-contact-actions";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { buildWhatsAppContactMessage } from "@/lib/share";
import { buildVCard } from "@/lib/vcard";
import type { CardPublicView } from "@/types";

const SAMPLE_PUBLIC_CARD: CardPublicView = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "dr-ananya-rao",
  name: "Dr. Ananya Rao",
  templateId: "noir-luxe",
  templateVersion: "1.0.0",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Dr. Ananya Rao",
    designation: "Consultant Cardiologist",
    bio: "Preventive cardiology specialist serving Bengaluru.",
  },
  business: {
    companyName: "Rao Heart Care",
    category: "healthcare",
    tagline: "Precision heart care for every generation",
  },
  contact: {
    phone: "+91 (987) 654-3210",
    whatsapp: "+91 98765 43210",
    email: "care@raoheart.in",
    website: "https://raoheart.in",
    address: "100 Feet Road, Indiranagar, Bengaluru",
  },
  socials: [
    { platform: "linkedin", url: "https://linkedin.com/in/ananya" },
    { platform: "instagram", url: "javascript:alert(1)" },
  ],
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

describe("Interactive Public Digital Business Card Experience", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("supports direct Front / Back / Flip / Reset controls with accurate side indicators", () => {
    const { container } = render(
      <PhysicalBusinessCard3D card={SAMPLE_PUBLIC_CARD} template={TEMPLATE_REGISTRY[1]} interactive />,
    );

    const cardRoot = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    const frontBtn = screen.getByRole("button", { name: "Front" });
    const backBtn = screen.getByRole("button", { name: "Back" });
    const flipBtn = screen.getByRole("button", { name: /Flip card/i });
    const resetBtn = screen.getByRole("button", { name: "Reset view" });

    expect(cardRoot.dataset.side).toBe("front");
    expect(frontBtn.getAttribute("aria-pressed")).toBe("true");
    expect(backBtn.getAttribute("aria-pressed")).toBe("false");

    // Click Back directly
    fireEvent.click(backBtn);
    expect(cardRoot.dataset.side).toBe("back");
    expect(frontBtn.getAttribute("aria-pressed")).toBe("false");
    expect(backBtn.getAttribute("aria-pressed")).toBe("true");
    expect(Math.abs(Number(cardRoot.dataset.rotateY) % 360)).toBe(180);

    // Click Front directly
    fireEvent.click(frontBtn);
    expect(cardRoot.dataset.side).toBe("front");
    expect(frontBtn.getAttribute("aria-pressed")).toBe("true");
    expect(backBtn.getAttribute("aria-pressed")).toBe("false");

    // Flip toggle + Reset
    fireEvent.click(flipBtn);
    expect(cardRoot.dataset.side).toBe("back");
    fireEvent.click(resetBtn);
    expect(cardRoot.dataset.side).toBe("front");
  });

  it("supports luxury 3D card variant with Reset, Flip Card, and 3D View inspection modal", async () => {
    const { container } = render(
      <PhysicalBusinessCard3D
        card={SAMPLE_PUBLIC_CARD}
        template={TEMPLATE_REGISTRY[1]}
        variant="luxury"
        interactive
        large
      />,
    );

    const cardRoot = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(cardRoot.dataset.variant).toBe("luxury");
    expect(cardRoot.dataset.side).toBe("front");

    fireEvent.click(screen.getByRole("button", { name: /flip card to back/i }));
    expect(cardRoot.dataset.side).toBe("back");

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(cardRoot.dataset.side).toBe("front");

    fireEvent.click(screen.getByRole("button", { name: /open 3d view/i }));
    const modal = await screen.findByTestId("card-3d-expanded-modal");
    expect(modal).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /zoom in 3d card/i }));
    expect(screen.getByText("121%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /close 3d studio view/i }));
    await waitFor(() => {
      expect(screen.queryByTestId("card-3d-expanded-modal")).toBeNull();
    });
  });

  it("renders valid WhatsApp, Call, Email, Website, Directions, Social, vCard, and Share actions while hiding empty or unsafe fields", async () => {
    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-vcard-url");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    render(<PublicCardContactActions card={SAMPLE_PUBLIC_CARD} onOpenFullProfile={() => {}} />);

    const expectedWaMsg = buildWhatsAppContactMessage("Dr. Ananya Rao");
    expect(expectedWaMsg).toBe(
      "Hello Dr. Ananya Rao, I found your digital business card and would like to connect.",
    );

    const waLinks = screen.getAllByRole("link", { name: /whatsapp/i }) as HTMLAnchorElement[];
    expect(waLinks[0].href).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent(expectedWaMsg)}`,
    );

    const callLinks = screen.getAllByRole("link", { name: /^call$/i }) as HTMLAnchorElement[];
    expect(callLinks[0].href).toBe("tel:+919876543210");

    const emailLink = screen.getByRole("link", { name: /^email$/i }) as HTMLAnchorElement;
    expect(emailLink.href).toContain("mailto:care@raoheart.in");

    const websiteLink = screen.getByRole("link", { name: /^website$/i }) as HTMLAnchorElement;
    expect(websiteLink.href).toBe("https://raoheart.in/");

    const directionsLink = screen.getByRole("link", { name: /^directions$/i }) as HTMLAnchorElement;
    expect(directionsLink.href).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=100%20Feet%20Road%2C%20Indiranagar%2C%20Bengaluru",
    );

    // Unsafe javascript: social URL dropped, LinkedIn kept
    expect(screen.getByRole("link", { name: "Open linkedin" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Open instagram" })).toBeNull();

    // Save Contact downloads .vcf with CRLF endings and profile URL
    const saveButtons = screen.getAllByRole("button", { name: /save contact/i });
    fireEvent.click(saveButtons[0]);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    const vcardText = buildVCard(SAMPLE_PUBLIC_CARD, "https://business-smart-card.vercel.app/v/dr-ananya-rao");
    expect(vcardText).toContain("BEGIN:VCARD\r\n");
    expect(vcardText).toContain("FN:Dr. Ananya Rao\r\n");
    expect(vcardText).toContain("ORG:Rao Heart Care\r\n");
    expect(vcardText).toContain("TITLE:Consultant Cardiologist\r\n");
    expect(vcardText).toContain("TEL;TYPE=CELL,VOICE:+919876543210\r\n");
    expect(vcardText).toContain("EMAIL;TYPE=INTERNET,WORK:care@raoheart.in\r\n");
    expect(vcardText).toContain("URL;TYPE=PROFILE:https://business-smart-card.vercel.app/v/dr-ananya-rao\r\n");
    expect(vcardText).toContain("\r\nEND:VCARD");

    // Open Share dialog and verify QR + owner share message
    fireEvent.click(screen.getByRole("button", { name: /share card & qr code/i }));
    await waitFor(() => {
      const qr = screen.getByAltText("QR code for Dr. Ananya Rao") as HTMLImageElement;
      expect(qr.src).toContain("data:image/png;base64");
    });
    const shareWa = screen
      .getAllByRole("link", { name: /whatsapp/i })
      .find((el) => (el as HTMLAnchorElement).href.includes("Here%20is%20Dr.%20Ananya%20Rao"));
    expect(shareWa).toBeTruthy();

    const frontPngLink = screen.getByRole("link", { name: /front card png/i }) as HTMLAnchorElement;
    const backPngLink = screen.getByRole("link", { name: /back card png/i }) as HTMLAnchorElement;
    expect(frontPngLink.getAttribute("href")).toBe("/api/og/card/dr-ananya-rao");
    expect(backPngLink.getAttribute("href")).toBe("/api/og/card/dr-ananya-rao/back");
    expect(
      (screen.getByRole("link", { name: /download luxury one-page pdf/i }) as HTMLAnchorElement).getAttribute(
        "href",
      ),
    ).toBe("/api/cards/dr-ananya-rao/pdf?mode=luxury&layout=desktop&download=1");
    expect(
      (screen.getByRole("link", { name: /download interactive flip pdf/i }) as HTMLAnchorElement).getAttribute(
        "href",
      ),
    ).toBe("/api/cards/dr-ananya-rao/pdf?mode=flip&download=1");

    cleanup();

    // Open Download Interactive PDF modal (defaults to Luxury One-Page PDF), test Desktop & Mobile downloads, then switch to Flip, Standard & 3D tabs
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), { status: 200 }));
    render(<PublicCardContactActions card={SAMPLE_PUBLIC_CARD} />);
    const liveCardCta = screen.getByRole("link", { name: /open live digital card/i }) as HTMLAnchorElement;
    expect(liveCardCta.getAttribute("href")).toContain("/v/dr-ananya-rao#full-profile");

    fireEvent.click(screen.getByRole("button", { name: /download interactive pdf/i }));
    const luxuryStage = await screen.findByTestId("pdf-luxury-preview-stage");
    expect(luxuryStage.getAttribute("data-layout")).toBe("desktop");

    fireEvent.click(screen.getByRole("button", { name: /download luxury pdf \(desktop a4\)/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/cards/dr-ananya-rao/pdf?mode=luxury&layout=desktop&download=1",
        { method: "GET" },
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /mobile · a4 portrait/i }));
    expect(luxuryStage.getAttribute("data-layout")).toBe("mobile");
    fireEvent.click(screen.getByRole("button", { name: /download luxury pdf \(mobile a4\)/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/cards/dr-ananya-rao/pdf?mode=luxury&layout=mobile&download=1",
        { method: "GET" },
      );
    });

    fireEvent.click(screen.getByRole("tab", { name: /interactive flip pdf/i }));
    const flipStage = await screen.findByTestId("pdf-flip-preview-stage");
    expect(flipStage.getAttribute("data-side")).toBe("front");

    fireEvent.click(screen.getByRole("button", { name: /^flip$/i }));
    expect(flipStage.getAttribute("data-side")).toBe("back");
    fireEvent.click(screen.getByRole("button", { name: /^front$/i }));
    expect(flipStage.getAttribute("data-side")).toBe("front");

    fireEvent.click(screen.getByRole("button", { name: /download interactive flip pdf/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/cards/dr-ananya-rao/pdf?mode=flip&download=1",
        { method: "GET" },
      );
    });

    fireEvent.click(screen.getByRole("tab", { name: /standard pdf/i }));
    const sheet = await screen.findByTestId("pdf-preview-sheet");
    expect(sheet.getAttribute("data-page")).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: /page 2 · back/i }));
    expect(sheet.getAttribute("data-page")).toBe("2");

    fireEvent.click(screen.getByRole("button", { name: /print \+ bleed/i }));
    expect(sheet.getAttribute("data-format")).toBe("print");

    fireEvent.click(screen.getByRole("button", { name: /download complete card/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/cards/dr-ananya-rao/pdf?side=complete&format=print&download=1",
        { method: "GET" },
      );
    });

    fireEvent.click(screen.getByRole("tab", { name: /3d acrobat \(beta\)/i }));
    await screen.findByTestId("pdf-3d-preview-stage");
    expect(screen.getByText(/best viewed in adobe acrobat reader desktop/i)).toBeTruthy();

    cleanup();

    // Sparse card without phone/whatsapp/email/website/address hides missing actions cleanly
    const sparseCard: CardPublicView = {
      ...SAMPLE_PUBLIC_CARD,
      contact: {},
      socials: [],
    };
    render(<PublicCardContactActions card={sparseCard} />);
    expect(screen.queryByRole("link", { name: /whatsapp/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^call$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^email$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^website$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^directions$/i })).toBeNull();
    expect(screen.getAllByRole("button", { name: /save contact/i }).length).toBeGreaterThanOrEqual(1);
  });

  it("renders front initials fallback & back contact details cleanly across all 16 templates", () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(16);
    for (const tpl of TEMPLATE_REGISTRY) {
      const { container, unmount } = render(
        <PhysicalBusinessCard3D
          card={{ ...SAMPLE_PUBLIC_CARD, templateId: tpl.id }}
          template={tpl}
          interactive
        />,
      );
      expect(container.querySelector('[data-testid="physical-card-3d"]')).toBeTruthy();
      expect(screen.getByText("DA")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
      expect((container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement).dataset.side).toBe("back");
      unmount();
    }
  });
});
