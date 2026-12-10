import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

let mockReducedMotion = false;

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    useReducedMotion: () => mockReducedMotion,
  };
});

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"),
  },
}));

import { InteractiveCardShowcase } from "@/features/card-3d/interactive-card-showcase";
import { CardBuilderShowcase } from "@/features/marketing/card-builder-showcase";
import { HeroProductPreview } from "@/features/marketing/hero-product-preview";
import { NfcShowcase } from "@/features/marketing/nfc-showcase";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";

afterEach(() => {
  cleanup();
  mockReducedMotion = false;
  vi.clearAllMocks();
});

describe("Homepage Redesign Components", () => {
  it("renders HeroProductPreview 3D scene even with empty live sampleCards and switches to Real Estate preset", () => {
    render(<HeroProductPreview sampleCards={[]} templates={TEMPLATE_REGISTRY} />);

    expect(screen.getByTestId("floating-card-scene")).toBeTruthy();
    const realEstateBtn = screen.getByRole("button", { name: /Real Estate/i });
    fireEvent.click(realEstateBtn);

    expect(screen.getByText("Vikram Malhotra — Prime Estates")).toBeTruthy();

    // Flip button toggles hero physical 3D card side
    const heroCard = screen.getByTestId("hero-physical-card-3d");
    expect(heroCard.getAttribute("data-flipped")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Flip hero physical card" }));
    expect(heroCard.getAttribute("data-flipped")).toBe("true");
  });

  it("supports reduced-motion safely in HeroProductPreview", () => {
    mockReducedMotion = true;
    render(<HeroProductPreview sampleCards={[]} templates={TEMPLATE_REGISTRY} />);
    const card = screen.getByTestId("hero-physical-card-3d");
    expect(card).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Flip hero physical card" }));
    expect(card.getAttribute("data-flipped")).toBe("true");
  });

  it("renders all 16 distinct 3D templates inside InteractiveCardShowcase, updates active metadata panel, supports drag/flip/reset, and filters by tier", async () => {
    render(<InteractiveCardShowcase templates={TEMPLATE_REGISTRY} />);

    // All 16 templates exist in both the stacked 3D deck and the selector grid
    for (const tpl of TEMPLATE_REGISTRY) {
      expect(screen.getByTestId(`stacked-3d-card-${tpl.id}`)).toBeTruthy();
      expect(screen.getByTestId(`showcase-template-${tpl.id}`)).toBeTruthy();
    }

    const deck = screen.getByTestId("template-3d-deck");
    const auroraCard = screen.getByTestId("stacked-3d-card-aurora");
    const lastTemplateCard = screen.getByTestId(
      `stacked-3d-card-${TEMPLATE_REGISTRY[TEMPLATE_REGISTRY.length - 1].id}`,
    );
    expect(deck.getAttribute("data-active-index")).toBe("0");
    expect(deck.getAttribute("data-flipped")).toBe("false");
    expect(auroraCard.getAttribute("data-slot")).toBe("0");
    expect(lastTemplateCard.getAttribute("data-slot")).toBe("15");
    expect(screen.getByText("01 / 16")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Use This Template/i }).getAttribute("href")).toContain(
      "template=aurora",
    );

    // Direct Left -> Right swipe on front card sends Aurora behind the last card & advances Noir Luxe to front
    fireEvent.pointerDown(auroraCard, { pointerId: 1, clientX: 120, clientY: 140, pointerType: "mouse" });
    fireEvent.pointerMove(auroraCard, { pointerId: 1, clientX: 195, clientY: 136, pointerType: "mouse" });
    fireEvent.pointerUp(auroraCard, { pointerId: 1, clientX: 195, clientY: 136, pointerType: "mouse" });
    expect(deck.getAttribute("data-active-index")).toBe("1");
    expect(deck.getAttribute("data-recycling-id")).toBe("aurora");
    expect(auroraCard.getAttribute("data-slot")).toBe("15");
    const noirCard = screen.getByTestId("stacked-3d-card-noir-luxe");
    expect(noirCard.getAttribute("data-slot")).toBe("0");
    expect(screen.getByText("02 / 16")).toBeTruthy();

    // Direct upward swipe on Noir Luxe sends Noir Luxe behind Aurora (last slot) & brings Meridian to front
    fireEvent.pointerDown(noirCard, { pointerId: 2, clientX: 140, clientY: 160, pointerType: "mouse" });
    fireEvent.pointerMove(noirCard, { pointerId: 2, clientX: 142, clientY: 95, pointerType: "mouse" });
    fireEvent.pointerUp(noirCard, { pointerId: 2, clientX: 142, clientY: 95, pointerType: "mouse" });
    expect(deck.getAttribute("data-active-index")).toBe("2");
    expect(deck.getAttribute("data-recycling-id")).toBe("noir-luxe");
    expect(noirCard.getAttribute("data-slot")).toBe("15");
    expect(screen.getByTestId("stacked-3d-card-meridian").getAttribute("data-slot")).toBe("0");

    // Step back twice via Previous template button back to Aurora (01 / 16)
    fireEvent.click(screen.getByRole("button", { name: "Previous template" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous template" }));
    expect(deck.getAttribute("data-active-index")).toBe("0");
    expect(auroraCard.getAttribute("data-slot")).toBe("0");
    expect(screen.getByText("01 / 16")).toBeTruthy();

    // Wheel event directly on the 3D card zone cycles templates; outside on section does NOT hijack
    const sectionWrapper = screen.getByTestId("template-showcase-section");
    fireEvent.wheel(sectionWrapper, { deltaY: 120 });
    expect(deck.getAttribute("data-active-index")).toBe("0");

    const cardsZone = screen.getByTestId("template-3d-cards-zone");
    // Left -> Right trackpad scroll (deltaX < 0) advances 0 -> 1
    fireEvent.wheel(cardsZone, { deltaX: -120 });
    expect(deck.getAttribute("data-active-index")).toBe("1");

    // Wait cooldown then vertical Scroll Up (deltaY > 0) advances 1 -> 2
    await new Promise((resolve) => setTimeout(resolve, 290));
    fireEvent.wheel(cardsZone, { deltaY: 120 });
    expect(deck.getAttribute("data-active-index")).toBe("2");

    // Jump back to Noir Luxe (index 1) for drag/reset test
    fireEvent.click(screen.getByRole("button", { name: "Previous template" }));
    expect(deck.getAttribute("data-active-index")).toBe("1");

    // Pointer hover + gentle tilt without swipe threshold keeps active card in front & Reset restores
    const frontCard = screen.getByTestId("stacked-3d-card-noir-luxe");
    fireEvent.pointerMove(frontCard, { clientX: 160, clientY: 80, pointerType: "mouse" });
    fireEvent.pointerLeave(frontCard);

    fireEvent.pointerDown(frontCard, { pointerId: 3, clientX: 120, clientY: 90, pointerType: "mouse" });
    fireEvent.pointerMove(frontCard, { pointerId: 3, clientX: 138, clientY: 86, pointerType: "mouse" });
    fireEvent.pointerUp(frontCard, { pointerId: 3, clientX: 138, clientY: 86, pointerType: "mouse" });
    expect(deck.getAttribute("data-active-index")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Reset active 3D card" }));

    // Flip active foreground card front <-> back
    fireEvent.click(screen.getByRole("button", { name: "Flip active 3D card" }));
    expect(deck.getAttribute("data-flipped")).toBe("true");

    // Luxury ivory architectural background & white marble pedestal render cleanly
    expect(screen.getByTestId("template-collection-background")).toBeTruthy();
    expect(screen.getByTestId("marble-display-platform")).toBeTruthy();

    // Keyboard ArrowRight cycles next card from stack region
    fireEvent.keyDown(deck, { key: "ArrowRight" });
    expect(deck.getAttribute("data-active-index")).toBe("2");

    // Clicking another template in the jump index brings it to foreground & resets flip
    const terminalChip = screen.getByTestId("showcase-template-terminal");
    fireEvent.click(terminalChip);
    expect(terminalChip.getAttribute("data-active")).toBe("true");
    expect(deck.getAttribute("data-flipped")).toBe("false");
    expect(screen.getByRole("link", { name: /Use This Template/i }).getAttribute("href")).toContain(
      "template=terminal",
    );

    // Tier filters preserve exact counts
    fireEvent.click(screen.getByRole("button", { name: "Free" }));
    const freeCount = TEMPLATE_REGISTRY.filter((t) => t.tier === "free").length;
    expect(screen.getAllByTestId(/showcase-template-/).length).toBe(freeCount);

    fireEvent.click(screen.getByRole("button", { name: "Premium" }));
    const premiumCount = TEMPLATE_REGISTRY.filter((t) => t.tier === "premium").length;
    expect(screen.getAllByTestId(/showcase-template-/).length).toBe(premiumCount);
  });

  it("provides simple non-runway accessible navigation when reduced-motion is enabled", () => {
    mockReducedMotion = true;
    render(<InteractiveCardShowcase templates={TEMPLATE_REGISTRY} />);
    const deck = screen.getByTestId("template-3d-deck");
    expect(deck.getAttribute("data-reduced-motion")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Next template" }));
    expect(deck.getAttribute("data-active-index")).toBe("1");
  });

  it("updates CardBuilderShowcase live 3D studio preview when switching tabs, templates, and finishes", () => {
    render(<CardBuilderShowcase templates={TEMPLATE_REGISTRY} />);

    fireEvent.click(screen.getByRole("button", { name: "Aurora" }));
    expect(screen.getByText(/Aurora · 24K Gold Foil Finish/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Matte" }));
    expect(screen.getByText(/Aurora · Matte Finish/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Typography" }));
    fireEvent.click(screen.getByRole("button", { name: /Manrope Geometric/i }));

    expect(screen.getByRole("link", { name: /Try the Card Editor/i }).getAttribute("href")).toContain(
      "template=aurora",
    );
  });

  it("renders NfcShowcase with local studio photography and interactive finish switcher", () => {
    render(<NfcShowcase />);

    const img = screen.getByAltText(/matte black and gold NFC Business Smart Card/i) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/images/nfc-hand-tap.png");

    fireEvent.click(screen.getByRole("button", { name: /Midnight Navy Alloy/i }));
    expect(screen.getAllByText(/Midnight Navy Alloy/).length).toBeGreaterThanOrEqual(2);
  });
});
