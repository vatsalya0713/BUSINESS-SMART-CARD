import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  canAccessAdminPath,
  getDefaultAdminLandingPath,
  isPlatformAdminRole,
} from "@/lib/platform-roles";
import { getSupabasePublicEnv, isSupabaseProviderEnabled } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";
import type { UserRole } from "@/types";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding", "/admin"];
const AUTH_ONLY_PATHS = ["/login", "/signup"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function redirectWithCookies(targetUrl: URL, sourceResponse: NextResponse) {
  const redirectRes = NextResponse.redirect(targetUrl);
  sourceResponse.cookies.getAll().forEach((c) => redirectRes.cookies.set(c));
  return redirectRes;
}

/**
 * Next.js 16 request proxy for Supabase SSR session refresh & optimistic route gating.
 * Authoritative authorization & platform_admins role/permission checks remain enforced inside
 * Server Components, Server Actions, and PostgreSQL RLS.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/og/") || pathname.startsWith("/api/cards/")) {
    return NextResponse.next();
  }

  if (!isSupabaseProviderEnabled()) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const { url, publishableKey } = getSupabasePublicEnv();
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (matchesPrefix(pathname, PROTECTED_PREFIXES) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", `${pathname}${request.nextUrl.search}`);
    return redirectWithCookies(loginUrl, response);
  }

  if (user && matchesPrefix(pathname, ["/admin"])) {
    const { data: adminRow } = await supabase
      .from("platform_admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const platformRole: UserRole =
      adminRow?.role === "super_admin"
        ? "super_admin"
        : adminRow?.role === "support_admin"
          ? "support_admin"
          : "user";

    if (!isPlatformAdminRole(platformRole)) {
      return redirectWithCookies(new URL("/dashboard", request.url), response);
    }

    if (!canAccessAdminPath(platformRole, pathname)) {
      return redirectWithCookies(
        new URL(getDefaultAdminLandingPath(platformRole), request.url),
        response,
      );
    }
  }

  if (matchesPrefix(pathname, AUTH_ONLY_PATHS) && user) {
    return redirectWithCookies(new URL("/dashboard", request.url), response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
