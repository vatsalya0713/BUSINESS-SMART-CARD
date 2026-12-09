# Business Smart Card — Phase 2B Implementation Report

**Date:** 2026-12-09
**Scope:** Real Supabase PostgreSQL Backend Foundations, Authentication, Profiles, Multi-Tenancy, Platform Admin Security, Row Level Security (RLS), and Client/Server Architecture Separation.

---

## 1. Initial Repository Audit (Summarized from `docs/PHASE_2B_INITIAL_AUDIT.md`)

Prior to implementation, inspecting `src/services/`, `src/app/`, `src/lib/`, `package.json`, `.env.example`, and `node_modules/next/dist/docs/` identified:
- Both Server Components and `"use client"` modules imported `@/services`, which would leak `server-only` Supabase SSR/`SUPABASE_SECRET_KEY` code into client bundles unless strictly split.
- No `proxy.ts` (Next.js 16 convention), no `@supabase/supabase-js`/`@supabase/ssr`, and no `supabase/migrations/` existed.
- `TeamRole` lacked `"editor"` and `"viewer"` roles required by Phase 2B multi-tenant RBAC.
- Local demo `.env.local` already held `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `NEXT_PUBLIC_SITE_URL`, while `.gitignore` excluded `.env*`.

---

## 2. Architecture Corrections Applied

1. **Client/Server Provider Separation (Section 2A):**
   - `src/services/index.ts` remains 100% client-safe (`mockServicesBundle` in `"mock"` mode or `supabaseBrowserServicesBundle` dynamically delegating to `"use server"` actions under `src/app/actions/`).
   - Server Components, Server Actions, and Route Handlers resolve `getServerServices()` from `src/services/server/index.ts` (`import "server-only";`).
   - Enforced automatically via `src/services/__tests__/architecture-boundaries.test.ts`.
2. **Canonical Database Naming (Section 2B):** Used strictly `business_cards`, `card_drafts`, `card_published_snapshots`, and `card_slug_history` across all migrations, TS `Database` types, and service queries.
3. **Key Conventions (Section 2C):** Uses `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (client/SSR), and server-only `SUPABASE_SECRET_KEY` (`src/lib/supabase/server-env.ts` guarded with `import "server-only"`). Zero secrets exposed in browser code or logs.
4. **Public Visibility Discipline (Section 2D):** Public card access (`public_published_cards` view, RLS helper `is_public_published_card()`, and `mockCardService`) strictly requires `status = 'published' AND visibility IN ('public', 'unlisted')` — never generic `visibility != 'private'`.

---

## 3. Supabase Configuration & Proxy

- Installed `@supabase/supabase-js`, `@supabase/ssr`, `server-only`, and dev-only `@electric-sql/pglite` for real PostgreSQL RLS test execution.
- Created `src/lib/supabase/env.ts` (public env validator + `NEXT_PUBLIC_SERVICE_PROVIDER`), `src/lib/supabase/server-env.ts` (server-only secret key validator), `src/lib/supabase/types.ts` (typed `Database` schema), `src/lib/supabase/client.ts` (browser client), `src/lib/supabase/server.ts` (cookie SSR client), `src/lib/supabase/admin.ts` (privileged server-only client).
- Implemented `src/proxy.ts` using Next.js 16 `export async function proxy(request: NextRequest)` to refresh Supabase cookies, gate `/dashboard/*`, `/onboarding`, `/admin/*` -> `/login?redirectTo=...`, redirect signed-in users off `/login` & `/signup`, and preserve public `/v/*`, marketing pages, and `/auth/callback` when `"supabase"` mode is active (while passing mock demo mode cleanly when `"mock"`).

---

## 4. Environment Variables

Documented in `.env.example` (`.env.local` remains gitignored via `.gitignore`):
- `NEXT_PUBLIC_SERVICE_PROVIDER` (`"mock"` or `"supabase"`, defaults cleanly to `"mock"`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only secret)
- `NEXT_PUBLIC_SITE_URL`

---

## 5. Authentication Implementation

- Implemented `supabaseServerAuthService` (`src/services/server/auth.supabase.ts`), `supabaseServerSessionService` (`src/services/server/session.supabase.ts`), `src/app/auth/callback/route.ts` (PKCE code exchange with open-redirect guard), and rate limiting (`src/lib/server-only/rate-limit.ts`).
- Wired Server Actions in `src/app/actions/auth.actions.ts`, Google OAuth initiation in `src/features/auth/auth-ui.tsx`, resend verification in `src/app/(auth)/verify-email/page.tsx`, real sign-out in `src/components/layout/app-sidebar.tsx`, and SSR redirect gating in `src/app/dashboard/layout.tsx` & `src/app/onboarding/page.tsx`.
- Identity is resolved exclusively from `supabase.auth.getUser()` on the server — client-provided user IDs are never trusted.

---

## 6. Profile Implementation

