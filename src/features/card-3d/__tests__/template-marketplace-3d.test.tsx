import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { TEMPLATE_3D_PROFILES } from "@/features/card-3d/materials";
import { MARKETPLACE_SAMPLE_CARDS } from "@/features/card-3d/sample-preview-data";
import { TEMPLATE_CATEGORIES } from "@/config/template-categories";
import { TemplateMarketplace } from "@/features/templates/components/template-marketplace";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { CardPublicView } from "@/types";

const CUSTOM_EDITOR_DRAFT: CardPublicView = {
  id: "draft-card-01",
  slug: "priya-sen-studio",
  name: "Priya Sen Studio",
  templateId: "aurora",
  templateVersion: "1.0.0",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Priya Sen",
    designation: "Principal Architect",
    bio: "Sustainable urban architecture.",
  },
  business: {
    companyName: "Sen Spatial Co.",
    category: "agency",
    tagline: "Zero-carbon commercial architecture",
  },
  contact: {
    phone: "+91 98112 44001",
    email: "priya@senspatial.in",
    website: "https://senspatial.in",
    address: "Indiranagar, Bengaluru",
  },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/priyasen" }],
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
  mockReducedMotion = false;
  vi.clearAllMocks();
});

describe("Interactive3DTemplatePreview — 16 templates & physical interactions", () => {
  it("renders a unique 3D variant, sample identity, and finish for every one of the 16 templates", () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(16);
    const seenVariants = new Set<string>();
    const seenSampleNames = new Set<string>();

    for (const tpl of TEMPLATE_REGISTRY) {
      const { container, unmount } = render(<Interactive3DTemplatePreview template={tpl} />);
      const stage = screen.getByTestId(`template-3d-preview-${tpl.id}`);
      const frontFace = container.querySelector("[data-layout-variant]");
      expect(stage).toBeTruthy();
      expect(frontFace).not.toBeNull();

      const variant = frontFace?.getAttribute("data-layout-variant") ?? "";
      const finish = frontFace?.getAttribute("data-finish") ?? "";
      expect(variant).toBe(TEMPLATE_3D_PROFILES[tpl.id].layoutVariant);
      expect(finish).toBe(TEMPLATE_3D_PROFILES[tpl.id].finish);

      seenVariants.add(variant);
      const sample = MARKETPLACE_SAMPLE_CARDS[tpl.id];
      expect(sample).toBeDefined();
      seenSampleNames.add(sample.profile.fullName);
      expect(stage.textContent).toContain(sample.profile.fullName);
      expect(stage.textContent).toContain(TEMPLATE_3D_PROFILES[tpl.id].finishLabel);

      unmount();
    }

    expect(seenVariants.size).toBe(16);
    expect(seenSampleNames.size).toBe(16);
  });

  it("supports desktop hover tilt, drag rotation, reset, and click-to-flip", async () => {
    const noir = TEMPLATE_REGISTRY.find((t) => t.id === "noir-luxe")!;
    render(<Interactive3DTemplatePreview template={noir} />);
    const stage = screen.getByTestId("template-3d-preview-noir-luxe");

    expect(stage.getAttribute("data-flipped")).toBe("false");

    // Hover pointer move + pointer leave should preserve non-flipped state
    fireEvent.pointerMove(stage, { clientX: 120, clientY: 60, pointerType: "mouse" });
    fireEvent.pointerLeave(stage);
    expect(stage.getAttribute("data-flipped")).toBe("false");

    // Drag gesture (>6px) should rotate smoothly and reveal Reset button without toggling flip
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 50, clientY: 80, pointerType: "mouse" });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 95, clientY: 65, pointerType: "mouse" });
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 95, clientY: 65, pointerType: "mouse" });
    expect(stage.getAttribute("data-flipped")).toBe("false");

    const resetBtn = await screen.findByLabelText("Reset Noir Luxe preview angle");
    fireEvent.click(resetBtn);

    // Click/tap (<6px movement) flips to back & lazy-generates QR code
    fireEvent.pointerDown(stage, { pointerId: 2, clientX: 60, clientY: 60, pointerType: "mouse" });
    fireEvent.pointerUp(stage, { pointerId: 2, clientX: 61, clientY: 60, pointerType: "mouse" });
    expect(stage.getAttribute("data-flipped")).toBe("true");

    await waitFor(() => {
      expect(screen.getByAltText(/Scan QR code for Devika Oberoi/i)).toBeTruthy();
    });

    // Dedicated Flip button flips back to front
    const flipBtn = screen.getByLabelText("Flip Noir Luxe card preview");
    fireEvent.click(flipBtn);
    expect(stage.getAttribute("data-flipped")).toBe("false");
  });

  it("supports mobile touch rotation without blocking vertical scroll and tap-to-flip", () => {
    const aurora = TEMPLATE_REGISTRY.find((t) => t.id === "aurora")!;
    render(<Interactive3DTemplatePreview template={aurora} />);
    const stage = screen.getByTestId("template-3d-preview-aurora");

    // Vital for mobile: pan-y keeps vertical page scroll responsive
    expect(stage.style.touchAction).toBe("pan-y");

    // Touch tap toggles front <-> back
    fireEvent.pointerDown(stage, { pointerId: 7, clientX: 100, clientY: 100, pointerType: "touch" });
    fireEvent.pointerUp(stage, { pointerId: 7, clientX: 101, clientY: 100, pointerType: "touch" });
    expect(stage.getAttribute("data-flipped")).toBe("true");

    // Keyboard Enter accessibility flips back
    fireEvent.keyDown(stage, { key: "Enter" });
    expect(stage.getAttribute("data-flipped")).toBe("false");
  });

  it("respects reduced-motion preference with static non-tilting fallback", () => {
    mockReducedMotion = true;
    const ledger = TEMPLATE_REGISTRY.find((t) => t.id === "ledger")!;
    render(<Interactive3DTemplatePreview template={ledger} />);
    const stage = screen.getByTestId("template-3d-preview-ledger");
    expect(stage.getAttribute("data-reduced-motion")).toBe("true");

    // Flip control still switches faces cleanly without motion sickness triggers
    fireEvent.click(screen.getByLabelText("Flip Ledger card preview"));
    expect(stage.getAttribute("data-flipped")).toBe("true");
  });

  it("uses actual editor draft data when provided via card prop", () => {
    const aurora = TEMPLATE_REGISTRY.find((t) => t.id === "aurora")!;
    render(<Interactive3DTemplatePreview template={aurora} card={CUSTOM_EDITOR_DRAFT} />);
    const stage = screen.getByTestId("template-3d-preview-aurora");
    expect(stage.textContent).toContain("Priya Sen");
    expect(stage.textContent).toContain("Sen Spatial Co.");
    expect(stage.textContent).not.toContain("Aarav Mehta");

    const volume = stage.querySelector('[data-preserve-3d-volume="true"]') as HTMLElement | null;
    expect(volume).not.toBeNull();
    expect(volume?.style.transformStyle).toBe("preserve-3d");
    expect(volume?.style.filter).toBe("");
  });
});

