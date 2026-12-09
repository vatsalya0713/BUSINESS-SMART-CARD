# Business Smart Card — Phase 2B Initial Repository & Security Audit

**Date:** 2026-12-09
**Scope:** Pre-implementation audit prior to Phase 2B (Supabase SSR backend, Auth, Profiles, Multi-Tenancy, Platform Admin Security, PostgreSQL RLS, and Card Ownership Schema).

---

## 1. Existing Service Architecture

The repository implements a 19-key modular service contract architecture under `src/services/`:
- **Contracts:** `src/services/contracts/*.contract.ts` (re-exported via `src/services/contracts/index.ts` and backward-compatible `src/services/contracts.ts`) covering `cards`, `templates`, `enquiries`, `session`, `auth`, `organizations`, `team`, `leads`, `contacts`, `analytics`, `billing`, `qr`, `admin`, `account`, `notifications`, `domains`, `integrations`, `media`, and `support`.
- **Errors & Envelopes:** `src/services/errors.ts` defines `ServiceErrorCode`, `ServiceResult<T>`, `PaginatedResult<T>`, `AppServiceError`, `okResult`, and `errResult`.
- **Mocks:** `src/services/mock/*.mock.ts` provides stateful in-memory implementations validated by centralized Zod schemas under `src/lib/validations/*.schema.ts`.

## 2. Existing Provider Selection Mechanism

- `src/services/providers/mock-provider.ts` defines `export type ServiceProvider = "mock" | "supabase"` and exports `mockServicesBundle`.
- `src/services/index.ts` hardcodes `export const ACTIVE_SERVICE_PROVIDER: ServiceProvider = "mock"` and exports `services: ServiceRegistry = mockServicesBundle`.
- **Gap:** There is no runtime provider selector (`NEXT_PUBLIC_SERVICE_PROVIDER`) and no Supabase provider module.

## 3. Client/Server Dependency Boundaries

- **Finding (Critical Architecture Issue A):** Currently, **both** Next.js Server Components (`src/app/dashboard/**`, `src/app/admin/**`, `src/app/v/[slug]/page.tsx`) **and** `"use client"` components (`src/features/**`, `src/app/(auth)/**`, `src/app/dashboard/{domains,integrations,settings}/page.tsx`, `src/app/admin/{settings,templates,reports,...}/page.tsx`) import `services` from `@/services`.
- **Implication:** If `src/services/index.ts` statically imports server-only Supabase SSR (`cookies()`) or `SUPABASE_SECRET_KEY` admin modules, client bundles will fail to build or leak server-only dependencies.
- **Required Fix:** Keep `@/services` strictly client-safe (browser Supabase client + Server Actions / Route Handlers when in Supabase mode) and create a dedicated `src/services/server/index.ts` guarded by `import "server-only";` for Server Components, Server Actions, and Route Handlers.
- `src/lib/server-only/auth-boundary.ts` already uses `import "server-only";` cleanly and is enforced by `src/services/__tests__/architecture-boundaries.test.ts`.

## 4. Current Authentication Implementation

- All auth routes (`src/app/(auth)/{login,signup,forgot-password,reset-password,verify-email}/page.tsx`) and onboarding (`src/features/onboarding/onboarding-wizard.tsx`) call `@/services` (`mockAuthService`).
- `GoogleAuthButton` in `src/features/auth/auth-ui.tsx` shows an informational toast preview only.
- `AppSidebar` footer `"Sign out"` button (`src/components/layout/app-sidebar.tsx:164`) renders `<Link href="/login">` instead of executing a real sign-out mutation and cache refresh.
- `mockSessionService` returns hardcoded `DEMO_USER` unless `signOut()` was called in memory; no cookies, JWTs, or middleware/proxy enforcement exist.

## 5. Existing Database-Related Code

- Zero SQL migrations (`supabase/` directory does not exist).
- `@supabase/supabase-js` and `@supabase/ssr` are not yet installed in `package.json`.
- Note on naming alignment: Phase 2B planning docs used names like `cards` and `published_card_snapshots`; per Section 2B mandatory corrections, real schema migrations must use canonical names: `business_cards`, `card_drafts`, `card_published_snapshots`, and `card_slug_history`.
- No `proxy.ts` or `middleware.ts` exists at project root or `src/`. Next.js 16.5.1 uses `src/proxy.ts` (`export async function proxy(request: NextRequest)`).

## 6. Existing Environment Variable Conventions

