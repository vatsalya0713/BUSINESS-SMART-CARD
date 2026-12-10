// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

let mockedAuthUser: { id: string } | null = null;
let mockedAdminRow: { role: "super_admin" | "support_admin" } | null = null;
const mockedUserSettingsByUser = new Map<string, Record<string, unknown>>();

function buildQueryMock(table: string) {
  let eqUserId: string | undefined;
  return {
    select: () => ({
      eq: (col: string, val: string) => {
        if (col === "user_id") eqUserId = val;
        return {
          maybeSingle: async () => {
            if (table === "platform_admins") {
              return { data: mockedAdminRow, error: null };
            }
            if (table === "user_settings") {
              return {
                data: eqUserId ? (mockedUserSettingsByUser.get(eqUserId) ?? null) : null,
                error: null,
              };
            }
            return { data: null, error: null };
          },
        };
      },
    }),
    upsert: (payload: Record<string, unknown>) => ({
      select: () => ({
        single: async () => {
          const uid = String(payload.user_id ?? "");
          const merged = {
            ...(mockedUserSettingsByUser.get(uid) ?? {}),
            ...payload,
          };
          mockedUserSettingsByUser.set(uid, merged);
          return { data: merged, error: null };
        },
      }),
    }),
    update: () => ({
      eq: async () => ({ data: null, error: null }),
    }),
  };
}

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: async () => ({ data: { user: mockedAuthUser }, error: null }),
    },
    from: (table: string) => buildQueryMock(table),
  })),
  createBrowserClient: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    from: () => ({
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        if (opts?.head) {
          const chain = {
            eq: async () => ({ count: 2, error: null }),
            then: (resolve: (v: { count: number; error: null }) => void) =>
              Promise.resolve({ count: 3, error: null }).then(resolve),
          };
          return chain;
        }
        return {
          order: () => ({
            limit: async () => ({ data: [], error: null }),
          }),
        };
      },
    }),
  })),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => {},
    get: () => undefined,
    delete: () => {},
  }),
}));

import {
  checkRateLimit,
  checkRateLimitAsync,
  resetRateLimitProvider,
  setRateLimitProvider,
  type RateLimitProvider,
} from "@/lib/server-only/rate-limit";
import { getConfiguredServiceProvider, getSupabasePublicEnv } from "@/lib/supabase/env";
import { getSupabaseServerSecretEnv } from "@/lib/supabase/server-env";
import { proxy } from "@/proxy";
import { supabaseServerAccountService } from "@/services/server/account.supabase";
import { supabaseServerAdminService } from "@/services/server/admin.supabase";

