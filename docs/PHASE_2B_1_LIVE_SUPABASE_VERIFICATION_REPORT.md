# Business Smart Card — Phase 2B.1 Live Supabase Verification Report

**Date:** 2026-12-09
**Hosted Project Ref:** `yvuluwssvmpsyaxaqlww`
**Current Status:** **Preflight Complete (Sections 1–4 Verified Read-Only) — Awaiting Explicit Human Authorization for Live Hosted Tests (Sections 5–12)**

> **Detailed Preflight Evidence:** See [`docs/PHASE_2B_1_MIGRATION_PREFLIGHT.md`](./PHASE_2B_1_MIGRATION_PREFLIGHT.md).

---

## Feature & Verification Status Matrix (Strict Classification)

| Feature / Area | Verification Status | Evidence Scope |
| :--- | :--- | :--- |
| Supabase SSR/Browser/Admin Clients, Env Validators & `src/proxy.ts` | **Implemented but not verified** *(live)* / **Verified only with mocks** *(unit)* | Unit-tested in `phase2b-auth-boundaries.test.ts` (`6/6` passed) & `.next/static/` zero-secret scan; live hosted session refresh awaits Section 5 authorization. |
| Hosted Project URL, Keys & Connectivity (`/auth/v1/health`, `/rest/v1/*`) | **Verified against hosted Supabase** *(read-only)* | HTTP `200` on `/auth/v1/health`, `public_published_cards`, and all 10 tables via publishable `apikey` with `[]` anonymous output. |
| PostgreSQL Schema & RLS (`0001`–`0006`) | **Verified only with PGlite** *(RLS behavior)* / **Schema presence verified read-only on hosted Supabase** | `postgres-rls.test.ts` (`5/5` passed on PGlite); hosted cross-tenant write/read isolation awaits Section 6 authorization. |
| Auth Flows (Signup, Verify, Login, Logout, Refresh, Reset, OAuth, `/auth/callback`) | **Implemented but not verified** | Real `@supabase/ssr` Server Actions & callback implemented; live hosted smoke tests await Section 5 authorization. |
| Profiles (`handle_new_user`, column protection, account updates) | **Verified only with PGlite** | PGlite verified trigger & `account_status` protection; live hosted tests + P1-1 fix await authorization. |
| Organizations & Multi-Tenant RBAC (`owner`/`admin`/`manager`/`editor`/`viewer`) | **Verified only with PGlite** | PGlite verified cross-org isolation & role checks; hosted Supabase live tests await Section 6 authorization. |
| Platform Admin Authorization & `/admin/*` UI | **Verified only with mocks** | `requirePlatformAdmin()` unit-tested with mocks; P1-2 client mock fallback & P1-3 `support_admin` mismatch documented in Preflight. |
| Business Cards CRUD, Drafts, Snapshots, Public View (`public`/`unlisted`/`private`) | **Verified only with PGlite** | PGlite verified ownership & `public_published_cards` visibility; hosted tests & P2-3 slug history await authorization. |
| Leads, Contacts, QR, Analytics, Notifications | **Verified only with mocks** | Out of scope for Phase 2B Supabase persistence (mock provider preserved). |
| Billing Payments (Razorpay/Stripe), NFC Fulfillment, Custom DNS, AI Assistant | **Not implemented** | Out of scope for Phase 2B/2B.1; billing UI operates strictly in mock display mode. |

---

## 1. Security Preflight Summary

Completed read-only across all 6 migrations, `public_published_cards`, `src/proxy.ts`, Server Actions (`src/app/actions/*.ts`), `src/app/auth/callback/route.ts`, `src/app/admin/layout.tsx`, and `src/services/server/*.ts`:
- RLS enabled on all 10 tables; all `SECURITY DEFINER` helpers pin `search_path` and revoke `PUBLIC` execute privileges.
- `public_published_cards` restricts strictly to `bc.status = 'published' AND bc.visibility IN ('public', 'unlisted')` and exposes zero internal IDs (`owner_user_id`, `organization_id`, `assigned_member_id`) or drafts/private cards.
- **Identified P1/P2 Gaps (Recorded in Section 13 & Preflight Report):** P1-1 shared in-memory `account.supabase.ts` preferences/privacy state, P1-2 mock fallback spreads in `supabase-browser-provider.ts` covering un-proxied admin & card read helpers, P1-3 `support_admin` role mismatch, P2-1 missing explicit `REVOKE ALL ... FROM anon` on private tables, P2-2 missing cross-org FK validation triggers, P2-3 missing `card_slug_history` write path on slug rename.

## 2. Migration Review Summary

- Chronological ordering (`202612090001`–`202612090006`) verified; zero duplicate tables; canonical names enforced (`business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`); zero destructive SQL.
- **Safety Verdict:** **SAFE** (schema verified present on hosted `yvuluwssvmpsyaxaqlww` via read-only PostgREST checks; do not re-run `0001`–`0006` raw because `CREATE POLICY` lacks `DROP POLICY IF EXISTS`).

## 3. Hosted Supabase Connectivity

- Verified read-only via `.env.local` inspection (no secret values printed):
  - Project ref matches `yvuluwssvmpsyaxaqlww`.
  - Publishable key (`sb_publishable*`) and server-only `SUPABASE_SECRET_KEY` (`sb_secret_*`) present; `NEXT_PUBLIC_SERVICE_PROVIDER=supabase`.
  - Built client assets `.next/static/` scan returned `CLIENT_BUNDLE_SECRET_HITS: 0`.
  - Safe hosted HTTP GET checks with publishable `apikey` only: `/auth/v1/health` -> `200`; `/rest/v1/public_published_cards` -> `200 []`; all 10 private/tenant tables -> `200 []`.

