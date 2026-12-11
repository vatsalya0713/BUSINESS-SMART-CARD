import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { PublicCard3DShowcase } from "@/features/card-3d/public-card-3d-showcase";
import {
  PHYSICAL_FINISH_OPTIONS,
  PHYSICAL_MATERIAL_OPTIONS,
  TEMPLATE_MATERIAL_CONFIGS,
} from "@/features/card-3d/materials";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { CardPublicView } from "@/types";

const SAMPLE_CARD: CardPublicView = {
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
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    email: "care@raoheart.in",
    website: "https://raoheart.in",
    address: "Indiranagar, Bengaluru",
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

describe("Realistic 3D Physical Digital Business Card", () => {
  afterEach(() => {
    cleanup();
    mockReducedMotion = false;
    vi.restoreAllMocks();
  });

  it("renders front and back sides with dynamic card data, generated QR code, safe links, and Save vCard control", async () => {
    const { container } = render(
      <PhysicalBusinessCard3D card={SAMPLE_CARD} template={TEMPLATE_REGISTRY[1]} interactive />,
    );

    const cardRoot = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(cardRoot).toBeTruthy();
    expect(cardRoot.dataset.side).toBe("front");
    expect(cardRoot.dataset.finish).toBe("gold-foil");
    expect(cardRoot.dataset.material).toBe("matte-black");

    // Front content (uses <p> rather than heading so public page H1 remains unique)
    expect(screen.getByText("Dr. Ananya Rao")).toBeTruthy();
    expect(screen.getByText("Consultant Cardiologist")).toBeTruthy();
    expect(screen.getAllByText("Rao Heart Care").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Precision heart care for every generation")).toBeTruthy();

    // Back content + generated QR image + safe social link filtering
    await waitFor(() => {
      const qrImg = screen.getByAltText("Scan QR code for Dr. Ananya Rao") as HTMLImageElement;
      expect(qrImg.src).toContain("data:image/png;base64");
    });
    expect(screen.getByText("+91 98765 43210")).toBeTruthy();
    expect(screen.getByText("care@raoheart.in")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download vCard contact" })).toBeTruthy();

    // Safe URL filtering keeps LinkedIn and drops javascript: Instagram URL
    expect(screen.getByRole("link", { name: "Open linkedin" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Open instagram" })).toBeNull();
  });

  it("supports 360-degree rotation via controls, mouse drag, touch drag, tap-to-flip, and reset view", () => {
    const { container } = render(<PhysicalBusinessCard3D card={SAMPLE_CARD} interactive />);
    const root = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    const region = screen.getByRole("region", { name: /Interactive 3D business card/i });

    // Initial front state
    expect(root.dataset.side).toBe("front");
    const initialY = Number(root.dataset.rotateY);

    // Full 360-degree rotation via 8 x 45° Rotate Right steps
    const rotateRightBtn = screen.getByRole("button", { name: "Rotate right" });
    for (let i = 0; i < 8; i++) {
      fireEvent.click(rotateRightBtn);
    }
    expect(Number(root.dataset.rotateY)).toBe(initialY + 360);

    // Flip card button flips to back and back to front
    const flipBtn = screen.getByRole("button", { name: /Flip card/i });
    fireEvent.click(flipBtn);
    expect(root.dataset.side).toBe("back");

    // Reset returns to front
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(root.dataset.side).toBe("front");

    // Mouse drag rotates horizontally & vertically
    fireEvent.pointerDown(region, { pointerId: 1, pointerType: "mouse", button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(region, { pointerId: 1, pointerType: "mouse", clientX: 280, clientY: 60 });
    fireEvent.pointerUp(region, { pointerId: 1, pointerType: "mouse", clientX: 280, clientY: 60 });
    expect(Number(root.dataset.rotateY)).not.toBe(initialY);

    // Mobile touch tap (<6px movement) flips card
    const sideBeforeTap = root.dataset.side;
    fireEvent.pointerDown(region, { pointerId: 2, pointerType: "touch", clientX: 150, clientY: 150 });
    fireEvent.pointerUp(region, { pointerId: 2, pointerType: "touch", clientX: 152, clientY: 151 });
    expect(root.dataset.side).not.toBe(sideBeforeTap);
  });

  it("updates 3D card face content and physical finishes dynamically when draft/card props change", () => {
    const { container, rerender } = render(
      <PhysicalBusinessCard3D card={SAMPLE_CARD} interactive={false} />,
    );
    expect(screen.getByText("Dr. Ananya Rao")).toBeTruthy();

    const updated: CardPublicView = {
      ...SAMPLE_CARD,
      profile: { ...SAMPLE_CARD.profile, fullName: "Dr. Ananya Updated" },
      theme: { cardFinish: "brushed-metal", cardMaterialPreset: "silver" },
    };
    rerender(<PhysicalBusinessCard3D card={updated} interactive={false} />);

    const root = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(screen.getByText("Dr. Ananya Updated")).toBeTruthy();
    expect(root.dataset.finish).toBe("brushed-metal");
    expect(root.dataset.material).toBe("silver");
  });

  it("renders every registered template (all 16) and all finishes/materials cleanly", () => {
    expect(TEMPLATE_REGISTRY.length).toBeGreaterThanOrEqual(16);
    for (const tpl of TEMPLATE_REGISTRY) {
      const { container, unmount } = render(
        <PhysicalBusinessCard3D
          card={{ ...SAMPLE_CARD, templateId: tpl.id }}
          template={tpl}
          interactive={false}
          showControls={false}
        />,
      );
      expect(container.querySelector('[data-testid="physical-card-3d"]')).toBeTruthy();
      expect(container.textContent).toContain("Dr. Ananya Rao");
      unmount();
    }

    for (const f of PHYSICAL_FINISH_OPTIONS) {
      for (const m of PHYSICAL_MATERIAL_OPTIONS) {
        const { container, unmount } = render(
          <PhysicalBusinessCard3D
            card={{ ...SAMPLE_CARD, theme: { cardFinish: f.id, cardMaterialPreset: m.id } }}
            interactive={false}
            showControls={false}
          />,
        );
        const root = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
        expect(root.dataset.finish).toBe(f.id);
        expect(root.dataset.material).toBe(m.id);
        unmount();
      }
    }
  });

  it("honors prefers-reduced-motion fallback cleanly and supports PublicCard3DShowcase CTA", async () => {
    mockReducedMotion = true;
    const { container, unmount } = render(<PhysicalBusinessCard3D card={SAMPLE_CARD} />);
    const root = container.querySelector('[data-testid="physical-card-3d"]') as HTMLElement;
    expect(root.dataset.reducedMotion).toBe("true");
    // Auto-rotate toggle hidden in reduced-motion mode, Flip still works
    expect(screen.queryByRole("button", { name: /Auto-Rotate/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Flip card/i }));
    expect(root.dataset.side).toBe("back");
    unmount();

    mockReducedMotion = false;
    await act(async () => {
      render(<PublicCard3DShowcase card={SAMPLE_CARD} template={TEMPLATE_REGISTRY[0]} />);
    });
    expect(screen.getByText(/Drag to (explore your card|rotate)/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Open Live Digital Card/i })).toBeTruthy();
  });

  it("defines distinct TemplateMaterialConfig entries for all 16 templates with edge layers", () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(16);
    const seenTypes = new Set<string>();
    for (const tpl of TEMPLATE_REGISTRY) {
      const cfg = TEMPLATE_MATERIAL_CONFIGS[tpl.id];
      expect(cfg).toBeDefined();
      expect(cfg.edgeLayerColors).toHaveLength(3);
      expect(cfg.roughness).toBeGreaterThan(0);
      expect(cfg.roughness).toBeLessThanOrEqual(1);
      seenTypes.add(cfg.materialType);
    }
    expect(seenTypes.size).toBeGreaterThanOrEqual(6);
  });
});
