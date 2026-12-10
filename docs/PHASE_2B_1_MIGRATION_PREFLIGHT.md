# Business Smart Card — Phase 2B.1 Security & Migration Preflight Report

**Date:** 2026-12-09
**Target Hosted Project Ref:** `yvuluwssvmpsyaxaqlww`
**Stage:** Read-Only Preflight (Stages 1–4 Complete; Zero Remote DB Mutations Executed)

---

## Executive Summary & Safety Verdict

- **Migration Safety Verdict:** **SAFE (Already Applied on Hosted Project `yvuluwssvmpsyaxaqlww`; Zero Destructive SQL).**
  Read-only PostgREST checks against `https://yvuluwssvmpsyaxaqlww.supabase.co` confirmed that all 10 schema tables (`profiles`, `platform_admins`, `organizations`, `organization_memberships`, `departments`, `department_memberships`, `business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`) and the `public_published_cards` view already exist on the hosted database. None of migrations `0001`–`0006` contain destructive SQL (`DROP TABLE`, `TRUNCATE`, or column drops).
- **Critical Re-Execution Warning:** Migrations `0002`–`0005` define `CREATE POLICY ...` without `DROP POLICY IF EXISTS`. Therefore, **do not re-run `0001`–`0006` blindly in the Supabase SQL Editor**; future hardening changes (if authorized) should be delivered cleanly via an additive `202612090007_*.sql` migration.
- **Authorization Gate Status:** **STOPPED PRIOR TO STAGES 5–10.** No `supabase db push`, remote SQL execution, or hosted test user creation/promotion/deletion was performed. Wait for explicit human authorization before executing live tests or remediation migrations.

---

## 1. Initial Source Code Review (Stage 1)

Inspected directly against source code (not solely prior reports):