- Table `public.profiles` (`id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`) auto-created safely on `auth.users` signup via `handle_new_user()` `SECURITY DEFINER` trigger with `ON CONFLICT (id) DO NOTHING`.
- Trigger `protect_profile_security_columns()` prevents authenticated self-modification of `id` or `account_status`.
- `supabaseServerAccountService` (`src/services/server/account.supabase.ts`) permits updating only allowed personal profile columns (`full_name`, `email`, `country`, `language`, `avatar_url`).

---

## 7. Organization Architecture

- Multi-tenant schema (`202612090004_organizations_and_memberships.sql`): `organizations`, `organization_memberships`, `departments`, `department_memberships`.
- Atomic organization creation via `create_organization_with_owner(...)` RPC.
- Active organization selection (`bsc_active_org` HTTP-only cookie) is validated against the caller's verified `organization_memberships` inside `supabaseServerSessionService.getCurrentContext()`.

---

## 8. Role & Permission Model

- `TeamRole` supports `"owner" | "admin" | "manager" | "editor" | "viewer" | "employee"`.
- Organization-scoped RBAC enforced in PostgreSQL RLS + triggers + server services:
  - **owner / admin:** Full org settings & membership management (trigger blocks self-promotion to `owner` and protects `owner` row deletion).
  - **manager:** Can manage departments + org cards.
  - **editor:** Can create/edit `business_cards` and `card_drafts`; denied membership/org admin writes.
  - **viewer:** Read-only across authorized organization rows; denied writes.
  - **platform_admins (`super_admin`, `support_admin`):** Separate isolated table verified server-side by `is_platform_admin()` and `requirePlatformAdmin()` (`src/services/server/admin.supabase.ts`). No client self-promotion policy exists.

---

## 9. Database Migrations

Sequential migrations in `supabase/migrations/`:
1. `202612090001_extensions_and_utilities.sql` — `set_updated_at()` trigger helper.
2. `202612090002_profiles_and_auth_trigger.sql` — `profiles`, `handle_new_user()`, `protect_profile_security_columns()`, RLS.
3. `202612090003_platform_admins.sql` — `platform_admins`, `is_platform_admin()`, RLS.
4. `202612090004_organizations_and_memberships.sql` — `organizations`, `organization_memberships`, `departments`, `department_memberships`, non-recursive helpers (`is_org_member`, `get_org_role`, `has_org_role`), `create_organization_with_owner()`, RLS.
5. `202612090005_cards_and_ownership.sql` — Canonical `business_cards` (`chk_business_card_ownership`, `prevent_arbitrary_card_ownership_transfer`), `card_drafts`, `card_published_snapshots`, `card_slug_history`, RLS.
6. `202612090006_security_hardening_and_views.sql` — `public_published_cards` public-safe projection view (`status = 'published' AND visibility IN ('public', 'unlisted')`).

Supporting config: `supabase/config.toml`, `supabase/seed.sql` (no hardcoded admin password).

---

## 10. RLS Policies Summary

- RLS verified enabled on all 10 tables via `pg_class.relrowsecurity` assertion.
- Users cannot read unrelated `profiles` or insert into `platform_admins`.
- Non-members receive 0 rows on foreign `organizations`, `departments`, `business_cards`, and `card_drafts`.
- Anonymous visitors cannot query `card_drafts` or private `business_cards` columns and see only `published` + `public`/`unlisted` snapshots via `public_published_cards`.

---

## 11. Security & Database Test Results

Executed using Vitest + real in-process PostgreSQL (`@electric-sql/pglite`) executing all 6 verbatim migration files (`src/services/__tests__/postgres-rls.test.ts`), alongside `phase2b-auth-boundaries.test.ts` and `architecture-boundaries.test.ts`:
- Real Postgres RLS suite: **5/5 tests passed** (RLS enablement on all tables, profile trigger & column lock, platform_admin non-promotion, multi-org RBAC owner/admin/editor/viewer & cross-tenant isolation, card ownership check constraints & public visibility).
- Auth/Proxy/Admin guard suite: **6/6 tests passed** (safe env failure on missing keys, mock pass-through, Supabase proxy redirects, sliding-window rate limit, non-admin rejection & verified admin authorization in `supabaseServerAdminService`).
- Architecture boundaries suite: **3/3 tests passed** (zero mock imports in UI, zero `server-only`/`SUPABASE_SECRET_KEY`/`@/services/server` references in client code or shared client entry points).

---

## 12. Service Integration & Implementation Status Matrix

