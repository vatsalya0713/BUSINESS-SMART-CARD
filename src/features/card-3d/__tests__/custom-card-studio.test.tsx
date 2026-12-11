import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/font/google", () => {
  const mk = () => ({ className: "font-mock", variable: "--font-mock", style: { fontFamily: "sans-serif" } });
  return {
    Geist: mk,
    Geist_Mono: mk,
    Inter: mk,
    Manrope: mk,
    DM_Sans: mk,
    Space_Grotesk: mk,
    Playfair_Display: mk,
    Cormorant_Garamond: mk,
    Fraunces: mk,
  };
});

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"),
  },
}));

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    useReducedMotion: () => true,
  };
});

import { CustomDesignFaceRenderer } from "@/features/custom-studio/custom-design-face-renderer";
import { VisualStudioEditor } from "@/features/custom-studio/visual-studio-editor";
import {
  createBlankDesignDocument,
  designDocumentToThemeOverrides,
  sanitizeDesignForReusableTemplate,
} from "@/lib/custom-studio/defaults";
import {
  cardDesignDocumentSchema,
  isSafeCustomHref,
  isSafeStudioAssetUrl,
} from "@/lib/validations/custom-studio.schema";
import type { CardDesignAIProvider } from "@/services/ai/card-design-ai-provider";
import {
  CardDesignGenerationService,
  CardDesignVariationService,
} from "@/services/ai/card-design-generation-service";
import { resetAiQuotaForTests } from "@/services/ai/card-design-rate-limit";
import { mockCardService } from "@/services/mock/card.mock";
import { mockCustomStudioService } from "@/services/mock/custom-studio.mock";
import type { BusinessCard, CardDesignDocument } from "@/types";

function makeValidAIDesignJson(overrides: Partial<Record<string, unknown>> = {}): string {
  const base = createBlankDesignDocument({
    designName: "Obsidian Executive Gold",
    category: "luxury",
    surfaceMode: "obsidian",
  });
  return JSON.stringify({
    ...base,
    ...overrides,
  });
}

function createFakeAIProvider(rawJsonText: string, configured = true): CardDesignAIProvider {
  return {
    providerId: "openai",
    modelName: "gpt-4o-mini-test",
    isConfigured: () => configured,
    generateStructuredDesign: vi.fn(async () => ({
      rawJsonText,
      provider: "openai",
      model: "gpt-4o-mini-test",
    })),
  };
}

