import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
  usePathname: () => "/dashboard/leads",
}));

let mockSessionCtx: {
  userId: string;
  userName: string;
  memberships: { id: string; organizationId: string; role: string; status: string }[];
} | null = null;

let mockPublicRpcResult: {
  data: { lead_id: string; created_at: string }[] | null;
  error: { code?: string; message?: string } | null;
} = { data: null, error: null };

let mockContactsData: Record<string, unknown>[] = [];
let mockLeadsData: Record<string, unknown>[] = [];

vi.mock("@/lib/supabase/server", () => ({
  getSupabasePublicClient: vi.fn(() => ({
    rpc: vi.fn(async () => mockPublicRpcResult),
  })),
  getSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: async () => ({
        data: { user: mockSessionCtx ? { id: mockSessionCtx.userId } : null },
        error: null,
      }),
    },
    from: (table: string) => {
      if (table === "leads") {
        const result = { data: mockLeadsData, error: null };
        const chain: Record<string, unknown> = {
          eq: () => chain,
          gte: () => chain,
          lte: () => chain,
          not: () => chain,
          maybeSingle: async () => ({ data: mockLeadsData[0] ?? null, error: null }),
          update: () => ({
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({ data: mockLeadsData[0] ?? null, error: null }),
              }),
            }),
          }),
          then: (resolve: (val: typeof result) => unknown) => Promise.resolve(result).then(resolve),
        };
        return {
          select: () => ({
            order: () => chain,
            eq: () => ({ maybeSingle: async () => ({ data: mockLeadsData[0] ?? null, error: null }) }),
          }),
          update: () => ({
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({ data: mockLeadsData[0] ?? null, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === "contacts") {
        const result = { data: mockContactsData, error: null };
        const chain: Record<string, unknown> = {
          eq: () => chain,
          order: () => chain,
          maybeSingle: async () => ({ data: mockContactsData[0] ?? null, error: null }),
          then: (resolve: (val: typeof result) => unknown) => Promise.resolve(result).then(resolve),
        };
        return {
          select: () => chain,
          insert: (payload: Record<string, unknown>) => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: "99999999-9999-4999-8999-999999999999",
                  ...payload,
                  email_normalized: payload.email ? String(payload.email).toLowerCase() : null,
                  phone_normalized: payload.phone ? String(payload.phone).replace(/[^0-9+]/g, "") : null,
                  created_at: "2026-12-09T10:00:00Z",
                  updated_at: "2026-12-09T10:00:00Z",
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "business_cards") {
        return {
          select: () => ({
            in: async () => ({ data: [{ id: "11111111-1111-4111-8111-111111111111", name: "Founder Card", slug: "founder-card" }] }),
          }),
        };
      }
      if (table === "lead_activities" || table === "lead_notes" || table === "lead_followups") {
        const empty = { data: [], error: null };
        const chain: Record<string, unknown> = {
          in: () => chain,
          eq: () => chain,
          order: () => Promise.resolve(empty),
          then: (resolve: (v: typeof empty) => unknown) => Promise.resolve(empty).then(resolve),
        };
        return {
          select: () => chain,
          insert: async () => ({ data: null, error: null }),
        };
      }
      return {
        select: () => ({
          in: async () => ({ data: [] }),
          eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
        }),
      };
    },
  })),
}));

vi.mock("@/services/server/session.supabase", () => ({
  supabaseServerSessionService: {
    getCurrentContext: async () => {
      if (!mockSessionCtx) return null;
      return {
        user: {
          id: mockSessionCtx.userId,
          name: mockSessionCtx.userName,
          email: "owner@acme.in",
          role: "user",
          accountType: "individual",
          status: "active",
          planId: "pro",
          country: "IN",
          language: "en",
          createdAt: "2026-01-01T00:00:00Z",
          lastActiveAt: "2026-12-09T00:00:00Z",
        },
        memberships: mockSessionCtx.memberships,
        activeOrganization: null,
        activeMembership: null,
        activeTeamRole: null,
        platformRole: "user",
        entitlements: {
          cards: 5,
          templates: "all",
          leadsPerMonth: "unlimited",
          analyticsRetentionDays: 90,
          teamSeats: 1,
          customDomain: false,
          removeBranding: false,
          advancedEditor: true,
          integrations: false,
          prioritySupport: false,
        },
      };
    },
  },
}));

