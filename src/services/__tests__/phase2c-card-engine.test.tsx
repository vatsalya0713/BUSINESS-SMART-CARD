import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const fakeFont = () => () => ({ variable: "--font-mock", className: "font-mock", style: { fontFamily: "sans-serif" } });
vi.mock("next/font/google", () => ({
  Cormorant_Garamond: fakeFont(),
  DM_Sans: fakeFont(),
  Fraunces: fakeFont(),
  Geist: fakeFont(),
  Geist_Mono: fakeFont(),
  Inter: fakeFont(),
  Manrope: fakeFont(),
  Playfair_Display: fakeFont(),
  Space_Grotesk: fakeFont(),
}));

// Mock Next navigation + server actions used inside client components
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));

let mockSessionUser: { id: string; name: string; email: string } | null = null;
let mockSessionOrgs: { id: string; organizationId: string; role: string; status: string }[] = [];
let mockCardQuota: number | "unlimited" = 2;
let mockRpcHandlers: Record<string, (args: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>> = {};
let mockTableHandlers: Record<string, () => unknown> = {};

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: async () => ({
        data: { user: mockSessionUser ? { id: mockSessionUser.id, email: mockSessionUser.email } : null },
        error: null,
      }),
    },
    rpc: async (fn: string, args: Record<string, unknown>) => {
      if (mockRpcHandlers[fn]) return mockRpcHandlers[fn](args);
      return { data: null, error: null };
    },
    from: (table: string) => {
      if (mockTableHandlers[table]) return mockTableHandlers[table]();
      return {
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
          order: () => Promise.resolve({ data: [], error: null }),
        }),
      };
    },
  })),
  getSupabasePublicClient: vi.fn(() => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  })),
}));

vi.mock("@/services/server/session.supabase", () => ({
  supabaseServerSessionService: {
    getCurrentContext: async () => {
      if (!mockSessionUser) return null;
      return {
        user: {
          id: mockSessionUser.id,
          name: mockSessionUser.name,
          email: mockSessionUser.email,
          role: "user",
          accountType: "individual",
          status: "active",
          planId: "free",
          country: "IN",
          language: "en",
          createdAt: "2026-01-01T00:00:00Z",
          lastActiveAt: "2026-01-01T00:00:00Z",
        },
        memberships: mockSessionOrgs,
        activeOrganization: null,
        activeMembership: null,
        activeTeamRole: null,
        platformRole: "user",
        entitlements: {
          cards: mockCardQuota,
          templates: "all",
          leadsPerMonth: 50,
          analyticsRetentionDays: 30,
          teamSeats: 1,
          customDomain: false,
          removeBranding: false,
          advancedEditor: false,
          integrations: false,
          prioritySupport: false,
        },
      };
    },
  },
}));

import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { resolveTemplateRendererKey } from "@/features/templates/renderers";
import { resolveTokens } from "@/features/templates/tokens";
import { SimpleCardEditor } from "@/features/editor/simple-editor";
import { validateImageMagicBytes } from "@/lib/media-validation";
import { validatePublishableDraft } from "@/lib/validations";
import { supabaseServerCardService } from "@/services/server/card.supabase";
import { getServerServices } from "@/services/server";
import { services } from "@/services";
import type { BusinessCard, CardPublicView } from "@/types";
import { generateMetadata as generatePublicCardMetadata } from "@/app/v/[slug]/page";

const VALID_CARD_UUID = "11111111-1111-4111-8111-111111111111";

const SAMPLE_PUBLIC_VIEW: CardPublicView = {
  id: VALID_CARD_UUID,
  slug: "dr-ananya-rao",
  name: "Dr. Ananya Rao",
  templateId: "aurora",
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
    tagline: "Compassionate cardiac care",
  },
  contact: {
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    email: "care@raoheart.in",
    website: "https://raoheart.in",
    address: "Indiranagar, Bengaluru",
  },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/ananya" }],
  sections: [
    { id: "s1", type: "about", visible: true },
    { id: "s2", type: "contact", visible: true },
    { id: "s3", type: "services", visible: true },
  ],
  services: [{ id: "srv1", title: "Heart Checkup", description: "Complete ECG & echo", price: "₹2,500" }],
  products: [],
  gallery: [],
  portfolio: [],
  testimonials: [],
  hours: [],
  theme: {},
};

