# Business Smart Card — Phase 2B.2 Security Remediation & Database Hardening Report

**Date:** 2026-12-09
**Scope:** Local P1 & P2 Security Remediation, Additive Migration `0007`, PGlite Security Verification & Full Local Regression Suite
**Hosted Database Mutation Status:** **NONE EXECUTED** (`0007` is staged locally only; awaiting separate explicit human authorization before pushing to hosted project `yvuluwssvmpsyaxaqlww` and running live hosted verification).

---

## Status Classification Summary

| Remediation Item / Capability | Honest Status | Verification Basis |
| :--- | :--- | :--- |
| **P1-1:** Per-User Account Settings Isolation (`user_settings` + `account.supabase.ts`) | **Implemented and tested locally** / **Verified with PGlite** | PGlite RLS + SSR unit tests verify strict `auth.uid()` scoping & cross-user isolation; **not yet verified against hosted Supabase**. |
| **P1-2:** Zero Mock Fallback in Supabase Provider (`supabase-browser-provider.ts` & `server/index.ts`) | **Implemented and tested locally** | Architecture boundary test + admin unit tests confirm zero mock imports/spreads and typed `NOT_IMPLEMENTED` responses. |
| **P1-3:** `support_admin` vs `super_admin` RBAC Consistency | **Implemented and tested locally** | `proxy.ts`, `admin.supabase.ts`, `session.supabase.ts`, and `admin/layout.tsx` verified by unit tests & `tsc`. |
| **D:** Additive Hardening Migration `202612090007_rls_and_cross_org_hardening.sql` | **Verified with PGlite** | Applied sequentially (`0001`–`0007`) on real PGlite PostgreSQL; **not yet pushed/applied to hosted Supabase**. |
| **P2-3:** Case-Insensitive Slug Uniqueness & Atomic Slug History RPC | **Implemented and tested locally** / **Verified with PGlite** | Verified atomicity, history preservation, unauthorized rejection, and competing race in PGlite. |
| **P2-4:** Persisted Organization Invitations (`organization_invitations` + SHA-256 `token_hash`) | **Implemented and tested locally** / **Verified with PGlite** *(outbound email: **Not implemented**)* | DB persistence, role rules, and atomic acceptance RPC verified in PGlite; outbound email delivery remains deferred to Phase 3. |
| **P2-5:** Pluggable Rate Limiter Provider Abstraction | **Implemented and tested locally** | Distinguishes `local-process` in-memory limiter from pluggable `distributed` Redis/Upstash providers. |
| Deferred Modules in Supabase Mode (Leads, Contacts, Analytics, Billing/Payments, NFC Orders, QR, Domains, Integrations, Media, Support) | **Not implemented** *(in Supabase mode)* / **Mock only** *(in `mock` mode)* | Explicitly fail closed with `NOT_IMPLEMENTED` or empty defaults in Supabase mode; `mock` mode remains functional (`10/10` E2E passed). |

---

## 1. P1-1 Implementation — Account State Isolation

- **Previous Risk:** `src/services/server/account.supabase.ts` held module-level `let defaultPrefs` and `let defaultPrivacy` variables in Node SSR memory, causing preference/privacy updates from one authenticated user to leak into subsequent reads by other users.
- **Remediation:**
  1. Removed all mutable module-level variables from `src/services/server/account.supabase.ts`, replacing them with frozen `DEFAULT_PREFERENCES` and `DEFAULT_PRIVACY` templates (`Object.freeze`).
  2. Added `public.user_settings` in `supabase/migrations/202612090007_rls_and_cross_org_hardening.sql` keyed on `user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`.
  3. Enabled RLS (`user_settings_select_own`, `user_settings_insert_own`, `user_settings_update_own` restricted strictly to `auth.uid() = user_id`), revoked all privileges from `anon`, and granted `SELECT, INSERT, UPDATE` to `authenticated`.
  4. `getPreferences`, `updatePreferences`, `getPrivacy`, and `updatePrivacy` validate payloads via `updateAccountPreferencesSchema` / `updateAccountPrivacySchema`, resolve user identity strictly via `supabase.auth.getUser()`, return `UNAUTHENTICATED` on anonymous mutations, and upsert strictly for `user.id`. `requestAccountDeletion` returns honest `NOT_IMPLEMENTED`.

