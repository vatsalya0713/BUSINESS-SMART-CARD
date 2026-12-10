import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";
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

import {
  WizardCardPreviewStage,
  type PreviewDeviceMode,
} from "@/features/cards/wizard-card-preview-stage";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { BusinessCard } from "@/types";

const DRAFT_CARD: BusinessCard = {
  id: "draft-preview-01",
  ownerId: "user-01",
  slug: "aditi-sharma-consulting",
  name: "Aditi Sharma — Consulting",
  templateId: "slate-pro",
  templateVersion: "1.0.0",
  status: "draft",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Aditi Sharma",
    designation: "Growth Strategy Consultant",
    bio: "Helping ambitious startups design repeatable revenue growth.",
  },
  business: {
    companyName: "Northstar Growth Partners",
    category: "consultant",
    tagline: "Clarity for ambitious founders.",
    description: "",
  },
  contact: {
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    email: "aditi@northstargrowth.in",
    website: "https://northstargrowth.in",
    address: "Bengaluru, India",
  },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/aditisharma" }],
  sections: [
    { id: "sec-about", type: "about", visible: true },
    { id: "sec-contact", type: "contact", visible: true },
  ],
  services: [],
  products: [],
  gallery: [],
  portfolio: [],
  testimonials: [],
  hours: [],
  theme: {},
  stats: { views: 0, scans: 0, leads: 0, saves: 0 },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function Harness({ initialMode = "mobile" }: { initialMode?: PreviewDeviceMode }) {
  const [device, setDevice] = useState<PreviewDeviceMode>(initialMode);
  const slate = TEMPLATE_REGISTRY.find((t) => t.id === "slate-pro")!;
  return (
    <WizardCardPreviewStage
      card={DRAFT_CARD}
      template={slate}
      device={device}
      onDeviceChange={setDevice}
    />
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("WizardCardPreviewStage — Step 9 Luxury Hardware Previews", () => {
  it("renders Mobile Titanium frame with 3D physical card + digital profile and switches cleanly to Desktop and 3D Card modes", () => {
    render(<Harness />);

    expect(screen.getByRole("heading", { name: "9. Preview your card" })).toBeTruthy();
    const mobileStage = screen.getByTestId("wizard-preview-mobile");
    expect(mobileStage.textContent).toContain("Aditi Sharma");
    expect(mobileStage.textContent).toContain("businesssmartcard.in/v/aditi-sharma-consulting");

    // Ensure embedded 3D card volume keeps preserve-3d without flattening filter
    const volume = mobileStage.querySelector('[data-preserve-3d-volume="true"]') as HTMLElement | null;
    expect(volume).not.toBeNull();
    expect(volume?.style.transformStyle).toBe("preserve-3d");
    expect(volume?.style.filter).toBe("");

    // Switch to Desktop Browser studio mode
    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
    const desktopStage = screen.getByTestId("wizard-preview-desktop");
    expect(desktopStage.textContent).toContain("https://businesssmartcard.in/v/aditi-sharma-consulting");
    expect(desktopStage.textContent).toContain("Physical Identity");
    expect(desktopStage.querySelector('[data-testid="physical-card-3d"]')).toBeTruthy();

    // Switch to 3D Card inspection mode
    fireEvent.click(screen.getByRole("button", { name: "3D Card" }));
    const card3dStage = screen.getByTestId("wizard-preview-3d");
    expect(card3dStage.querySelector('[data-testid="physical-card-3d"]')).toBeTruthy();
  });
});
