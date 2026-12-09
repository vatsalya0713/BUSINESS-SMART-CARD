// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

let mockedAuthUser: { id: string } | null = null;
let mockedAdminRow: { role: "super_admin" | "support_admin" } | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: async () => ({ data: { user: mockedAuthUser }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: mockedAdminRow, error: null }),
        }),
      }),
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

import { checkRateLimit } from "@/lib/server-only/rate-limit";
import { getConfiguredServiceProvider, getSupabasePublicEnv } from "@/lib/supabase/env";
import { getSupabaseServerSecretEnv } from "@/lib/supabase/server-env";
import { proxy } from "@/proxy";
import { supabaseServerAdminService } from "@/services/server/admin.supabase";

describe("Phase 2B configuration, proxy, auth redirects & server admin security", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    mockedAuthUser = null;
    mockedAdminRow = null;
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

  it("gates unauthenticated /dashboard & /admin requests and redirects signed-in users off /login in supabase mode", async () => {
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

    // Public card route stays accessible even when unauthenticated
    const publicCard = await proxy(new NextRequest("http://localhost:3000/v/dr-ananya-rao"));
    expect(publicCard.status).toBe(200);

    // Signed-in user visiting /login is redirected cleanly to /dashboard
    mockedAuthUser = { id: "11111111-1111-4111-8111-111111111111" };
    const authedLogin = await proxy(new NextRequest("http://localhost:3000/login"));
    expect(authedLogin.status).toBe(307);
    expect(authedLogin.headers.get("location")).toContain("/dashboard");
  });

  it("denies normal or unauthenticated users on supabaseServerAdminService & allows verified platform admins", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid_placeholder_key_1234";

    mockedAuthUser = null;
    mockedAdminRow = null;
    await expect(supabaseServerAdminService.getMetrics()).rejects.toThrow(/authentication is required/i);

    mockedAuthUser = { id: "11111111-1111-4111-8111-111111111111" };
    mockedAdminRow = null;
    await expect(supabaseServerAdminService.getMetrics()).rejects.toThrow(/administrator privileges/i);

    mockedAdminRow = { role: "super_admin" };
    const metrics = await supabaseServerAdminService.getMetrics();
    expect(metrics.length).toBeGreaterThan(0);
  });

  it("enforces sliding-window rate limits for sensitive auth & public endpoints", () => {
    const key = `test:rl:${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