---

## 2. P1-2 Implementation — Removal of Mock Fallbacks from Supabase Provider

- **Previous Risk:** `src/services/providers/supabase-browser-provider.ts` spread `...mockServicesBundle` (and `.team`, `.cards`, `.admin`), and `src/services/server/index.ts` spread `...mockServicesBundle`, allowing unimplemented Supabase methods and several `/admin/*` client calls to fall back silently to in-memory mock data. `card.supabase.ts` and `admin.supabase.ts` also imported mock services.
- **Remediation:**
  1. Added `"NOT_IMPLEMENTED"` to `ServiceErrorCode` (`src/services/errors.ts`).
  2. Extracted trusted static template catalog access into `src/services/providers/template-registry-service.ts` (`staticTemplateService`) with zero mock user/card data.
  3. Created `src/services/providers/supabase-deferred-services.ts` returning strict `errResult("NOT_IMPLEMENTED", ...)` for deferred mutations and empty/non-mock baseline reads (e.g. `isDemoData: false` on `AnalyticsReport`, empty lists for unbacked leads/contacts/domains/tickets).
  4. Expanded `src/app/actions/admin.actions.ts`, `src/app/actions/card.actions.ts`, and `src/app/actions/org-team.actions.ts` to expose every `AdminService`, `CardService`, and `TeamService` contract method cleanly through Server Actions.
  5. Removed `...mockServicesBundle` and all `mock*` imports from:
     - `src/services/providers/supabase-browser-provider.ts`
     - `src/services/server/index.ts`
     - `src/services/server/admin.supabase.ts`
     - `src/services/server/card.supabase.ts`
  6. Guarded `src/app/(marketing)/templates/[slug]/page.tsx` when `listSamplePreviewCards()` returns `[]` on an empty hosted DB so production SSG builds cleanly without relying on mock card data.
  7. Added an automated architecture boundary test (`src/services/__tests__/architecture-boundaries.test.ts`) verifying no Supabase adapter/provider imports `@/services/mock` or `mockServicesBundle`.

---

## 3. P1-3 Implementation — Consistent `support_admin` vs `super_admin` Authorization