const MINIMAL_PUBLIC_VIEW: CardPublicView = {
  id: VALID_CARD_UUID,
  slug: "minimal-user",
  name: "Minimal User",
  templateId: "zen",
  visibility: "public",
  accountType: "individual",
  profile: { fullName: "Minimal User", designation: "", bio: "" },
  business: { companyName: "", category: "other" },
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

describe("Phase 2C Business Card Engine & Complete Card Lifecycle", () => {
  afterEach(() => {
    mockSessionUser = null;
    mockSessionOrgs = [];
    mockCardQuota = 2;
    mockRpcHandlers = {};
    mockTableHandlers = {};
    vi.restoreAllMocks();
  });

  it("renders all 16 registered templates cleanly with full data, missing optional fields, and unknown template fallback", async () => {
    expect(TEMPLATE_REGISTRY.length).toBeGreaterThanOrEqual(16);

    for (const tpl of TEMPLATE_REGISTRY) {
      const rendererKey = resolveTemplateRendererKey(tpl.id, tpl.baseRendererKey, tpl.version);
      const mod = (await import(`@/features/templates/renderers/${rendererKey}.tsx`)) as {
        default: React.ComponentType<{
          card: CardPublicView;
          tokens: ReturnType<typeof resolveTokens>;
          interactive?: boolean;
          compact?: boolean;
        }>;
      };
      const Renderer = mod.default;
      const tokens = resolveTokens(tpl, {});

      const { container, unmount } = render(
        <Renderer
          card={{ ...SAMPLE_PUBLIC_VIEW, templateId: tpl.id, templateVersion: tpl.version }}
          tokens={tokens}
          interactive={false}
        />,
      );
      expect(container.textContent).toContain("Dr. Ananya Rao");
      unmount();

      const minRes = render(
        <Renderer
          card={{ ...MINIMAL_PUBLIC_VIEW, templateId: tpl.id }}
          tokens={tokens}
          interactive={false}
        />,
      );
      expect(minRes.container.textContent).toContain("Minimal User");
      minRes.unmount();
    }

    // Unknown/unavailable template key resolves safely to default aurora fallback without crashing
    expect(resolveTemplateRendererKey("non-existent-template-999")).toBe("aurora");
  });

  it("validates publish readiness and rejects incomplete or invalid drafts", () => {
    const missingContact = validatePublishableDraft({
      slug: "valid-slug",
      name: "Valid Name",
      templateId: "aurora",
      visibility: "public",
      profile: { fullName: "Aditi Sharma", designation: "Founder", bio: "" },
      business: { companyName: "Acme", category: "consultant" },
      contact: {},
    });
    expect(missingContact.valid).toBe(false);
    expect(missingContact.message).toMatch(/contact channel/i);

    const badTemplate = validatePublishableDraft({
      slug: "valid-slug",
      name: "Valid Name",
      templateId: "non-existent",
      visibility: "public",
      profile: { fullName: "Aditi Sharma", designation: "Founder", bio: "" },
      business: { companyName: "Acme", category: "consultant" },
      contact: { email: "a@acme.in" },
    });
    expect(badTemplate.valid).toBe(false);

    const valid = validatePublishableDraft({
      slug: "valid-slug",
      name: "Valid Name",
      templateId: "aurora",
      visibility: "public",
      profile: { fullName: "Aditi Sharma", designation: "Founder", bio: "" },
      business: { companyName: "Acme", category: "consultant" },
      contact: { email: "a@acme.in" },
    });
    expect(valid.valid).toBe(true);
  });

  it("enforces image magic-byte validation and blocks SVG/spoofed/oversized payloads", () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateImageMagicBytes(pngBytes, "image/png").ok).toBe(true);

    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(validateImageMagicBytes(jpgBytes, "image/jpeg").ok).toBe(true);

    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(validateImageMagicBytes(webpBytes, "image/webp").ok).toBe(true);

    // SVG rejected
    expect(validateImageMagicBytes(new TextEncoder().encode("<svg></svg>"), "image/svg+xml").ok).toBe(false);
    // HTML disguised as image/png rejected
    expect(validateImageMagicBytes(new TextEncoder().encode("<script>alert(1)</script>"), "image/png").ok).toBe(false);
    // Oversized file > 2MB rejected
    expect(validateImageMagicBytes(new Uint8Array(2 * 1024 * 1024 + 5), "image/png").ok).toBe(false);
  });

  it("enforces unauthenticated rejection, quota check, publish validation & pagination in supabaseServerCardService", async () => {
    mockSessionUser = null;
    const unauthCreate = await supabaseServerCardService.create({
      slug: "unauth-card",
      ownerId: "spoofed-owner",
      name: "Unauth",
      templateId: "aurora",
      status: "draft",
      visibility: "public",
      accountType: "individual",
      profile: { fullName: "Test User", designation: "Dev", bio: "" },
      business: { companyName: "Acme", category: "other" },
      contact: { email: "test@acme.in" },
      socials: [],
      sections: [],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: {},
    });
    expect(unauthCreate.ok).toBe(false);
    expect(unauthCreate.errorCode).toBe("UNAUTHENTICATED");

    // Authenticated user hitting plan card quota is rejected
    mockSessionUser = { id: "user-1-uuid", name: "User One", email: "one@acme.in" };
    mockCardQuota = 1;
    mockTableHandlers.business_cards = () => {
      const result = {
        data: [
          {
            id: VALID_CARD_UUID,
            slug: "existing-card",
            ownership_type: "individual",
            owner_user_id: "user-1-uuid",
            organization_id: null,
            assigned_member_id: null,
            name: "Existing",
            template_id: "aurora",
            template_version: "1.0.0",
            status: "draft",
            visibility: "public",
            account_type: "individual",
            created_at: "2026-01-01",
            updated_at: "2026-01-01",
            published_at: null,
          },
        ],
        error: null,
      };
      const chain = {
        eq: () => chain,
        then: (resolve: (val: typeof result) => unknown) => Promise.resolve(result).then(resolve),
      };
      return {
        select: () => ({
          order: () => chain,
        }),
      };
    };
    mockTableHandlers.card_drafts = () => ({
      select: () => ({
        in: async () => ({
          data: [{ card_id: VALID_CARD_UUID, revision: 1, content: SAMPLE_PUBLIC_VIEW }],
        }),
      }),
    });

    const quotaBlocked = await supabaseServerCardService.create({
      slug: "second-card",
      ownerId: "",
      name: "Second Card",
      templateId: "aurora",
      status: "draft",
      visibility: "public",
      accountType: "individual",
      profile: { fullName: "Test User", designation: "Dev", bio: "" },
      business: { companyName: "Acme", category: "other" },
      contact: { email: "test@acme.in" },
      socials: [],
      sections: [],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: {},
    });
    expect(quotaBlocked.ok).toBe(false);
    expect(quotaBlocked.errorCode).toBe("QUOTA_EXCEEDED");

    // Pagination helper works cleanly
    const page1 = await supabaseServerCardService.listPaginated({ limit: 1 });
    expect(page1.items).toHaveLength(1);
    expect(page1.total).toBe(1);
    expect(page1.hasMore).toBe(false);
  });

  it("preserves unsaved editor state and surfaces error status when autosave fails", async () => {
    const mockCard: BusinessCard = {
      ...SAMPLE_PUBLIC_VIEW,
      ownerId: "user_1",
      revision: 1,
      status: "draft",
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    };

    const saveSpy = vi
      .spyOn(services.cards, "saveDraft")
      .mockResolvedValue({ ok: false, errorCode: "CONFLICT", error: "Draft conflict simulated" });

    render(<SimpleCardEditor initialCard={mockCard} initialTemplates={TEMPLATE_REGISTRY} />);

    const nameInput = screen.getByLabelText("Full Name") as HTMLInputElement;
    await act(async () => {
      fireEvent.change(nameInput, { target: { value: "Edited Preserved Name" } });
    });

    await waitFor(() => expect(saveSpy).toHaveBeenCalled(), { timeout: 3000 });
    expect(nameInput.value).toBe("Edited Preserved Name");
    expect(await screen.findByText(/Draft conflict simulated/i)).toBeTruthy();
  });

  it("returns noindex metadata for unlisted and missing slugs while indexing public cards", async () => {
    const spy = vi.spyOn(getServerServices().cards, "getPublishedBySlug");

    spy.mockResolvedValueOnce({ ...SAMPLE_PUBLIC_VIEW, visibility: "public" });
    const pubMeta = await generatePublicCardMetadata({
      params: Promise.resolve({ slug: "dr-ananya-rao" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(pubMeta.robots).toEqual({ index: true, follow: true });

    spy.mockResolvedValueOnce({ ...SAMPLE_PUBLIC_VIEW, visibility: "unlisted" });
    const unlistedMeta = await generatePublicCardMetadata({
      params: Promise.resolve({ slug: "dr-ananya-rao" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(unlistedMeta.robots).toEqual({ index: false, follow: false });

    spy.mockResolvedValueOnce(null);
    const missingMeta = await generatePublicCardMetadata({
      params: Promise.resolve({ slug: "does-not-exist" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(missingMeta.title).toBe("Card Not Found");
    expect(missingMeta.robots).toEqual({ index: false, follow: false });
  });
});
