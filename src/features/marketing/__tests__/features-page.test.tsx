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

import { FeatureGrid, FeaturesHero } from "@/features/marketing/features-showcase";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { MARKETING_FEATURES } from "@/mocks/marketing";

afterEach(() => {
  cleanup();
  mockReducedMotion = false;
  vi.clearAllMocks();
});

describe("Features Page Redesign", () => {
  it("renders FeaturesHero with 3D physical card + smartphone composition and keeps preserve-3d free of filter", () => {
    render(<FeaturesHero templates={TEMPLATE_REGISTRY} sampleCards={[]} />);

    expect(
      screen.getByRole("heading", { name: /Built for every step of modern networking/i }),
    ).toBeTruthy();
    expect(screen.getByTestId("features-product-showcase-3d")).toBeTruthy();
    expect(screen.getByTestId("titanium-smartphone-preview")).toBeTruthy();

    const heroCard = screen.getByTestId("features-hero-card-3d");
    const volume = heroCard.querySelector('[data-preserve-3d-volume="true"]') as HTMLElement | null;
    expect(volume).not.toBeNull();
    expect(volume?.style.transformStyle).toBe("preserve-3d");
    expect(volume?.style.filter).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Flip features hero physical card" }));
    expect(heroCard.getAttribute("data-flipped")).toBe("true");
  });

  it("preserves all 10 feature groups, descriptions, highlights, and Coming Soon status", () => {
    render(
      <FeatureGrid features={MARKETING_FEATURES} templates={TEMPLATE_REGISTRY} sampleCards={[]} />,
    );

    expect(MARKETING_FEATURES).toHaveLength(10);
    for (const f of MARKETING_FEATURES) {
      const card = screen.getByTestId(`feature-card-${f.id}`);
      expect(card.getAttribute("id")).toBe(f.id);
      expect(card.textContent).toContain(f.title);
      expect(card.textContent).toContain(f.description);
      for (const h of f.highlights) {
        expect(card.textContent).toContain(h);
      }
    }
    expect(screen.getByText("Coming Soon")).toBeTruthy();
    expect(screen.getByText("Demo Data")).toBeTruthy();
  });

  it("supports interactive demos across QR presets, Contact Sharing, Lead pipeline, NFC materials, and AI languages", () => {
    render(
      <FeatureGrid features={MARKETING_FEATURES} templates={TEMPLATE_REGISTRY} sampleCards={[]} />,
    );

    // Template stack demo selection
    fireEvent.click(screen.getByRole("button", { name: "Select Estate Prime template preview" }));
    expect(screen.getByTestId("demo-template-marketplace").textContent).toContain("Bronze");

    // Smart QR style toggle
    fireEvent.click(screen.getByRole("button", { name: /Forest Emerald/i }));
    expect(screen.getByTestId("demo-smart-qr").textContent).toContain("/v/your-name");

    // Lead pipeline advance
    const leadBox = screen.getByTestId("demo-lead-inbox");
    expect(leadBox.textContent).toContain("Siddharth Rao");
    fireEvent.click(screen.getByRole("button", { name: "Advance stage for Siddharth Rao" }));
    expect(leadBox.textContent).toContain("Qualified");

    // NFC material selection
    fireEvent.click(screen.getByRole("button", { name: "Bamboo" }));
    expect(screen.getByTestId("demo-nfc-tap").textContent).toContain("Engraved Bamboo");

    // AI language selection
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(screen.getByTestId("demo-ai-assistant").textContent).toContain("स्मार्ट बिजनेस कार्ड");
  });

  it("renders cleanly with prefers-reduced-motion enabled", () => {
    mockReducedMotion = true;
    render(
      <>
        <FeaturesHero templates={TEMPLATE_REGISTRY} sampleCards={[]} />
        <FeatureGrid features={MARKETING_FEATURES} templates={TEMPLATE_REGISTRY} sampleCards={[]} />
      </>,
    );
    expect(screen.getByTestId("features-hero-card-3d")).toBeTruthy();
    expect(screen.getByTestId("demo-smart-qr")).toBeTruthy();
    expect(screen.getByTestId("demo-nfc-tap")).toBeTruthy();
  });
});