- **Previous Risk:** `platform_admins` SQL schema and `admin.supabase.ts` allowed both `super_admin` and `support_admin`, while `session.supabase.ts` mapped `support_admin` to `"user"` and `admin/layout.tsx` rejected non-`super_admin` accounts.
- **Remediation:**
  1. Extended `UserRole` and exported `PlatformAdminRole = "super_admin" | "support_admin"` in `src/types/domain.ts`.
  2. Created centralized policy module `src/lib/platform-roles.ts` defining `AdminPermission` (`SUPER_ADMIN_PERMISSIONS` vs. strictly scoped `SUPPORT_ADMIN_PERMISSIONS`: `admin:panel`, `admin:users:read`, `admin:organizations:read`, `admin:support:read`, `admin:support:write`) and route helpers (`canAccessAdminPath`, `getDefaultAdminLandingPath`, `isPlatformAdminRole`).
  3. Added `assertAdminPermission()` to `src/lib/server-only/auth-boundary.ts`.
  4. Updated `supabaseServerSessionService.getCurrentContext()` (`src/services/server/session.supabase.ts`) to resolve `"super_admin" | "support_admin" | "user"` cleanly.
  5. Updated `supabaseServerAdminService` (`src/services/server/admin.supabase.ts`) so EVERY method enforces its required `AdminPermission` before executing queries or returning `NOT_IMPLEMENTED` (e.g., `support_admin` can call `listUsers`, `listOrganizations`, `listSupportTickets`, `updateTicketStatus`, `replyToSupportTicket`, while receiving `FORBIDDEN` on `getMetrics`, `updateUserStatus`, `updateOrganizationStatus`, `updatePlatformSettings`, `refundPayment`, `createCoupon`, `listAuditLogs`).
  6. Updated `src/proxy.ts`, `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, and `AppSidebar` (`filterAdminNavByRole`) consistently so UI visibility reflects permissions while server guards enforce authority.

---

## 4. Migration `0007` Contents (`supabase/migrations/202612090007_rls_and_cross_org_hardening.sql`)

Additive-only SQL migration (migrations `0001`–`0006` left completely unmodified):
1. **Anonymous Privilege Revocation:** `REVOKE ALL` from `anon` on all private tables (`profiles`, `platform_admins`, `organizations`, `organization_memberships`, `departments`, `department_memberships`, `business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`); restored `SELECT`-only on `card_slug_history` alongside `public_published_cards`.
2. **`card_slug_history` Policy Isolation:** Replaced `card_slug_history_select_public_or_owner` with role-separated `card_slug_history_select_public` (`anon, authenticated` -> `is_public_published_card(card_id)` only) and `card_slug_history_select_authorized_reader` (`authenticated` -> `can_read_card(card_id, auth.uid())`) after PGlite testing caught `permission denied for function can_read_card` when `anon` queried `card_slug_history`.
3. **Cross-Organization Composite FKs:**
   - Added `uq_org_memberships_org_id_id` on `organization_memberships (organization_id, id)` and `uq_departments_org_id_id` on `departments (organization_id, id)`.
   - Added `fk_business_cards_assigned_member_same_org` (`ON DELETE SET NULL (assigned_member_id)`), `fk_dept_memberships_dept_same_org` (`ON DELETE CASCADE`), and `fk_dept_memberships_member_same_org` (`ON DELETE CASCADE`).
4. **Per-User `user_settings` Table:** Created with check constraints, `set_updated_at()` trigger, strict `auth.uid() = user_id` RLS, and `anon` revoked.
5. **Slug Uniqueness & Atomic History RPCs:** Case-insensitive unique indexes `uq_business_cards_lower_slug` and `uq_card_slug_history_lower_slug`, plus `SECURITY DEFINER` RPCs `check_slug_available` and `update_card_slug`.
6. **Organization Invitations Schema & RPC:** Created `public.organization_invitations` (SHA-256 `token_hash`, normalized lowercase email, pending unique index, owner-only `admin` invite guard, non-owner exclusion from `'owner'`) and `accept_organization_invitation(p_token_hash)`.

Updated `src/lib/supabase/types.ts` to type `user_settings`, `organization_invitations`, `check_slug_available`, `update_card_slug`, and `accept_organization_invitation`.

---

## 5. P2-3 Slug History Implementation

- Implemented transactional PostgreSQL function `public.update_card_slug(p_card_id UUID, p_new_slug TEXT)` (`FOR UPDATE` row lock on `business_cards`, verifies `can_edit_card(p_card_id, auth.uid())`, enforces regex and case-insensitive uniqueness across both `business_cards` and `card_slug_history`, allows reclaiming a card's own historical slug cleanly, and inserts retired slug into `card_slug_history` when published or previously snapshotted).
- Integrated `update_card_slug` and `check_slug_available` into `supabaseServerCardService.saveDraft()` and `isSlugAvailable()` (`src/services/server/card.supabase.ts`), mapping SQL error codes `23505` -> `SLUG_ALREADY_EXISTS`, `23514` -> `VALIDATION_ERROR`, and `42501` -> `FORBIDDEN`.

---

## 6. P2-4 Invitation Architecture Status

- **Persisted DB Schema & Server Logic (`Implemented and tested locally` / `Verified with PGlite`):** `supabaseServerTeamService` (`src/services/server/team.supabase.ts`) generates cryptographically random 32-byte tokens via `node:crypto`, hashes with SHA-256, stores strictly `token_hash` in `public.organization_invitations`, enforces `owner`-only admin invites and prohibits inviting `owner`, supports `listInvitations`, `revokeInvitation`, `resendInvitation`, and executes atomic email-verified `accept_organization_invitation(p_token_hash)`.
- **Outbound Email Delivery (`Not implemented`):** Sending actual invitation emails with claim links remains deferred to Phase 3 transactional email integration (no email is sent in Phase 2B.2).

---

## 7. P2-5 Rate Limiter Architecture

- Updated `src/lib/server-only/rate-limit.ts` to expose `RateLimitProvider` (`scope: "local-process" | "distributed"`), `LocalMemoryRateLimitProvider`, `setRateLimitProvider()`, `getRateLimitProvider()`, `resetRateLimitProvider()`, `checkRateLimit()`, and async `checkRateLimitAsync()`.
- Every `RateLimitResult` explicitly reports `scope: "local-process" | "distributed"` so local development in-memory rate limiting is never misidentified as globally distributed production rate limiting. Configuring an external Redis/Upstash backend remains deferred cleanly via `setRateLimitProvider(...)`.

---

## 8. Security Tests & Execution Results

### A. Real PostgreSQL Tests (`@electric-sql/pglite`, Migrations `0001`–`0007`) — **8/8 Passed**
Suite: `src/services/__tests__/postgres-rls.test.ts` (note: verified on in-process PGlite PostgreSQL, **not yet run against hosted Supabase**):
1. RLS enabled across all 12 tables (`pg_class.relrowsecurity = true`).
2. `profiles` trigger creation, unrelated user read isolation, `account_status` self-escalation blocked.
3. `user_settings` strict per-user preference/privacy isolation + `anon` denied.
4. `platform_admins` non-escalation & admin lookup.
5. Multi-org RBAC (`owner`/`admin`/`editor`/`viewer`) & cross-organization read/write rejection.
6. Cross-organization composite FK rejection on `business_cards.assigned_member_id` & `department_memberships`.
7. Anonymous private-table access revoked across all 11 private tables (`permission denied`), `public_published_cards` public/unlisted access preserved, atomic `update_card_slug` history + retired-slug resolution + concurrent competing-claim race (`Promise.allSettled` -> exactly `1` winner, `1` rejection).
8. `organization_invitations` RBAC (`viewer` blocked, non-owner `admin` blocked from inviting `admin`, `owner` CHECK blocked, wrong-email user blocked on acceptance, matching-email atomic acceptance & token replay rejection).

### B. Auth Boundaries, Permissions & Provider Isolation Tests (`vitest`) — **7/7 Passed**
Suite: `src/services/__tests__/phase2b-auth-boundaries.test.ts`:
- Default mock mode fallback, missing env fail-closed validation, `proxy()` unauthenticated `/dashboard` & `/admin` gating, `support_admin` vs `super_admin` route gating in `proxy()`, fine-grained permission enforcement + typed `NOT_IMPLEMENTED` on deferred admin ops, `supabaseServerAccountService` per-user isolation without shared mutable state, and `LocalMemoryRateLimitProvider` vs injected `distributed` provider verification.

### C. Architecture Boundary Tests (`vitest`) — **4/4 Passed**
Suite: `src/services/__tests__/architecture-boundaries.test.ts`:
- Verified zero `@/services/mock` or `mockServicesBundle` or `mockAdminService` / `mockCardService` references inside `supabase-browser-provider.ts`, `supabase-deferred-services.ts`, `template-registry-service.ts`, and `src/services/server/*.supabase.ts`, alongside strict client/server `server-only` isolation.

---

## 9. Files Created and Modified

- **Created (6 files):**
  - `supabase/migrations/202612090007_rls_and_cross_org_hardening.sql`
  - `src/lib/platform-roles.ts`
  - `src/services/providers/template-registry-service.ts`
  - `src/services/providers/supabase-deferred-services.ts`
  - `docs/PHASE_2B_2_SECURITY_REMEDIATION_REPORT.md`
- **Modified (23 files):**
  - `src/services/errors.ts`, `src/types/domain.ts`, `src/lib/supabase/types.ts`, `src/lib/server-only/auth-boundary.ts`, `src/lib/server-only/rate-limit.ts`
  - `src/config/navigation.ts`, `src/components/layout/app-sidebar.tsx`
  - `src/proxy.ts`, `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/(marketing)/templates/[slug]/page.tsx`
  - `src/app/actions/{admin,card,org-team}.actions.ts`
  - `src/services/server/{index,account,admin,card,session,team}.supabase.ts`
  - `src/services/providers/supabase-browser-provider.ts`
  - `src/services/__tests__/{postgres-rls,phase2b-auth-boundaries,architecture-boundaries}.test.ts`

*(Zero edits to `.env*` or migrations `0001`–`0006`; zero remote DB writes or user mutations executed.)*

---

## 10. Regression Verification Results (All Executed Commands)

| Command | Scope / Mode | Result | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck` | Next typegen + strict `tsc --noEmit` | **Passed (0 errors)** | Executed after all code edits |
| `npm run lint` | `eslint` across workspace | **Passed (0 warnings, 0 errors)** | Executed after all code edits |
| `npm run test` | Vitest unit + PGlite RLS + architecture suites | **Passed (10/10 files, 44/44 tests)** | Executed after final migration `0007` policy fix |
| `npm run build` | Production build (`NEXT_PUBLIC_SERVICE_PROVIDER=supabase` via `.env.local`) | **Passed (64/64 static/SSG routes + `ƒ Proxy`)** | Executed after final code fix; bundle scan `SUPABASE_BUILD_STATIC_SECRET_HITS: 0` |
| `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run build` | Mock-mode build for Playwright regression suite | **Passed (75/75 static/SSG routes + `ƒ Proxy`)** | Verified mock mode builds cleanly |
| `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run test:e2e` | Playwright Chromium E2E across all Phase 1 routes & flows | **Passed (10/10 E2E tests in 13.2s)** | Verified zero regressions on marketing, auth UI, onboarding, dashboard, editors, admin & `/v/*` |

---

## 11. Remaining Limitations

1. **Hosted Supabase Execution Pending:** Migration `0007` has not yet been applied to hosted project `yvuluwssvmpsyaxaqlww`, and live Auth/RLS/Admin smoke tests against hosted Supabase have not run yet.
2. **Deferred Backend Modules:** Leads, Contacts, Analytics ingestion, Live Billing/Payments, NFC fulfillment, QR preset storage, Custom Domains, Integrations, Supabase Storage signed uploads, Support ticketing, and Invitation Email delivery remain `NOT_IMPLEMENTED` in Supabase mode (and `mock` only in demo mode).
3. **Production Distributed Rate Limiting:** `LocalMemoryRateLimitProvider` (`scope: "local-process"`) requires registering a Redis/Upstash provider in multi-instance serverless deployments.

---

## 12. Exact Next Step for Hosted Verification

**Awaiting explicit human authorization** to proceed to Phase 2B.1 live hosted verification on project `yvuluwssvmpsyaxaqlww`:
1. Authorize applying `supabase/migrations/202612090007_rls_and_cross_org_hardening.sql` to hosted project `yvuluwssvmpsyaxaqlww` (after reviewing the SQL and taking a Supabase Dashboard backup), AND
2. Authorize running live disposable test-user smoke tests (Signup, Verify, Login, Refresh, Reset, User A/B & Org A/B cross-tenant RLS isolation, Public/Unlisted/Private card views, and `super_admin` / `support_admin` / normal-user / unauthenticated authorization tests) with post-test cleanup, followed by completing `docs/PHASE_2B_1_LIVE_SUPABASE_VERIFICATION_REPORT.md`.