## 4. Actual Migration Status

- All 10 tables and `public_published_cards` view exist on hosted project `yvuluwssvmpsyaxaqlww` (consistent with prior manual SQL execution reported by user).
- Supabase CLI `supabase migration list` / remote SQL mutation was **not executed** per preflight read-only constraint.

## 5. Authentication Smoke Test Results
- **PENDING HUMAN AUTHORIZATION** — No hosted test accounts created yet.

## 6. Profile Test Results
- **PGlite Verified Only (`postgres-rls.test.ts`); Hosted Tests PENDING HUMAN AUTHORIZATION.**

## 7. Organization Test Results
- **PGlite Verified Only (`postgres-rls.test.ts`); Hosted Tests PENDING HUMAN AUTHORIZATION.**

## 8. Cross-Tenant Isolation Results
- **PGlite Verified Only (`postgres-rls.test.ts`); Hosted Tests PENDING HUMAN AUTHORIZATION.**

## 9. Platform Admin Results
- **Mock/PGlite Verified Only (`phase2b-auth-boundaries.test.ts`, `postgres-rls.test.ts`); Hosted Tests PENDING HUMAN AUTHORIZATION.**

## 10. Public Card Security Results
- **PGlite Verified Only (`postgres-rls.test.ts`) + Static code review (`/v/[slug]/page.tsx` unlisted `noindex`); Hosted Tests PENDING HUMAN AUTHORIZATION.**

## 11. Admin Authorization Results
- **Mock Unit Test Only (`phase2b-auth-boundaries.test.ts`); Hosted Route & Server Action Tests PENDING HUMAN AUTHORIZATION.**

## 12. Regression Test Results

Executed locally during preflight:
- `npm run typecheck` (`next typegen && tsc --noEmit`): **Passed (`0` errors)**
- `npm run test` (`vitest run`): **Passed (`10/10` files, `39/39` tests)** — covers PGlite RLS, Phase 2A/2B unit & architecture boundaries, and UI component tests in mock mode.
- `npm run lint`, `npm run build`, `npm run test:e2e`, and hosted Supabase integration suite: **PENDING HUMAN AUTHORIZATION** (to run alongside live verification).

## 13. Remaining Security Risks

1. **P1-1 (`account.supabase.ts:16-35`):** Shared module-level `let defaultPrefs` / `defaultPrivacy` in SSR runtime rather than per-user DB persistence.
2. **P1-2 (`supabase-browser-provider.ts:9,64,88,107`):** Spreads `...mockServicesBundle` across un-proxied admin & card/team read helpers in browser client bundle.
3. **P1-3 (`session.supabase.ts:55` vs `admin.supabase.ts:10-30` vs `admin/layout.tsx:32`):** Inconsistent handling of `support_admin` vs `super_admin`.
4. **P2-1 (`0002`–`0005`):** Missing explicit `REVOKE ALL ON TABLE ... FROM anon;` on private tables.
5. **P2-2 (`0004`, `0005`):** Missing cross-organization validation triggers on `business_cards.assigned_member_id` and `department_memberships`.
6. **P2-3 (`card.supabase.ts`):** Missing slug update + `card_slug_history` insertion path.
7. **P2-4 (`team.supabase.ts`):** Invitations are ephemeral (`inv_${Date.now()}`) without an `organization_invitations` table.
8. **P2-5 (`rate-limit.ts`):** In-memory `Map` limiter resets per serverless worker.

## 14. Files Modified

- Created `docs/PHASE_2B_1_MIGRATION_PREFLIGHT.md` (read-only documentation)
- Created `docs/PHASE_2B_1_LIVE_SUPABASE_VERIFICATION_REPORT.md` (initial preflight report)
- **Zero source code, migration, or `.env*` files were modified.**

## 15. Commands Executed (Preflight Turn)

- `ls -la "src/app/actions" && test -d .next/static && echo "STATIC_DIR_EXISTS" || echo "NO_STATIC_DIR"` — verified server action files & static directory presence.
- Read-only Node script scanning `.next/static` for `sb_secret_` / `SUPABASE_SECRET_KEY` -> `CLIENT_BUNDLE_SECRET_HITS: 0`.
- Read-only Node script inspecting `.env.local` variable presence & prefix without printing secret values (`PROJECT_REF: yvuluwssvmpsyaxaqlww`, `PROVIDER: supabase`).
- Read-only Node `fetch` GET probes against hosted Supabase (`/auth/v1/health`, `public_published_cards`, and 10 schema tables) -> all `HTTP 200`.
- `npm run typecheck` -> Passed (`0` errors).
- `npm run test` -> Passed (`10/10` test files, `39/39` tests).

## 16. Exact Next Action

**Awaiting explicit human authorization** to:
1. Decide whether to fix **P1-1 / P1-2 / P1-3** locally and prepare/apply an additive **`202612090007_rls_and_cross_org_hardening.sql`** migration (`REVOKE ALL FROM anon` + cross-org FK triggers), and
2. Authorize running Stages 5–10 against hosted project `yvuluwssvmpsyaxaqlww` using disposable test accounts (`User A`, `User B`, `Org A`, `Org B`, disposable test cards & admin test user) with cleanup afterward, followed by full `typecheck`, `lint`, `test`, `build`, `test:e2e`, and finalized verification reporting.