| Capability | Status | Notes |
| :--- | :--- | :--- |
| Supabase clients (`env`, `client`, `server`, `admin`), `proxy.ts`, `/auth/callback` | **Implemented and verified** | Compiled & unit-tested; server/client separation enforced by tests |
| PostgreSQL migrations (`0001`–`0006`) & RLS policies | **Implemented and verified (PGlite PG)** | Verified end-to-end on real PGlite PostgreSQL; not yet pushed to remote Supabase cloud DB |
| Auth flows, Sessions, Profiles, `platform_admins`, Orgs/RBAC, Cards CRUD/Drafts/Snapshots | **Implemented, tested in unit/RLS suite (not yet live-tested against hosted Supabase)** | Code uses real `@supabase/ssr`; live round-trip awaits pushing migrations to remote Supabase project |
| Templates catalog | **Implemented & Verified (Static/Mock Registry)** | 16 trusted client renderers + metadata registry |
| Leads, Contacts, QR, Analytics, Notifications | **Mock only** | Deferred beyond Phase 2B per Phase 2B boundaries (live analytics pipeline in Phase 3) |
| Live Payments (Razorpay/Stripe), NFC orders, Custom DNS, AI Assistant | **Not implemented** | Out of scope for Phase 2B (Section 15) |

---

## 13. Files Created & Modified

- **Created:** `.env.example` (updated), `src/proxy.ts`, `src/lib/supabase/{env,server-env,types,client,server,admin}.ts`, `src/lib/server-only/rate-limit.ts`, `src/app/auth/callback/route.ts`, `src/app/actions/{auth,account,org-team,card,admin}.actions.ts`, `src/services/server/{index,session.supabase,auth.supabase,account.supabase,organization.supabase,team.supabase,card.supabase,admin.supabase}.ts`, `src/services/providers/supabase-browser-provider.ts`, `supabase/migrations/202612090001..0006*.sql`, `supabase/{config.toml,seed.sql}`, `src/services/__tests__/{postgres-rls,phase2b-auth-boundaries}.test.ts`, `docs/{PHASE_2B_INITIAL_AUDIT,PHASE_2B_IMPLEMENTATION_REPORT}.md`.
- **Modified:** `package.json`, `package-lock.json`, `src/types/domain.ts`, `src/lib/validations/team.schema.ts`, `src/features/team/team-members-client.tsx`, `src/services/index.ts`, `src/services/providers/mock-provider.ts`, `src/services/mock/{card,admin}.mock.ts`, `src/features/auth/auth-ui.tsx`, `src/app/(auth)/verify-email/page.tsx`, `src/components/layout/app-sidebar.tsx`, Server Component pages under `src/app/{admin,dashboard,onboarding,v,(marketing)}/**`, and `src/services/__tests__/architecture-boundaries.test.ts`.

---

## 14–19. Executed Commands & Verification Results

- `npm run test` (`vitest run`): **Passed — 10 test files passed (10/10), 39 tests passed (39/39)**.
- `npm run typecheck` (`next typegen && tsc --noEmit`): **Passed — 0 TypeScript errors**.
- `npm run lint` (`eslint`): **Passed — 0 errors, 0 warnings**.
- `npm run build` (`next build`): **Passed — 75/75 static/SSG pages generated + `ƒ Proxy (Middleware)` active**.
- `npm run test:e2e` (`playwright test`): **Passed — 10/10 E2E tests passed** (executed under default `mock` provider mode).

---

## 20. Known Limitations & 21. Remaining Work

- Migrations have been validated on an in-process PostgreSQL instance (`@electric-sql/pglite`), **not yet pushed** to the remote Supabase cloud project (`yvuluwssvmpsyaxaqlww.supabase.co`), because local Docker daemon is absent and remote DB mutation was not executed without explicit push authorization.
- SSR pages still compile cleanly with `NEXT_PUBLIC_SERVICE_PROVIDER=mock`; E2E flows with a live signed-in Supabase user must be run once migrations are applied to the target Supabase project and `NEXT_PUBLIC_SERVICE_PROVIDER=supabase` is enabled.
- Leads persistence, live analytics events, signed Supabase Storage uploads, and Razorpay billing remain queued for their designated future phases.

---

## 22. Exact Steps Required to Connect Your Real Supabase Project

1. Authenticate & link Supabase CLI (or open Supabase SQL Editor on project `yvuluwssvmpsyaxaqlww`):
   ```bash
   supabase login
   supabase link --project-ref yvuluwssvmpsyaxaqlww
   supabase db push
   ```
   *(Or apply `supabase/migrations/202612090001` through `202612090006` in order in the Supabase Dashboard SQL Editor.)*
2. Configure OAuth / Auth URLs in Supabase Dashboard -> **Authentication -> URL Configuration**:
   - Site URL: `http://localhost:3000` (or production URL)
   - Redirect URLs: `http://localhost:3000/auth/callback` and `http://127.0.0.1:3000/auth/callback`
3. Update `.env.local` provider toggle:
   ```env
   NEXT_PUBLIC_SERVICE_PROVIDER=supabase
   ```
4. Sign up a first user via `/signup`, verify email, and optionally promote that user UUID cleanly in SQL:
   ```sql
   INSERT INTO public.platform_admins (user_id, role)
   VALUES ('<YOUR_AUTH_USER_UUID>', 'super_admin');
   ```
5. Restart `npm run dev` or rebuild (`npm run build && npm run start`).