import { LeadsClient } from "@/features/leads/leads-client";
import { LeadDetailClient } from "@/features/leads/lead-detail-client";
import { ContactsClient } from "@/features/leads/contacts-client";
import { resetRateLimitProvider } from "@/lib/server-only/rate-limit";
import { services } from "@/services";
import {
  supabaseServerEnquiryService,
  supabaseServerLeadService,
} from "@/services/server/lead.supabase";
import { supabaseServerContactService } from "@/services/server/contact.supabase";
import type { BusinessCard, Lead, SavedContact } from "@/types";

const CARD_UUID = "11111111-1111-4111-8111-111111111111";
const LEAD_UUID = "22222222-2222-4222-8222-222222222222";
const ORG_UUID = "33333333-3333-4333-8333-333333333333";
const USER_UUID = "44444444-4444-4444-8444-444444444444";
const MEMBER_UUID = "55555555-5555-4555-8555-555555555555";

describe("Phase 2D CRM, Public Enquiries, Security, Duplicate Check & CSV Export", () => {
  afterEach(() => {
    mockSessionCtx = null;
    mockPublicRpcResult = { data: null, error: null };
    mockContactsData = [];
    mockLeadsData = [];
    resetRateLimitProvider();
    vi.restoreAllMocks();
  });

  it("validates public enquiries, blocks honeypot/oversized/missing consent, rate-limits, and maps unavailable/duplicate errors", async () => {
    const honeypotRes = await supabaseServerEnquiryService.submit({
      cardSlug: "founder-card",
      name: "Bot",
      message: "Buy cheap links now",
      websiteHoneypot: "https://spam.invalid",
    });
    expect(honeypotRes.ok).toBe(false);
    expect(honeypotRes.errorCode).toBe("VALIDATION_ERROR");

    const hugeMessage = await supabaseServerEnquiryService.submit({
      cardSlug: "founder-card",
      name: "Visitor",
      message: "x".repeat(9000),
    });
    expect(hugeMessage.ok).toBe(false);
    expect(hugeMessage.errorCode).toBe("VALIDATION_ERROR");

    const noConsent = await supabaseServerEnquiryService.submit({
      cardSlug: "founder-card",
      name: "Visitor",
      message: "Need info please",
      consent: false,
    });
    expect(noConsent.ok).toBe(false);
    expect(noConsent.errorCode).toBe("VALIDATION_ERROR");

    mockPublicRpcResult = { data: null, error: { code: "P0002", message: "Card is unavailable" } };
    const unavailRes = await supabaseServerEnquiryService.submit({
      cardSlug: "private-card",
      name: "Visitor",
      message: "Trying private card",
    });
    expect(unavailRes.ok).toBe(false);
    expect(unavailRes.errorCode).toBe("NOT_FOUND");

    mockPublicRpcResult = { data: null, error: { code: "23505", message: "Duplicate enquiry" } };
    const dupeRes = await supabaseServerEnquiryService.submit({
      cardSlug: "founder-card",
      name: "Visitor",
      message: "Repeated message",
    });
    expect(dupeRes.ok).toBe(false);
    expect(dupeRes.errorCode).toBe("CONFLICT");

    mockPublicRpcResult = { data: [{ lead_id: LEAD_UUID, created_at: "2026-12-09T10:00:00Z" }], error: null };
    for (let i = 0; i < 5; i++) {
      const ok = await supabaseServerEnquiryService.submit({
        cardSlug: "rate-test-card",
        name: "Genuine Visitor",
        email: `g${i}@acme.in`,
        message: `Legit enquiry ${i}`,
      });
      expect(ok.ok).toBe(true);
    }
    const blockedByLimit = await supabaseServerEnquiryService.submit({
      cardSlug: "rate-test-card",
      name: "Burst Visitor",
      message: "6th burst request within window",
    });
    expect(blockedByLimit.ok).toBe(false);
    expect(blockedByLimit.errorCode).toBe("RATE_LIMITED");
  });

  it("rejects unauthorized CSV exports and neutralizes CSV formula injection for authorized exports", async () => {
    mockSessionCtx = null;
    const unauthCsv = await supabaseServerLeadService.exportCsv();
    expect(unauthCsv.ok).toBe(false);
    expect(unauthCsv.errorCode).toBe("UNAUTHENTICATED");

    const unauthContactCsv = await supabaseServerContactService.exportCsv();
    expect(unauthContactCsv.ok).toBe(false);
    expect(unauthContactCsv.errorCode).toBe("UNAUTHENTICATED");

    mockSessionCtx = { userId: USER_UUID, userName: "Owner", memberships: [] };
    mockLeadsData = [
      {
        id: LEAD_UUID,
        business_card_id: CARD_UUID,
        ownership_type: "individual",
        owner_user_id: USER_UUID,
        organization_id: null,
        contact_id: null,
        name: "=CMD('calc')",
        email: "evil@attacker.in",
        phone: "+91 98000 11111",
        company_name: "@SUM(1+1)",
        subject: "+1+2",
        message: "Normal message",
        preferred_contact_method: "email",
        consent_given: true,
        source: "public_website",
        status: "new",
        priority: "urgent",
        assigned_member_id: null,
        next_follow_up_at: null,
        converted_at: null,
        lost_reason: null,
        dedupe_hash: null,
        created_at: "2026-12-09T10:00:00Z",
        updated_at: "2026-12-09T10:00:00Z",
      },
    ];

    const csvRes = await supabaseServerLeadService.exportCsv({ status: "new" });
    expect(csvRes.ok).toBe(true);
    expect(csvRes.data?.count).toBe(1);
    expect(csvRes.data?.csv).toContain(`"'=CMD('calc')"`);
    expect(csvRes.data?.csv).toContain(`"'@SUM(1+1)"`);
    expect(csvRes.data?.csv).toContain(`"'+1+2"`);
  });

  it("prevents silent duplicate contact merge on name alone and checks normalized email/phone before converting", async () => {
    mockSessionCtx = { userId: USER_UUID, userName: "Owner", memberships: [] };
    mockLeadsData = [
      {
        id: LEAD_UUID,
        business_card_id: CARD_UUID,
        ownership_type: "individual",
        owner_user_id: USER_UUID,
        organization_id: null,
        contact_id: null,
        name: "Same Name Person",
        email: "matching@client.in",
        phone: "+91 98000 00000",
        company_name: "Client LLP",
        subject: "Deal",
        message: "Ready to proceed",
        preferred_contact_method: "phone",
        consent_given: true,
        source: "public_website",
        status: "qualified",
        priority: "high",
        assigned_member_id: null,
        next_follow_up_at: null,
        converted_at: null,
        lost_reason: null,
        dedupe_hash: null,
        created_at: "2026-12-09T10:00:00Z",
        updated_at: "2026-12-09T10:00:00Z",
      },
    ];

    // Contact with same NAME only (different email/phone) does NOT trigger false duplicate conflict
    mockContactsData = [
      {
        id: "77777777-7777-4777-8777-777777777777",
        ownership_type: "individual",
        owner_user_id: USER_UUID,
        organization_id: null,
        business_card_id: null,
        name: "Same Name Person",
        email: "other@different.in",
        email_normalized: "other@different.in",
        phone: "+91 99999 88888",
        phone_normalized: "+919999988888",
        company_name: "Other Co",
        designation: null,
        city: null,
        notes: null,
        tags: [],
        source: "manual",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    ];

    const dupesByNameOnly = await supabaseServerContactService.findDuplicates({
      email: "matching@client.in",
      phone: "+91 98000 00000",
    });
    expect(dupesByNameOnly).toHaveLength(0);

    // Normalized email match detects conflict cleanly instead of creating silent duplicate
    mockContactsData[0].email_normalized = "matching@client.in";
    const conflictRes = await supabaseServerLeadService.convertToContact(LEAD_UUID);
    expect(conflictRes.ok).toBe(false);
    expect(conflictRes.errorCode).toBe("CONFLICT");

    // Linking explicitly to existing contact succeeds cleanly
    const linkedRes = await supabaseServerLeadService.convertToContact(LEAD_UUID, {
      existingContactId: "77777777-7777-4777-8777-777777777777",
    });
    expect(linkedRes.ok).toBe(true);
    expect(linkedRes.data?.contact.id).toBe("77777777-7777-4777-8777-777777777777");
  });

  it("enforces manager+ authorization on lead assignment and blocks editors/personal leads", async () => {
    mockSessionCtx = {
      userId: USER_UUID,
      userName: "Org Editor",
      memberships: [
        { id: MEMBER_UUID, organizationId: ORG_UUID, role: "editor", status: "active" },
      ],
    };
    mockLeadsData = [
      {
        id: LEAD_UUID,
        business_card_id: CARD_UUID,
        ownership_type: "organization",
        owner_user_id: null,
        organization_id: ORG_UUID,
        contact_id: null,
        name: "Org Lead",
        email: "lead@corp.in",
        phone: null,
        company_name: "Corp",
        subject: null,
        message: "Enquiry",
        preferred_contact_method: null,
        consent_given: true,
        source: "public_website",
        status: "new",
        priority: "medium",
        assigned_member_id: null,
        next_follow_up_at: null,
        converted_at: null,
        lost_reason: null,
        dedupe_hash: null,
        created_at: "2026-12-09T10:00:00Z",
        updated_at: "2026-12-09T10:00:00Z",
      },
    ];

    const editorAssign = await supabaseServerLeadService.assign(LEAD_UUID, MEMBER_UUID);
    expect(editorAssign.ok).toBe(false);
    expect(editorAssign.errorCode).toBe("FORBIDDEN");
  });

  it("supports mock CRM pipeline statuses, follow-ups, notes, filters, pagination, and CRM component rendering", async () => {
    await services.auth.signIn({ email: "aditi@northstargrowth.in", password: "Password1" });
    const page1 = await services.leads.listPaginated({ limit: 3, sortBy: "priority" });
    expect(page1.items).toHaveLength(3);
    expect(page1.hasMore).toBe(true);

    const targetId = page1.items[0].id;
    const statusRes = await services.leads.updateStatus(targetId, "proposal_sent");
    expect(statusRes.ok).toBe(true);
    expect(statusRes.data?.status).toBe("proposal_sent");

    const fuRes = await services.leads.scheduleFollowup(targetId, {
      scheduledAt: "2026-12-15T10:00:00Z",
      notes: "Send revised commercial quote",
    });
    expect(fuRes.ok).toBe(true);
    expect(fuRes.data?.followups?.length).toBeGreaterThanOrEqual(1);
    const fuId = fuRes.data!.followups![0].id;

    const completeRes = await services.leads.updateFollowupStatus(targetId, fuId, "completed");
    expect(completeRes.ok).toBe(true);
    expect(completeRes.data?.followups?.[0].status).toBe("completed");

    const sampleLead: Lead = completeRes.data!;
    const sampleCards: BusinessCard[] = [];
    const sampleContacts: SavedContact[] = [];

    const leadsUi = render(<LeadsClient initialLeads={[sampleLead]} cards={sampleCards} />);
    expect(screen.getByRole("heading", { name: "Enquiries & Leads" })).toBeTruthy();
    leadsUi.unmount();

    const detailUi = render(
      <LeadDetailClient initialLead={sampleLead} card={null} orgMembers={[]} canAssign={false} />,
    );
    expect(screen.getByText("Follow-ups Schedule")).toBeTruthy();
    expect(screen.getByText("Activity Timeline")).toBeTruthy();
    detailUi.unmount();

    const contactsUi = render(<ContactsClient initialContacts={sampleContacts} />);
    expect(screen.getByRole("heading", { name: "Saved Contacts" })).toBeTruthy();
    contactsUi.unmount();
  });
});