describe("TemplateMarketplace — 3D gallery, filters & Full-Screen Preview modal", () => {
  it("renders all 16 3D template previews, preserves search/tier filtering, and opens the full-screen 3D modal even with empty initialSampleCards", async () => {
    render(
      <TemplateMarketplace
        context="public"
        initialTemplates={TEMPLATE_REGISTRY}
        initialCategories={TEMPLATE_CATEGORIES}
        initialSampleCards={[]}
      />,
    );

    // All 16 interactive 3D previews render
    for (const tpl of TEMPLATE_REGISTRY) {
      expect(screen.getByTestId(`template-3d-preview-${tpl.id}`)).toBeTruthy();
    }

    // Search filter narrows grid cleanly
    const searchInput = screen.getByPlaceholderText(/Search templates/i);
    fireEvent.change(searchInput, { target: { value: "Terminal" } });
    expect(screen.getByTestId("template-3d-preview-terminal")).toBeTruthy();
    expect(screen.queryByTestId("template-3d-preview-noir-luxe")).toBeNull();

    // Open full-screen Preview Modal (works even when initialSampleCards is empty)
    fireEvent.click(screen.getByRole("button", { name: /^Preview$/i }));

    await waitFor(() => {
      expect(screen.getByText("Drag to rotate • Click to flip")).toBeTruthy();
      expect(screen.getByRole("button", { name: /3D Card/i })).toBeTruthy();
      expect(screen.getByRole("button", { name: /Mobile/i })).toBeTruthy();
      expect(screen.getByRole("button", { name: /Desktop/i })).toBeTruthy();
      expect(screen.getByRole("link", { name: /Use This Template/i }).getAttribute("href")).toContain(
        "template=terminal",
      );
    });
  });
});