- `.gitignore` excludes `.env*` while keeping `!.env.example`.
- `.env.example` documents `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `NEXT_PUBLIC_SITE_URL`.
- `.env.local` exists locally with those four variable keys configured (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`). No credentials were logged or committed.
- Note: `NEXT_PUBLIC_SERVICE_PROVIDER` should be added to `.env.example` (default `"mock"` for demo mode unless `"supabase"` is explicitly enabled) so local demo runs and real Supabase mode can both operate deterministically without silent privileged fallbacks.

## 7. Existing Routes Requiring Authentication

- Workspace & onboarding routes:
  - `/onboarding`
  - `/dashboard`, `/dashboard/cards`, `/dashboard/cards/create`, `/dashboard/cards/[cardId]`, `/dashboard/cards/[cardId]/edit`, `/dashboard/cards/[cardId]/advanced-editor`
  - `/dashboard/templates`, `/dashboard/leads`, `/dashboard/contacts`, `/dashboard/analytics`, `/dashboard/qr`
  - `/dashboard/team`, `/dashboard/team/members`, `/dashboard/team/invitations`
  - `/dashboard/domains`, `/dashboard/integrations`, `/dashboard/billing`, `/dashboard/settings`
- Public exemptions:
  - `/`, `/features`, `/templates`, `/templates/[slug]`, `/pricing`, `/about`, `/contact`, `/faq`, `/privacy`, `/terms`
  - `/v/[slug]` (must strictly permit `status = 'published' AND visibility IN ('public', 'unlisted')` — NEVER `visibility != 'private'`)
  - `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback` (Supabase OAuth / email verification PKCE code exchange)

## 8. Existing Admin Routes

- All 14 administrative routes under `/admin`:
  - `/admin`, `/admin/users`, `/admin/organizations`, `/admin/cards`, `/admin/templates`, `/admin/categories`, `/admin/subscriptions`, `/admin/payments`, `/admin/nfc-orders`, `/admin/coupons`, `/admin/reports`, `/admin/support`, `/admin/audit-logs`, `/admin/settings`.
- Currently protected by zero server-side checks; `src/app/admin/layout.tsx` renders unconditionally. In `"supabase"` mode, both `proxy.ts`, `AdminLayout`, and every admin Server Action / service method must require verified `platform_admins` membership.

## 9. Existing Tests and Test Coverage

- **Vitest (`vitest.config.mts`):** 8 files, 28 tests passing (`ui-interactions.test.tsx`, `registry.test.ts`, `format-validation.test.ts`, `safe-url.test.ts`, `vcard.test.ts`, `phase2a-security.test.ts`, `architecture-boundaries.test.ts`, `phase2a-services.test.ts`).
- **Playwright (`e2e/`):** 2 specs, 10 E2E tests passing (`critical-flows.spec.ts`, `live-full-qa.spec.ts`) covering all marketing, auth, onboarding, dashboard, editor, and admin routes in mock mode.
- **Database/RLS Test Coverage:** Currently 0% (no SQL migrations, no Postgres RLS execution tests, no cross-tenant DB tests). Note that neither Docker nor standalone `psql` CLI is installed locally, while Supabase CLI binary exists at `/opt/homebrew/bin/supabase`. An in-process real PostgreSQL engine (`@electric-sql/pglite`) can execute verbatim `.sql` migrations and real PostgreSQL RLS policy checks (`SET LOCAL ROLE`, `auth.uid()` simulation) reliably in CI/Vitest.

## 10. Architectural Blockers Identified Before Phase 2B Implementation

1. **P0 — Shared `services` Import Mixing Server & Client:** Must split server-only Supabase services (`src/services/server/`) from client-safe browser/action wrappers (`@/services`) before importing Supabase SSR or `SUPABASE_SECRET_KEY`.
2. **P0 — Missing `proxy.ts` & Route Protection:** Next.js 16 requires `src/proxy.ts` to refresh Supabase SSR cookies cleanly without breaking public `/v/[slug]` or mock demo routes.
3. **P0 — Missing Versioned Migrations & RLS Policies:** Need sequential migrations creating `profiles`, `platform_admins`, `organizations`, `organization_memberships`, `departments`, `department_memberships`, `business_cards`, `card_drafts`, `card_published_snapshots`, and `card_slug_history` with strict PostgreSQL RLS and `SECURITY DEFINER` helpers (`SET search_path = public, auth`).
4. **P1 — Role Alignment Across Multi-Tenancy:** Existing `TeamRole` has `"owner" | "admin" | "manager" | "employee"`. Phase 2B requires `"owner" | "admin" | "manager" | "editor" | "viewer" | "employee"`; we must expand `TeamRole` & Zod `teamRoleSchema` cleanly while preserving navigation filter compatibility (`src/config/navigation.ts`).