describe("AI Custom Card Studio", () => {
  beforeEach(() => {
    resetAiQuotaForTests();
  });

  afterEach(() => {
    cleanup();
  });

  describe("Schema validation & security boundaries", () => {
    it("accepts a well-formed CardDesignDocument and blocks unsafe URLs/HTML injection", () => {
      const valid = createBlankDesignDocument({ designName: "Noir Bespoke", surfaceMode: "obsidian" });
      expect(cardDesignDocumentSchema.safeParse(valid).success).toBe(true);

      // HTML tag injection inside text label must be rejected
      const xssDoc = structuredClone(valid);
      xssDoc.front.elements[0] = {
        ...xssDoc.front.elements[0]!,
        label: "<script>alert(1)</script>",
      };
      expect(cardDesignDocumentSchema.safeParse(xssDoc).success).toBe(false);

      // Unsafe href protocols
      expect(isSafeCustomHref("https://businesssmartcard.in")).toBe(true);
      expect(isSafeCustomHref("mailto:care@studio.in")).toBe(true);
      expect(isSafeCustomHref("javascript:alert(1)")).toBe(false);
      expect(isSafeCustomHref("data:text/html,<script>1</script>")).toBe(false);

      // SSRF private IP / SVG data URI / SVG URL blocking
      expect(isSafeStudioAssetUrl("/images/logo.png")).toBe(true);
      expect(isSafeStudioAssetUrl("https://cdn.example.com/logo.png")).toBe(true);
      expect(isSafeStudioAssetUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
      expect(isSafeStudioAssetUrl("http://127.0.0.1:8080/secret.png")).toBe(false);
      expect(isSafeStudioAssetUrl("https://evil.test/vector.svg")).toBe(false);
      expect(isSafeStudioAssetUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    });

    it("rejects invalid hex colors, missing fields, and unsupported 3D materials", () => {
      const valid = createBlankDesignDocument();
      const badHex = structuredClone(valid);
      badHex.theme.primary = "red-gold";
      expect(cardDesignDocumentSchema.safeParse(badHex).success).toBe(false);

      const badMat = structuredClone(valid) as unknown as Record<string, unknown>;
      badMat.material = { surface: "unobtanium", finish: "hologram", edge: "laser" };
      expect(cardDesignDocumentSchema.safeParse(badMat).success).toBe(false);

      const missingFront = { ...valid, front: undefined };
      expect(cardDesignDocumentSchema.safeParse(missingFront).success).toBe(false);
    });
  });

  describe("Server-side AI Generation & Variation Services", () => {
    it("parses and validates a compliant structured JSON design from an AI provider", async () => {
      const svc = new CardDesignGenerationService({
        provider: createFakeAIProvider(makeValidAIDesignJson()),
      });

      const res = await svc.generateDesign({
        userId: "user-ai-1",
        prompt: "Create a black matte executive card with champagne gold foil borders.",
        preferences: {
          industry: "luxury",
          material: "matte-black",
          finish: "gold-foil",
        },
      });

      expect(res.ok).toBe(true);
      expect(res.data?.provider).toBe("openai");
      expect(res.data?.design.designName).toBe("Obsidian Executive Gold");
      expect(res.data?.design.material.surface).toBe("matte-black");
    });

    it("reports NOT_IMPLEMENTED honestly when AI provider keys are not configured", async () => {
      const svc = new CardDesignGenerationService({
        provider: createFakeAIProvider(makeValidAIDesignJson(), false),
      });

      const res = await svc.generateDesign({
        userId: "user-ai-unconfigured",
        prompt: "Minimal ivory consulting business card",
      });

      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe("NOT_IMPLEMENTED");
    });

    it("rejects invalid JSON or SVG/HTML injection returned by AI model", async () => {
      const badJsonSvc = new CardDesignGenerationService({
        provider: createFakeAIProvider("{ not valid json "),
      });
      const r1 = await badJsonSvc.generateDesign({
        userId: "user-ai-bad",
        prompt: "Corporate navy visiting card with clean serif header",
      });
      expect(r1.ok).toBe(false);
      expect(r1.errorCode).toBe("VALIDATION_ERROR");

      const svgPayload = createBlankDesignDocument();
      svgPayload.front.elements[0] = {
        ...svgPayload.front.elements[0]!,
        assetUrl: "https://cdn.example.com/payload.svg",
      };
      const badUrlSvc = new CardDesignGenerationService({
        provider: createFakeAIProvider(JSON.stringify(svgPayload)),
      });
      const r2 = await badUrlSvc.generateDesign({
        userId: "user-ai-svg",
        prompt: "Minimalist studio visiting card with geometric emblem",
      });
      expect(r2.ok).toBe(false);
    });

    it("enforces per-user sliding-window AI generation rate limits", async () => {
      const svc = new CardDesignGenerationService({
        provider: createFakeAIProvider(makeValidAIDesignJson()),
      });

      for (let i = 0; i < 12; i += 1) {
        const res = await svc.generateDesign({
          userId: "user-rate-limit",
          prompt: `Design variation prompt iteration ${i}`,
        });
        expect(res.ok).toBe(true);
      }

      const blocked = await svc.generateDesign({
        userId: "user-rate-limit",
        prompt: "13th request inside 10 minute window",
      });
      expect(blocked.ok).toBe(false);
      expect(blocked.errorCode).toBe("RATE_LIMITED");
    });

    it("generates an AI variation while preserving schema integrity", async () => {
      const base = createBlankDesignDocument({ designName: "Ivory Crest", surfaceMode: "ivory" });
      const varied = createBlankDesignDocument({
        designName: "Midnight Navy Crest",
        surfaceMode: "navy",
      });
      const varSvc = new CardDesignVariationService({
        provider: createFakeAIProvider(JSON.stringify(varied)),
      });

      const res = await varSvc.createVariation({
        userId: "user-var-1",
        baseDesign: base,
        instruction: "Switch to dark navy background with gold accents",
      });

      expect(res.ok).toBe(true);
      expect(res.data?.design.designName).toBe("Midnight Navy Crest");
    });
  });

  describe("Visual Studio Editor & Face Renderer", () => {
    it("supports adding elements, switching Front/Back independently, undo/redo, and deleting", async () => {
      const starter = createBlankDesignDocument({ designName: "Studio Canvas Test", surfaceMode: "ivory" });
      const onOpenSave = vi.fn();
      const saveBtn = () => screen.getByRole("button", { name: /Save as My Template/i });

      render(
        <VisualStudioEditor
          initialDesign={starter}
          onOpenSaveAsTemplate={onOpenSave}
        />,
      );

      // Front side is active initially
      expect(screen.getByRole("button", { name: /^Front$/i })).toBeInTheDocument();

      // Add a Divider element to Front side
      fireEvent.click(screen.getByRole("button", { name: /^Divider Line$/i }));
      fireEvent.click(saveBtn());
      const afterAddDoc = onOpenSave.mock.calls.at(-1)?.[0] as CardDesignDocument;
      expect(afterAddDoc.front.elements.length).toBe(starter.front.elements.length + 1);
      expect(afterAddDoc.back.elements.length).toBe(starter.back.elements.length);

      // Undo restores previous element count
      fireEvent.click(screen.getByRole("button", { name: /^Undo$/i }));
      fireEvent.click(saveBtn());
      const afterUndoDoc = onOpenSave.mock.calls.at(-1)?.[0] as CardDesignDocument;
      expect(afterUndoDoc.front.elements.length).toBe(starter.front.elements.length);

      // Redo brings element back
      fireEvent.click(screen.getByRole("button", { name: /^Redo$/i }));
      fireEvent.click(saveBtn());
      const afterRedoDoc = onOpenSave.mock.calls.at(-1)?.[0] as CardDesignDocument;
      expect(afterRedoDoc.front.elements.length).toBe(starter.front.elements.length + 1);

      // Switch to Back Side independently and delete selected back element
      fireEvent.click(screen.getByRole("button", { name: /^Back$/i }));
      expect(afterRedoDoc.back.elements.length).toBe(starter.back.elements.length);

      const deleteBtn = screen.getByRole("button", { name: /Delete selected element/i });
      fireEvent.click(deleteBtn);
      fireEvent.click(saveBtn());
      const afterDeleteDoc = onOpenSave.mock.calls.at(-1)?.[0] as CardDesignDocument;
      expect(afterDeleteDoc.back.elements.length).toBe(starter.back.elements.length - 1);
    });

    it("renders declarative front & back elements onto CustomDesignFaceRenderer with live card bindings", () => {
      const design = createBlankDesignDocument({ designName: "Noir Studio", surfaceMode: "obsidian" });
      const sampleCard: BusinessCard = {
        id: "card-custom-1",
        slug: "meera-kapoor",
        ownerId: "user-1",
        name: "Meera Kapoor",
        templateId: design.baseTemplateId,
        templateVersion: "1.0.0",
        status: "draft",
        visibility: "public",
        accountType: "individual",
        profile: {
          fullName: "Meera Kapoor",
          designation: "Principal Architect",
          bio: "Designing timeless spaces.",
        },
        business: {
          companyName: "Kapoor Atelier",
          category: "agency",
          tagline: "Bespoke Architecture",
        },
        contact: {
          phone: "+91 98200 44556",
          whatsapp: "+91 98200 44556",
          email: "meera@kapooratelier.in",
          website: "https://kapooratelier.in",
          address: "Worli, Mumbai",
        },
        socials: [{ platform: "linkedin", url: "https://linkedin.com" }],
        sections: [],
        services: [],
        products: [],
        gallery: [],
        portfolio: [],
        testimonials: [],
        hours: [],
        theme: designDocumentToThemeOverrides(design, "tpl-custom-1"),
        stats: { views: 0, scans: 0, leads: 0, saves: 0 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const { container } = render(
        <>
          <CustomDesignFaceRenderer design={design} side="front" card={sampleCard} />
          <CustomDesignFaceRenderer design={design} side="back" card={sampleCard} qrDataUrl="data:image/png;base64,iVBOR" />
        </>,
      );

      expect(container.textContent).toContain("Meera Kapoor");
      expect(container.textContent).toContain("Principal Architect");
      expect(container.textContent).toContain("meera@kapooratelier.in");
    });
  });

  describe("Reusable Template Lifecycle & Independent Card Application", () => {
    it("sanitizes personal details on save, supports org ownership, duplicate/rename/archive/delete, and applies independently", async () => {
      const design = createBlankDesignDocument({ designName: "Golden Heritage", surfaceMode: "obsidian" });
      // Inject explicit personal email/phone string that should be stripped on save unless opted in
      design.back.elements = design.back.elements.map((el) =>
        el.binding === "phone" ? { ...el, label: "+91 99999 00000" } : el,
      );

      const sanitized = sanitizeDesignForReusableTemplate(design, false);
      const phoneEl = sanitized.back.elements.find((el) => el.binding === "phone");
      expect(phoneEl?.label).toBe("Phone");

      const saveRes = await mockCustomStudioService.saveCustomTemplate({
        name: "Heritage Executive Blueprint",
        description: "Matte obsidian with antique gold edge",
        category: "luxury",
        ownerType: "individual",
        visibility: "private",
        includeSampleContent: false,
        designConfig: design,
      });
      expect(saveRes.ok).toBe(true);
      const tpl = saveRes.data!;
      expect(tpl.designConfig.back.elements.find((e) => e.binding === "phone")?.label).toBe("Phone");

      // Rename saved template
      const renameRes = await mockCustomStudioService.updateCustomTemplate(tpl.id, {
        name: "Heritage Executive v2",
      });
      expect(renameRes.ok).toBe(true);
      expect(renameRes.data?.name).toBe("Heritage Executive v2");

      // Apply saved template to create an independent business card
      const applyRes = await mockCustomStudioService.applyTemplateToNewCard({
        customTemplateId: tpl.id,
        cardName: "Rohan Mehta",
        slug: `rohan-mehta-${Date.now().toString(36)}`,
        fullName: "Rohan Mehta",
        designation: "Managing Partner",
        companyName: "Mehta Capital",
        phone: "+91 98111 77889",
        email: "rohan@mehtacapital.in",
      });
      expect(applyRes.ok).toBe(true);
      const createdCard = applyRes.data!;
      expect(createdCard.theme.customTemplateId).toBe(tpl.id);
      expect(createdCard.theme.customDesign?.theme.primary).toBe("#C6A15A");

      // Modifying the new card must NOT mutate the saved template
      const editedDesign = structuredClone(createdCard.theme.customDesign!);
      editedDesign.theme.primary = "#123456";
      await mockCardService.saveDraft(createdCard.id, {
        theme: designDocumentToThemeOverrides(editedDesign, tpl.id),
      });

      const reloadedTpl = await mockCustomStudioService.getCustomTemplate(tpl.id);
      expect(reloadedTpl?.designConfig.theme.primary).toBe("#C6A15A");

      // Duplicate, archive, and delete saved template
      const dupRes = await mockCustomStudioService.duplicateCustomTemplate(tpl.id);
      expect(dupRes.ok).toBe(true);
      expect(dupRes.data?.name).toContain("(Copy)");

      const archRes = await mockCustomStudioService.archiveCustomTemplate(tpl.id);
      expect(archRes.ok).toBe(true);
      expect(archRes.data?.status).toBe("archived");

      const delRes = await mockCustomStudioService.deleteCustomTemplate(dupRes.data!.id);
      expect(delRes.ok).toBe(true);
      const afterDel = await mockCustomStudioService.getCustomTemplate(dupRes.data!.id);
      expect(afterDel).toBeNull();
    });
  });
});