| Component / Area | Inspected Files | Verification Notes |
| :--- | :--- | :--- |
| **Migrations (`0001`–`0006`)** | `supabase/migrations/202612090001`–`0006*.sql` | Strictly ordered DDL/RLS; canonical naming (`business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`) matches `Database` types. |
| **Supabase Local Config & Seed** | `supabase/config.toml`, `supabase/seed.sql` | `project_id = "business-smart-card"`, Postgres `15`, `/auth/callback` redirect URLs present; `seed.sql` runs `SELECT 1;` with zero hardcoded admin credentials. |
| **Supabase Client Layer** | `src/lib/supabase/{env,server-env,client,server,admin,types}.ts` | `server-env.ts`, `server.ts`, `admin.ts` guard server privileges with `import "server-only"`. Browser client strictly reads publishable key via `env.ts`. |
| **Request Interception** | `src/proxy.ts` | Uses Next.js 16 `export async function proxy(request: NextRequest)` refreshing SSR session cookies, gating `/dashboard`, `/onboarding`, `/admin`, redirecting signed-in users off `/login` & `/signup`, and allowing `/v/*` & `/auth/callback`. |
| **Auth Callback & SSR Guards** | `src/app/auth/callback/route.ts`, `src/app/admin/layout.tsx`, `src/app/dashboard/layout.tsx`, `src/app/onboarding/page.tsx` | `safeNextPath` blocks protocol-relative `//` and `/\` open redirects; SSR layouts redirect unauthenticated users when `isSupabaseProviderEnabled()` is `true`. |
| **Server Actions** | `src/app/actions/{auth,account,org-team,card,admin}.actions.ts` | `"use server"` modules delegate to `getServerServices()`. Admin & card modules do not cover every UI-called method yet (see Finding P1-2). |
| **Server Service Layer** | `src/services/server/{index,session,auth,account,organization,team,card,admin}.supabase.ts` | Uses `getSupabaseServerClient()` / `getSupabasePublicClient()` / `getSupabaseAdminClient()` gated by `import "server-only"`. Several gaps found vs. full Phase 2B readiness (see Section 2). |
| **Browser Adapter** | `src/services/providers/supabase-browser-provider.ts` | Delegates core auth/account/org/card/admin mutations to Server Actions, but spreads `...mockServicesBundle` for uncovered read/admin methods (see Finding P1-2). |
| **Automated Tests** | `src/services/__tests__/{postgres-rls,phase2b-auth-boundaries,architecture-boundaries}.test.ts` | Local Vitest (`10 files, 39 tests`) passes against in-process PGlite and mocked SSR stubs. Hosted Supabase live test coverage does not exist yet. |

---

## 2. Security Preflight Audit (Stage 2)

### 2.1 Migrations, RLS, `SECURITY DEFINER`, Grants & Public View

1. **RLS Enablement Coverage:** Row Level Security is enabled on all 10 tables in `public` (`profiles`, `platform_admins`, `organizations`, `organization_memberships`, `departments`, `department_memberships`, `business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`).
2. **`SECURITY DEFINER` Audit & `search_path` Hardening:**
   - `0002`: `handle_new_user()` (`SET search_path = public, auth`)
   - `0003`: `is_platform_admin(UUID)` (`SET search_path = public`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`)
   - `0004`: `is_org_member`, `get_org_role`, `has_org_role`, `create_organization_with_owner` (all `SET search_path = public`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`)
   - `0005`: `can_read_card`, `can_edit_card`, `is_public_published_card` (all `SET search_path = public`, `REVOKE ALL FROM PUBLIC`; `is_public_published_card` explicitly granted to `anon, authenticated`; `can_read_card` / `can_edit_card` granted only to `authenticated`).
3. **`public.public_published_cards` Deep Inspection (`0006`):**
   - **Publication & Visibility Filter:** Strictly filters `WHERE bc.status = 'published' AND bc.visibility IN ('public', 'unlisted')`. Drafts, unpublished cards, and `private` cards are never returned.
   - **Projected Columns:** `card_id`, `slug`, `template_id`, `template_version`, `visibility`, `account_type`, `name`, `content`, `published_at`. Does **not** expose `owner_user_id`, `organization_id`, `assigned_member_id`, internal notes, or private analytics.
   - **Read-Only & Security Mode:** Uses `WITH (security_invoker = false)` deliberately so `anon` can resolve published public/unlisted cards without broad `SELECT` access on `business_cards`; `DISTINCT ON (bc.id)` makes the view non-updatable, paired with `REVOKE ALL ON public.public_published_cards FROM PUBLIC; GRANT SELECT ON public.public_published_cards TO anon, authenticated;`.
   - **Indexing Behavior:** `src/app/v/[slug]/page.tsx:31` sets `robots: card.visibility === "public" ? { index: true, follow: true } : { index: false, follow: false }`, guaranteeing `noindex, nofollow` on unlisted cards.
4. **Profile & Admin Escalation Protections:**
   - `profiles` has `protect_profile_security_columns()` blocking `authenticated` callers from altering `id` or `account_status`, and lacks `INSERT`/`DELETE` RLS policies for clients.
   - `platform_admins` has only `platform_admins_select_self` (`SELECT` where `user_id = auth.uid()`). No client `INSERT`/`UPDATE`/`DELETE` policies exist.
5. **Organization Membership & Card Ownership Constraints:**
   - `validate_org_membership_mutation()` blocks non-owner promotion to `owner`, blocks self-escalation to `owner`/`admin`, and prevents deleting the `owner` membership row directly.
   - `chk_business_card_ownership` enforces mutually exclusive individual (`owner_user_id IS NOT NULL AND organization_id IS NULL AND assigned_member_id IS NULL`) vs. organization (`owner_user_id IS NULL AND organization_id IS NOT NULL`) ownership. `prevent_arbitrary_card_ownership_transfer()` blocks changing `ownership_type`, `owner_user_id`, or `organization_id` after creation.

### 2.2 Server Action, Service & Client Bundle Security Findings

| Severity | Finding ID | Location | Security / Architecture Risk |
| :--- | :--- | :--- | :--- |
| **P1 (Must Fix Before Live Production)** | **P1-1: Process-Shared Mutable Account State** | `src/services/server/account.supabase.ts:16-35` | `defaultPrefs` and `defaultPrivacy` are stored in module-level `let` variables inside Node SSR memory instead of per-user Postgres columns (`profiles` or settings table). Updating preferences/privacy for User A mutates shared in-memory state seen by User B on the same server instance. |
| **P1 (Must Fix)** | **P1-2: Browser Client Mock Fallback Spread** | `src/services/providers/supabase-browser-provider.ts:9, 64, 88, 107` | Spreads `...mockServicesBundle` (and nested `.team`, `.cards`, `.admin`). Un-proxied admin methods (`listTemplates`, `createTemplate`, `updateTemplate`, `listCategories`, `saveCategory`, `listSubscriptions`, `listPayments`, `refundPayment`, `listNfcOrders`, `updateNfcOrderStatus`, `listCoupons`, `createCoupon`, `toggleCoupon`, `listSupportTickets`, `updateTicketStatus`, `replyToSupportTicket`, `listAuditLogs`) and card helpers (`getById`, `getDraft`, `isSlugAvailable`, `resolveSlug`, `getPublishedBySlug`, `getPublishedCardForOwnerPreview`) run client mock logic instead of server-authorized actions (`requirePlatformAdmin()` / RLS). |
| **P1 (Must Fix)** | **P1-3: `support_admin` Role Mismatch** | `src/services/server/session.supabase.ts:55`, `src/app/admin/layout.tsx:32`, `src/services/server/admin.supabase.ts:10-30` | DB schema & `requirePlatformAdmin()` permit `'super_admin' | 'support_admin'`, whereas `session.supabase.ts` maps `support_admin` -> `"user"` and `admin/layout.tsx` blocks anyone with `platformRole !== "super_admin"`. |
| **P2 (Recommended Hardening)** | **P2-1: Implicit Default Schema Grants for `anon`** | `supabase/migrations/202612090002`–`0005` | Live PostgREST checks with `apikey` publishable key returned `HTTP 200 []` on private tables (`profiles`, `platform_admins`, `business_cards`, `card_drafts`, etc.) because Supabase relies on RLS rather than explicit `REVOKE ALL ON TABLE ... FROM anon`. Adding explicit `REVOKE ALL FROM anon` on private tables provides defense-in-depth. |
| **P2 (Recommended Hardening)** | **P2-2: Missing Cross-Org Foreign Key Validation Triggers** | `supabase/migrations/202612090004` & `0005` | `business_cards.assigned_member_id` (FK to `organization_memberships.id`) does not check that the membership belongs to `business_cards.organization_id`; similarly `department_memberships` does not enforce matching `organization_id` across `departments`, `organization_memberships`, and `department_memberships`. |
| **P2 (Recommended Hardening)** | **P2-3: Slug Rename History & Update Gap** | `src/services/server/card.supabase.ts:250-310` | `saveDraft()` updates `name`, `template_id`, and `visibility`, but does not update `slug` or insert superseded slugs into `card_slug_history`. |
| **P2 (Recommended Hardening)** | **P2-4: Ephemeral Team Invitations** | `src/services/server/team.supabase.ts:66-95, 342-358` | `invite()` constructs an unpersisted `inv_${Date.now()}` DTO and `listInvitations()` returns `[]`; requires an `organization_invitations` table in a later migration for live multi-user invite acceptance. |
| **P2 (Multi-Instance Scaling)** | **P2-5: Process-Local Rate Limiter** | `src/lib/server-only/rate-limit.ts` | Uses an in-memory `Map`; adequate for single-node local testing, but does not share limits across serverless workers in multi-instance production. |
| **P3 (Scope Alignment)** | **P3-1: Admin Sub-Modules Return Demo Aggregates** | `src/services/server/admin.supabase.ts:38-62, 186-279` | After `requirePlatformAdmin()` succeeds, `getMetrics`, `getReports`, `getPlatformSettings`, and billing/NFC/ticket admin tables delegate to `mockAdminService`; `listCards()` returns `[]` cleanly. Client pages under `src/app/admin/{users,payments,coupons,support}/page.tsx` also retain `(demo)` toast copy. |
| **P3 (Scope Alignment)** | **P3-2: Mock Card Sample Seed Fallback** | `src/services/server/card.supabase.ts:9, 576-578` | Imports `mockCardService` strictly for `listSamplePreviewCards()`. Keep clean or move marketing sample DTOs to `@/mocks/marketing` in a cleanup pass. |

---

## 3. Migration Preflight Report (Stage 3)

| Migration File | Tables / Views / Functions | Ordering & FKs | Destructive SQL? | RLS & Indexes | Idempotency Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `202612090001_extensions_and_utilities.sql` | `set_updated_at()` | 1st (no deps) | None | N/A | Uses `CREATE OR REPLACE FUNCTION` (idempotent). |
| `202612090002_profiles_and_auth_trigger.sql` | `profiles`, `protect_profile_security_columns()`, `handle_new_user()`, trigger `on_auth_user_created` | 2nd (refs `auth.users(id) ON DELETE CASCADE`, calls `set_updated_at`) | None | RLS enabled (`profiles_select_own`, `profiles_update_own`); PK index | Tables/triggers idempotent; `CREATE POLICY` lines not wrapped in `DROP POLICY IF EXISTS`. |
| `202612090003_platform_admins.sql` | `platform_admins`, `is_platform_admin(UUID)` | 3rd (refs `auth.users`, updates `profiles` RLS) | None | RLS enabled (`platform_admins_select_self`, `profiles_select_platform_admin`); PK index | `CREATE POLICY` lines not wrapped in `DROP POLICY IF EXISTS`. |
| `202612090004_organizations_and_memberships.sql` | `organizations`, `organization_memberships`, `departments`, `department_memberships`, RBAC helpers, `create_organization_with_owner()`, `validate_org_membership_mutation()` | 4th (refs `auth.users` + `organizations`) | None | RLS enabled on all 4 tables; unique `(organization_id, user_id)` & `(organization_id, lower(name))`; lookup indexes present | `CREATE POLICY` lines not wrapped in `DROP POLICY IF EXISTS`. Missing cross-org consistency trigger on `department_memberships` (P2-2). |
| `202612090005_cards_and_ownership.sql` | `business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`, `can_read_card`, `can_edit_card`, `is_public_published_card`, `prevent_arbitrary_card_ownership_transfer()` | 5th (refs `auth.users`, `organizations`, `organization_memberships`) | None | RLS enabled on all 4 tables; unique slug & `(card_id, version_number)` indexes; public visibility composite index | `CREATE POLICY` lines not wrapped in `DROP POLICY IF EXISTS`. Missing cross-org check trigger on `assigned_member_id` (P2-2). |
| `202612090006_security_hardening_and_views.sql` | `public_published_cards` view + `GRANT SELECT` | 6th (refs `business_cards`, `card_published_snapshots`) | None | View restricts strictly to `status = 'published' AND visibility IN ('public', 'unlisted')` | Fully idempotent (`CREATE OR REPLACE VIEW` + `REVOKE/GRANT`). |

### Backup & Recovery Strategy Before Any Future DB Changes
1. Prior to applying any future additive migration (`202612090007_*`), export a logical backup (`pg_dump --schema=public`) or trigger a Supabase Dashboard backup checkpoint on project `yvuluwssvmpsyaxaqlww`.
2. Never edit or delete already-applied `0001`–`0006` migrations in place once live on hosted Postgres; add forward-only additive migrations (`0007_*`, etc.) with explicit `DROP POLICY IF EXISTS` / `REVOKE ALL FROM anon` guards.

---

## 4. Hosted Supabase Connection Validation (Stage 4 — Read-Only)

All checks executed without printing or logging any secret values:

- **Target Project Reference:** `yvuluwssvmpsyaxaqlww` (matches `NEXT_PUBLIC_SUPABASE_URL`)
- **Environment Variable Presence & Format:**
  - `NEXT_PUBLIC_SUPABASE_URL`: configured (`true`)
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: configured (`true`, prefix `sb_publishable`)
  - `SUPABASE_SECRET_KEY`: configured (`true`, prefix `sb_secret_`, server-only via `src/lib/supabase/server-env.ts`)
  - `NEXT_PUBLIC_SERVICE_PROVIDER`: `supabase`
  - `.env.local` excluded from Git via `.gitignore:34` (`.env*`, `!.env.example`)
- **Built Client Bundle Scan (`.next/static/`):** `CLIENT_BUNDLE_SECRET_HITS: 0` (zero `sb_secret_` or `SUPABASE_SECRET_KEY` strings present in client assets).
- **Safe Hosted HTTP GET Connectivity (Publishable Key Only, Zero Mutations):**
  - `GET /auth/v1/health`: `HTTP 200`
  - `GET /rest/v1/public_published_cards?select=card_id,slug&limit=1`: `HTTP 200 []`
  - `GET /rest/v1/{profiles,platform_admins,organizations,organization_memberships,departments,department_memberships,business_cards,card_drafts,card_published_snapshots,card_slug_history}?limit=1`: all returned `HTTP 200 []` (confirming schema deployment and active anonymous RLS isolation).
- **Local Verification Baseline Executed in This Session:**
  - `npm run typecheck`: Passed (`0` errors)
  - `npm run test`: Passed (`10` test files, `39` tests including PGlite RLS and architecture boundary suites)

---

## Authorization Gate — Required Human Decision Before Stages 5–10

Per strict Phase 2B.1 rules, execution paused here before any live database writes or test-user creation. Please authorize whether to proceed with:

1. **(Optional Pre-Live Fix Pass):** Resolve **P1-1** (persist `account.supabase.ts` preferences/privacy per user in DB or scoped cookies), **P1-2** (replace remaining client mock spreads in `supabase-browser-provider.ts` / wire missing Server Actions), **P1-3** (align `support_admin` handling cleanly), and add an additive **`202612090007_rls_and_cross_org_hardening.sql`** migration (`REVOKE ALL FROM anon` on private tables + cross-org triggers for `assigned_member_id` & `department_memberships`), **and/or**
2. **Live Hosted Verification Suite (Stages 5–10):** Create dedicated disposable test accounts (`User A`, `User B`, `Organization A`, `Organization B`, and disposable test cards/platform-admin smoke user), execute end-to-end Auth, Multi-Tenant RLS, Public Card (`public` / `unlisted` / `private` / `draft`), and Admin security tests against `yvuluwssvmpsyaxaqlww`, run full `typecheck` / `lint` / `test` / `build` / `test:e2e`, clean up test fixtures cleanly, and finalize `docs/PHASE_2B_1_LIVE_SUPABASE_VERIFICATION_REPORT.md`.