describe("Phase 2B & 2B.2 configuration, proxy, roles, account isolation & rate limits", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    mockedAuthUser = null;
    mockedAdminRow = null;
    mockedUserSettingsByUser.clear();
    resetRateLimitProvider();
    vi.restoreAllMocks();
  });

  it("defaults safely to mock provider when NEXT_PUBLIC_SERVICE_PROVIDER is unset", () => {
    delete process.env.NEXT_PUBLIC_SERVICE_PROVIDER;
    expect(getConfiguredServiceProvider()).toBe("mock");
  });

  it("fails safely when public or server-only Supabase configuration env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;

    expect(() => getSupabasePublicEnv()).toThrow(/missing or invalid/i);
    expect(() => getSupabaseServerSecretEnv()).toThrow(/missing/i);
  });

  it("passes requests cleanly in mock mode without blocking Playwright/demo routes", async () => {
    process.env.NEXT_PUBLIC_SERVICE_PROVIDER = "mock";
    const req = new NextRequest("http://localhost:3000/dashboard");
    const res = await proxy(req);
    expect(res.status).toBe(200);
  });

  it("gates unauthenticated /dashboard & /admin requests and enforces super_admin vs support_admin proxy routes", async () => {
    process.env.NEXT_PUBLIC_SERVICE_PROVIDER = "supabase";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid_placeholder_key_1234";

    mockedAuthUser = null;
    const unauthDash = await proxy(new NextRequest("http://localhost:3000/dashboard/cards"));
    expect(unauthDash.status).toBe(307);
    expect(unauthDash.headers.get("location")).toContain("/login?redirectTo=%2Fdashboard%2Fcards");

    const unauthAdmin = await proxy(new NextRequest("http://localhost:3000/admin"));
    expect(unauthAdmin.status).toBe(307);
    expect(unauthAdmin.headers.get("location")).toContain("/login?redirectTo=%2Fadmin");

    const publicCard = await proxy(new NextRequest("http://localhost:3000/v/dr-ananya-rao"));
    expect(publicCard.status).toBe(200);

    // Normal authenticated user denied from /admin -> /dashboard
    mockedAuthUser = { id: "11111111-1111-4111-8111-111111111111" };
    mockedAdminRow = null;
    const normalAdmin = await proxy(new NextRequest("http://localhost:3000/admin/settings"));
    expect(normalAdmin.status).toBe(307);
    expect(normalAdmin.headers.get("location")).toContain("/dashboard");

    // support_admin allowed on /admin/support, redirected away from /admin/settings -> /admin/support
    mockedAdminRow = { role: "support_admin" };
    const supportAllowed = await proxy(new NextRequest("http://localhost:3000/admin/support"));
    expect(supportAllowed.status).toBe(200);

    const supportDeniedSettings = await proxy(new NextRequest("http://localhost:3000/admin/settings"));
    expect(supportDeniedSettings.status).toBe(307);
    expect(supportDeniedSettings.headers.get("location")).toContain("/admin/support");

    // super_admin allowed on /admin/settings
    mockedAdminRow = { role: "super_admin" };
    const superAllowed = await proxy(new NextRequest("http://localhost:3000/admin/settings"));
    expect(superAllowed.status).toBe(200);

    // Signed-in user visiting /login is redirected cleanly to /dashboard
    const authedLogin = await proxy(new NextRequest("http://localhost:3000/login"));
    expect(authedLogin.status).toBe(307);
    expect(authedLogin.headers.get("location")).toContain("/dashboard");
  });

  it("enforces support_admin vs super_admin permissions & returns explicit NOT_IMPLEMENTED instead of mock fallbacks", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid_placeholder_key_1234";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_server_only_placeholder_key_123456";

    // Unauthenticated rejected
    mockedAuthUser = null;
    mockedAdminRow = null;
    await expect(supabaseServerAdminService.getMetrics()).rejects.toThrow(/authentication is required/i);
    const unauthSettings = await supabaseServerAdminService.updatePlatformSettings({
      platformName: "X",
      supportEmail: "a@b.com",
      aiAssistantEnabled: false,
      nfcCatalogEnabled: false,
      maintenanceMode: false,
    });
    expect(unauthSettings.ok).toBe(false);
    expect(unauthSettings.errorCode).toBe("UNAUTHENTICATED");

    // Normal user rejected across every admin method
    mockedAuthUser = { id: "11111111-1111-4111-8111-111111111111" };
    mockedAdminRow = null;
    await expect(supabaseServerAdminService.getMetrics()).rejects.toThrow(/administrator privileges/i);
    const normalRefund = await supabaseServerAdminService.refundPayment("pay_1");
    expect(normalRefund.ok).toBe(false);
    expect(normalRefund.errorCode).toBe("FORBIDDEN");

    // support_admin permitted on support & read directories, DENIED on super_admin mutations/audit/settings
    mockedAdminRow = { role: "support_admin" };
    const supportTickets = await supabaseServerAdminService.listSupportTickets();
    expect(supportTickets).toEqual([]);
    const supportTicketWrite = await supabaseServerAdminService.updateTicketStatus("t1", "resolved");
    expect(supportTicketWrite.ok).toBe(false);
    expect(supportTicketWrite.errorCode).toBe("NOT_IMPLEMENTED");

    await expect(supabaseServerAdminService.getMetrics()).rejects.toThrow(/does not permit/i);
    await expect(supabaseServerAdminService.listAuditLogs()).rejects.toThrow(/does not permit/i);
    const supportUserWrite = await supabaseServerAdminService.updateUserStatus("u2", "suspended");
    expect(supportUserWrite.ok).toBe(false);
    expect(supportUserWrite.errorCode).toBe("FORBIDDEN");

    // super_admin passes authorization & receives real metrics or honest NOT_IMPLEMENTED on deferred ops
    mockedAdminRow = { role: "super_admin" };
    const metrics = await supabaseServerAdminService.getMetrics();
    expect(metrics.length).toBeGreaterThan(0);

    const deferredOps = await Promise.all([
      supabaseServerAdminService.updatePlatformSettings({
        platformName: "BSC",
        supportEmail: "support@bsc.in",
        aiAssistantEnabled: false,
        nfcCatalogEnabled: false,
        maintenanceMode: false,
      }),
      supabaseServerAdminService.createCoupon({
        code: "TEST",
        discountType: "percent",
        value: 10,
        active: true,
      }),
      supabaseServerAdminService.toggleCoupon("c1"),
      supabaseServerAdminService.refundPayment("pay_1"),
      supabaseServerAdminService.updateNfcOrderStatus("ord_1", "shipped"),
      supabaseServerAdminService.createTemplate({
        id: "t1",
        slug: "t1",
        name: "T1",
        category: "minimal",
        version: "1.0.0",
        baseRendererKey: "minimal-clean",
        tier: "free",
        layout: "editorial",
        recommendedFor: ["freelancer"],
        status: "draft",
        supportedSections: ["about"],
        tokens: {
          primaryColor: "#111827",
          accentColor: "#2563EB",
          backgroundColor: "#F8FAFC",
          surfaceColor: "#FFFFFF",
          textColor: "#111827",
          mutedTextColor: "#64748B",
          borderColor: "#E2E8F0",
          headingFont: "inter",
          bodyFont: "inter",
          radius: "md",
          buttonStyle: "solid",
          spacing: "comfortable",
          backgroundStyle: "plain",
          shadow: "soft",
          borderStyle: "hairline",
        },
        preview: {
          sampleCardId: "card_1",
          thumbnailAccent: "#2563EB",
          description: "desc",
          tags: ["test"],
        },
      }),
    ]);
    for (const res of deferredOps) {
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe("NOT_IMPLEMENTED");
    }
  });

  it("isolates user preferences and privacy per authenticated user without shared module state", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid_placeholder_key_1234";

    mockedAuthUser = null;
    const unauthPref = await supabaseServerAccountService.updatePreferences({ theme: "dark" });
    expect(unauthPref.ok).toBe(false);
    expect(unauthPref.errorCode).toBe("UNAUTHENTICATED");

    const unauthPriv = await supabaseServerAccountService.updatePrivacy({ showPoweredByBadge: false });
    expect(unauthPriv.ok).toBe(false);
    expect(unauthPriv.errorCode).toBe("UNAUTHENTICATED");

    // User A sets dark + USD + hides badge
    mockedAuthUser = { id: "user-a-uuid" };
    await supabaseServerAccountService.updatePreferences({ theme: "dark", defaultCurrency: "USD" });
    await supabaseServerAccountService.updatePrivacy({ showPoweredByBadge: false });

    // User B keeps isolated defaults and sets light + INR
    mockedAuthUser = { id: "user-b-uuid" };
    const bInitialPrefs = await supabaseServerAccountService.getPreferences();
    const bInitialPrivacy = await supabaseServerAccountService.getPrivacy();
    expect(bInitialPrefs.theme).toBe("system");
    expect(bInitialPrefs.defaultCurrency).toBe("INR");
    expect(bInitialPrivacy.showPoweredByBadge).toBe(true);

    await supabaseServerAccountService.updatePreferences({ theme: "light" });
    mockedAuthUser = { id: "user-a-uuid" };
    const aPrefs = await supabaseServerAccountService.getPreferences();
    const aPriv = await supabaseServerAccountService.getPrivacy();
    expect(aPrefs.theme).toBe("dark");
    expect(aPrefs.defaultCurrency).toBe("USD");
    expect(aPriv.showPoweredByBadge).toBe(false);
  });

  it("distinguishes local-process rate limiting from pluggable distributed providers", async () => {
    const key = `test:rl:${Date.now()}`;
    const first = checkRateLimit(key, 2, 60_000);
    expect(first.allowed).toBe(true);
    expect(first.scope).toBe("local-process");
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(blocked.scope).toBe("local-process");

    const distributedMock: RateLimitProvider = {
      scope: "distributed",
      async check() {
        return { allowed: true, remaining: 99, retryAfterSeconds: 0, scope: "distributed" };
      },
    };
    setRateLimitProvider(distributedMock);
    const distRes = await checkRateLimitAsync("any-key", 10, 60_000);
    expect(distRes.scope).toBe("distributed");
    expect(distRes.remaining).toBe(99);
  });
});
