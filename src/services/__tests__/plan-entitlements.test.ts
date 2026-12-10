// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

let mockedAuthUser: {
  id: string;
  email: string;
  created_at: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
} | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: async () => ({ data: { user: mockedAuthUser }, error: null }),
    },
    from: (table: string) => ({
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        if (opts?.head) {
          return {
            eq: () => ({
              neq: async () => ({ count: 1, error: null }),
              gte: async () => ({ count: 4, error: null }),
            }),
          };
        }
        return {
          eq: () => ({
            maybeSingle: async () => {
              if (table === "profiles") {
                return {
                  data: mockedAuthUser
                    ? {
                        id: mockedAuthUser.id,
                        full_name: "Aditi Sharma",
                        email: mockedAuthUser.email,
                        avatar_url: null,
                        account_status: "active",
                        country: "IN",
                        language: "en",
                        created_at: mockedAuthUser.created_at,
                      }
                    : null,
                  error: null,
                };
              }
              return { data: null, error: null };
            },
            eq: async () => ({ data: [], error: null }),
          }),
        };
      },
    }),
  })),
  createBrowserClient: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => {},
    get: () => undefined,
    delete: () => {},
  }),
}));

import { getPlan, getPlanPrice } from "@/config/plans";
import { parsePlanMetadata, resolveEffectivePlanId } from "@/lib/supabase/plan-metadata";
import { supabaseServerBillingService } from "@/services/server/billing.supabase";
import { supabaseServerSessionService } from "@/services/server/session.supabase";

describe("Server-controlled plan metadata, entitlements, and billing", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    mockedAuthUser = null;
    vi.restoreAllMocks();
  });

  it("parses valid app_metadata plan fields and rejects invalid values", () => {
    const valid = parsePlanMetadata({
      plan_id: "business",
      billing_interval: "yearly",
      billing_currency: "INR",
      plan_status: "active",
      plan_period_end: "2027-12-10T17:40:07.625Z",
    });

    expect(valid).toEqual({
      planId: "business",
      interval: "yearly",
      currency: "INR",
      status: "active",
      currentPeriodEnd: "2027-12-10T17:40:07.625Z",
    });

    const malformed = parsePlanMetadata({
      plan_id: "platinum_hacked",
      billing_interval: "weekly",
      billing_currency: "BTC",
      plan_status: "godmode",
      plan_period_end: "not-a-date",
    });

    expect(malformed.planId).toBe("free");
    expect(malformed.interval).toBe("monthly");
    expect(malformed.currency).toBe("INR");
    expect(malformed.status).toBe("active");
    expect(Number.isFinite(Date.parse(malformed.currentPeriodEnd))).toBe(true);
  });

  it("resolves effective plan tier by picking the higher entitlement between personal and active org plans", () => {
    expect(resolveEffectivePlanId("business", null)).toBe("business");
    expect(resolveEffectivePlanId("business", "free")).toBe("business");
    expect(resolveEffectivePlanId("free", "business")).toBe("business");
    expect(resolveEffectivePlanId("business", "enterprise")).toBe("enterprise");
    expect(resolveEffectivePlanId("pro", "business")).toBe("business");
  });

  it("exposes Business yearly pricing (₹833/mo) and full Business entitlements", () => {
    const business = getPlan("business");
    const yearlyInr = getPlanPrice(business, "yearly", "INR");

    expect(yearlyInr).toEqual({
      total: 9990,
      perMonth: 833,
      currency: "INR",
    });
    expect(business.entitlements).toMatchObject({
      cards: 50,
      templates: "all",
      leadsPerMonth: "unlimited",
      teamSeats: 25,
      customDomain: true,
      advancedEditor: true,
      prioritySupport: true,
    });
  });

  it("resolves Business plan in session & billing from app_metadata while ignoring tampered user_metadata", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid_placeholder_key_1234";

    mockedAuthUser = {
      id: "021e7538-c3ed-43b0-8941-3799f7bf1db9",
      email: "vatsalyabhardwaj0713@gmail.com",
      created_at: "2026-12-09T21:05:04.090419+00:00",
      app_metadata: {
        plan_id: "business",
        billing_interval: "yearly",
        billing_currency: "INR",
        plan_status: "active",
        plan_period_end: "2027-12-10T17:40:07.625Z",
      },
      user_metadata: {
        plan_id: "enterprise",
        billing_interval: "monthly",
      },
    };

    const ctx = await supabaseServerSessionService.getCurrentContext();
    expect(ctx?.user.planId).toBe("business");
    expect(ctx?.entitlements.cards).toBe(50);
    expect(ctx?.entitlements.teamSeats).toBe(25);
    expect(ctx?.entitlements.templates).toBe("all");
    expect(ctx?.entitlements.customDomain).toBe(true);

    const sub = await supabaseServerBillingService.getSubscription();
    expect(sub).toEqual({
      planId: "business",
      interval: "yearly",
      status: "active",
      currentPeriodEnd: "2027-12-10T17:40:07.625Z",
      cancelAtPeriodEnd: false,
      currency: "INR",
    });

    const usage = await supabaseServerBillingService.getUsage();
    expect(usage).toEqual([
      { key: "cards", label: "Digital business cards", used: 1, limit: 50 },
      { key: "leads", label: "Enquiries this month", used: 4, limit: "unlimited" },
      { key: "seats", label: "Team seats", used: 1, limit: 25 },
    ]);

    // Tampered user_metadata with free/missing app_metadata still evaluates as free
    mockedAuthUser = {
      ...mockedAuthUser,
      app_metadata: { provider: "email" },
      user_metadata: { plan_id: "enterprise" },
    };

    const freeCtx = await supabaseServerSessionService.getCurrentContext();
    expect(freeCtx?.user.planId).toBe("free");
    expect(freeCtx?.entitlements.cards).toBe(1);
  });
});
