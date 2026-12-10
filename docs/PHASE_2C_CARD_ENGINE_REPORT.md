# Business Smart Card — Phase 2C Implementation & Verification Report

**Date:** 2026-12-09
**Scope:** Real Business Card Engine & Complete Card Lifecycle (`CREATE -> EDIT -> SAVE DRAFT -> PREVIEW -> VALIDATE -> PUBLISH -> PUBLIC ACCESS -> UPDATE -> REPUBLISH -> ARCHIVE`)
**Hosted Database Status:** **NO REMOTE MUTATIONS EXECUTED.** Existing migrations `202612090001`–`202612090007` were preserved untouched. New additive migration `supabase/migrations/202612090008_card_engine_publish_and_storage.sql` is staged locally and verified with PGlite, awaiting explicit human authorization before pushing to hosted Supabase (`yvuluwssvmpsyaxaqlww`).

---

## Overall Phase 2C Verdict

| Area | Status | Notes |
| :--- | :--- | :--- |
| Business Card Lifecycle Engine (`CREATE` → `PUBLISH` → `PUBLIC` → `REPUBLISH` → `ARCHIVE`) | **COMPLETE** *(local code + PGlite & unit tests; awaiting hosted live smoke test after `0008` push)* | Full Postgres persistence in `supabaseServerCardService` (`src/services/server/card.supabase.ts`), atomic RPCs in `0008`, `revalidatePath` in Server Actions. |
| Card Creation Wizard (`/dashboard/cards/create`) | **COMPLETE** | Server-enforced auth/org RBAC + quota check, debounced slug availability check, visibility & org assignment selectors, image upload hook. |
| Simple & Advanced Card Editors (`/dashboard/cards/[cardId]/edit`, `/advanced-editor`) | **COMPLETE** | Debounced autosave (`useDraftAutosave`), optimistic locking (`expectedRevision`), `CONFLICT` recovery, section/field parity across editors, Draft Preview modal, Publish/Republish/Unpublish controls. |
| 16 Trusted Card Templates (`aurora`..`atelier`) | **COMPLETE** | Connected to `CardPublicView` / `Draft` payloads, safe token sanitization, null-safe fallback rendering, tested individually in Vitest/RTL. |
| Public Card Page (`/v/[slug]`) | **COMPLETE** | Reads strictly `public_published_cards` view + `card_slug_history` via anonymous `getSupabasePublicClient()`, enforces `public`/`unlisted` visibility, `noindex` for `unlisted` & 404, 301/307 redirect on retired slugs. |
| Card Media Storage (`card-assets` private bucket + magic-byte inspection) | **COMPLETE** *(server validation tested locally; storage bucket DDL ready in `0008`)* | Validates PNG/JPEG/WebP binary headers (`<= 2 MB`), blocks SVG/HTML/spoofed files, stores under owner/org scoped paths (`users/{uid}/...` or `orgs/{orgId}/...`). |
| Future Phase 2D+ Domains in Supabase Mode (Leads, Contacts, Analytics ingestion, Billing/NFC, QR presets, Custom Domains, Integrations, Support) | **NOT IMPLEMENTED** *(Mock mode preserved separately)* | Explicitly fail closed with `errResult("NOT_IMPLEMENTED", ...)` or empty baseline states (`isDemoData: false`). |

---

## 1. Initial Audit Findings (Phase 2C Gap Analysis)

Before implementation, inspection of the Phase 2B codebase identified the following concrete gaps between UI components and real Supabase persistence:

1. **Non-atomic Create & Publish Writes:** `supabaseServerCardService.create()` inserted `business_cards` and `card_drafts` in two sequential HTTP calls, and `publish()` inserted `card_published_snapshots` followed by a separate `UPDATE business_cards`, risking partial state on failure.
2. **Mutable Published Snapshots & Missing Draft Parity:** `card_published_snapshots` relied on RLS omitting an `UPDATE` policy rather than a DB immutability trigger, while several editor controls (`coverUrl`, `business.tagline` / `description`, `product.description`, `gallery`, `portfolio`, `testimonials`, Monday–Sunday `hours`, draft `slug` changes, and `visibility`) either were not persisted consistently across both editors or lacked full validation in `cardDraftPatchSchema` (which still used `.passthrough()`).
3. **Slug Mutation Revision Bump Bug:** Editing a card slug in `saveDraft()` could fail or conflict after mutating fields unless applied before incrementing `card_drafts.revision`.
4. **Autosave & UI Feedback Gaps:** Editors relied on manual Save buttons with `"Saved (demo)"` strings rather than real debounced autosave with `Saving...` / `Saved` / `Error` / `Conflict` recovery preserving unsaved local state.
5. **Quota & Duplicate Limitations:** `create()` did not enforce plan card quotas server-side (`ctx.entitlements.cards`), `duplicate()` was unimplemented or incomplete for server-owned copies, and `FileUploader` only held transient `URL.createObjectURL(...)` strings without Supabase Storage persistence.
6. **Dashboard Metrics & Pagination:** Overview cards and `/dashboard/cards` lacked `scope: "all_accessible"` scoping across personal + org cards, clean client pagination (`12`/page), and clear real vs mock analytics separation (`isDemoData: false`).
7. **Server Action Cache Revalidation:** Card mutations in `src/app/actions/card.actions.ts` did not consistently call `revalidatePath(...)` for `/dashboard`, `/dashboard/cards`, editors, and `/v/[slug]`.

---

## 2. Features Already Implemented Prior to Phase 2C

- **Supabase Foundation & Auth Boundary (`0001`–`0007`):**
  - Cookie-based SSR client (`src/lib/supabase/server.ts`), browser client (`src/lib/supabase/client.ts`), public anon client (`getSupabasePublicClient()`), strict server-only `admin.ts`, and request session proxy (`src/proxy.ts`).
  - `profiles`, `platform_admins`, `organizations`, `organization_memberships`, `departments`, `department_memberships`, `user_settings`, and `organization_invitations`.
  - `business_cards`, `card_drafts`, `card_published_snapshots`, `card_slug_history`, `public_published_cards` view, plus RPCs `check_slug_available`, `update_card_slug`, and `accept_organization_invitation`.
- **16 Registered Trusted React Renderers:** `aurora`, `noir-luxe`, `meridian`, `slate-pro`, `canvas`, `clinic-care`, `estate-prime`, `scholar`, `hearth`, `counsel`, `terminal`, `ledger`, `studio-folio`, `zen`, `verve`, and `atelier`, paired with strict color/font/radius/URL token sanitization (`src/features/templates/tokens.ts`).
- **Baseline Multi-Tenant RLS Policies:** Ownership, organization membership (`owner`, `admin`, `manager`, `editor`, `viewer`, `employee`), and `public_published_cards` view filtering (`status = 'published'` AND `visibility IN ('public', 'unlisted')`).

---

## 3. New Features Implemented in Phase 2C

### Complete Card Engine & Lifecycle (`COMPLETE`)
- **Atomic Card Creation & Plan Quotas:** `supabaseServerCardService.create()` validates inputs via `cardCreateSchema`, resolves user & active memberships from `supabaseServerSessionService.getCurrentContext()`, enforces active org write roles (`owner | admin | manager | editor`) or personal `ctx.entitlements.cards` quota (`QUOTA_EXCEEDED`), and invokes Postgres RPC `create_card_with_draft(...)` (with safe rollback fallback if `0008` is not yet applied on an older instance).
- **Atomic Immutable Publishing & Versioning:** `supabaseServerCardService.publish()` verifies schema + `validatePublishableDraft()`, checks optimistic locking (`expectedRevision`), and invokes `publish_card_snapshot(...)` RPC to insert an immutable `version_number` snapshot in `card_published_snapshots` and atomically update `business_cards.status = 'published'`. Republishing creates `version_number + 1` cleanly without touching prior snapshots.
- **Draft Save, Slug Changes, Duplicate & Lifecycle Transitions:**
  - `saveDraft()` strips unknown keys (`cardDraftPatchSchema.strip()`), applies case-insensitive atomic `update_card_slug` before incrementing `revision`, and updates `card_drafts` + card metadata (`name`, `templateId`, `templateVersion`, `visibility`).
  - `duplicate()` creates a new draft copy with an automatically de-conflicted `-copy` slug while honoring auth, org permissions, and quotas.
  - `unpublish()`, `archive()`, `delete()`, `setStatus()`, `list()`, and `listPaginated()` all execute real queries against Supabase with search, scope filtering, and cursor pagination.

### Card Creation Wizard (`COMPLETE`)
- Updated `src/app/dashboard/cards/create/page.tsx` and `src/features/cards/card-wizard.tsx` to hydrate live user session identity and accessible organizations/members in Supabase mode (keeping demo defaults in mock mode), collect Card Title, Visibility (`public | unlisted | private`), Ownership (`individual | organization`) and optional Assigned Member, run debounced `isSlugAvailable` validation, wire `uploadCardAssetAction`, and display explicit validation/quota errors without fake successes.

### Simple & Advanced Card Editors + Debounced Autosave (`COMPLETE`)
- Created `src/features/editor/use-draft-autosave.ts` (`1500ms` debounce, `idle | dirty | saving | saved | error | conflict` states) preserving unsaved form/canvas state whenever saves fail or encounter a `CONFLICT` revision mismatch.
- Updated `src/features/editor/simple-editor.tsx` and `src/features/editor/advanced-editor.tsx` with:
  - Live Draft Save Status indicator (`Saving...`, `Saved`, `Unsaved changes`, Retry on `Error`, Reload on `Conflict`).
  - Interactive visibility selector (`public`, `unlisted`, `private`), profile slug editor with live availability feedback, and cover image / logo / profile avatar / gallery / portfolio uploads backed by Supabase Storage.
  - Complete persistence controls across services, products (including description), gallery, portfolio, testimonials, and Monday–Sunday working hours.
  - **Draft Preview modal** rendering `BusinessCardRenderer` from live draft state (`interactive={false}`) without publishing the card.
  - Toolbar **Publish**, **Republish Changes**, and **Unpublish** actions wired to `services.cards.publish` / `unpublish` (removing `"Saved (demo)"` strings when outside mock mode).

### Dashboard Overview & My Cards (`COMPLETE`)
- Updated `src/app/dashboard/page.tsx`, `src/features/dashboard/overview-client.tsx`, `src/app/dashboard/cards/page.tsx`, and `src/features/cards/my-cards-client.tsx`:
  - Scoped queries to `scope: "all_accessible"` covering personal and accessible organization cards.
  - Derived real KPI counts (`Total Cards`, `Published`, `Draft & Unpublished`, `Archived`) and omitted synthetic demo percentage deltas when `!analyticsReport.isDemoData`.
  - Added ownership & visibility badges, Draft Preview modal, real error propagation on Duplicate / Publish / Unpublish / Archive / Delete, and `12`/page pagination.

### Public Business Card Route `/v/[slug]` (`COMPLETE`)
- Verified `src/app/v/[slug]/page.tsx` resolves active published cards via `resolveSlug()` against anonymous `getSupabasePublicClient()` (reading `public_published_cards` & `card_slug_history` only), redirects retired slugs cleanly to `/v/${canonicalSlug}`, returns HTTP `notFound()` for private/draft/unpublished/unknown slugs, sets `robots: { index: false, follow: false }` for `unlisted` and missing cards, sets canonical URL + OpenGraph + Twitter metadata for `public` cards, and exports `revalidate = 30`.

### Card Media Upload Validation & Storage (`COMPLETE`)
- Added `src/lib/media-validation.ts`, `src/services/server/media.supabase.ts`, and `src/app/actions/media.actions.ts`:
  - Rejects files `> 2 MB` (`MAX_CARD_ASSET_BYTES = 2 * 1024 * 1024`), blocks `image/svg+xml` and all non-raster types, and inspects binary magic headers for PNG, JPEG, and WebP (blocking disguised HTML/JS/executable payloads).
  - Generates UUID paths scoped to `users/{userId}/{purpose}/{uuid}.{ext}` or `orgs/{organizationId}/{purpose}/{uuid}.{ext}` after verifying session & org write permissions, storing into private bucket `card-assets` and returning signed URLs.

---

## 4. Database Changes (`202612090008_card_engine_publish_and_storage.sql`)

> **CRITICAL NOTICE:** Migration `202612090008_card_engine_publish_and_storage.sql` was created **locally only** and verified on PGlite. It has **NOT** been applied to the hosted Supabase database (`yvuluwssvmpsyaxaqlww`).

### Schema & Security Additions in Migration `0008`
1. **Why Required:** Existing migrations `0001`–`0007` did not include a DB-level immutability trigger guarding `card_published_snapshots` against privileged `UPDATE` statements, transactional multi-table RPCs for card+draft creation and snapshot publication, or the `card-assets` Storage bucket & folder-scoped RLS policies.
2. **Objects Added:**
   - Trigger function `public.prevent_published_snapshot_update()` + `trg_immutable_published_snapshots` (`BEFORE UPDATE ON public.card_published_snapshots`, raising SQLSTATE `42501`).
   - `SECURITY DEFINER` RPC `public.create_card_with_draft(...)` (`SET search_path = public, auth`): verifies `auth.uid()`, ownership/org role (`owner | admin | manager | editor`), visibility, slug format, case-insensitive slug uniqueness across `business_cards` and `card_slug_history`, inserts `business_cards` (`status = 'draft'`) + initial `card_drafts` (`revision = 1`) in one transaction.
   - `SECURITY DEFINER` RPC `public.publish_card_snapshot(p_card_id, p_expected_revision)` (`SET search_path = public, auth`): verifies `public.can_edit_card(p_card_id, auth.uid())`, acquires `FOR UPDATE` row locks on `business_cards` & `card_drafts`, checks optimistic revision (`40001` on stale revision), computes `MAX(version_number) + 1`, inserts immutable snapshot row, and updates `business_cards` publication state atomically.
   - Conditional `DO $$` block (safe on PGlite without `storage` schema) creating private bucket `card-assets` (`public = false`, `2097152` byte cap, `image/png | image/jpeg | image/webp`) and owner/org-scoped `SELECT | INSERT | UPDATE | DELETE` policies on `storage.objects`.
3. **Rollback Strategy:** Fully additive and cleanly reversible without touching table data:
   - `DROP TRIGGER IF EXISTS trg_immutable_published_snapshots ON public.card_published_snapshots;`
   - `DROP FUNCTION IF EXISTS public.prevent_published_snapshot_update();`
   - `DROP FUNCTION IF EXISTS public.create_card_with_draft(TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB);`
   - `DROP FUNCTION IF EXISTS public.publish_card_snapshot(UUID, INTEGER);`
   - `DROP POLICY IF EXISTS card_assets_* ON storage.objects;` (and optionally remove empty `card-assets` bucket).

---

## 5. Server Actions, Validation & Service Layer Changes

- **Schema Hardening (`src/lib/validations/card.schema.ts`):**
  - Replaced `.passthrough()` with `.strip()` on `cardDraftPatchSchema` so unmodeled payload fields are stripped cleanly.
  - Added typed item validation (`cardServiceItemSchema`, `cardProductItemSchema`, `cardGalleryItemSchema`, `cardPortfolioItemSchema`, `cardTestimonialItemSchema`, `workingHoursEntrySchema`).
  - Exported `validatePublishableDraft()` validating slug format, card name, published template availability, visibility, `profile.fullName`, and at least one primary contact channel (`phone`, `whatsapp`, `email`, or `website`).
- **Supabase Types (`src/lib/supabase/types.ts`):** Added `create_card_with_draft` and `publish_card_snapshot` under `Database.public.Functions`.
- **Card Service & Server Actions (`src/services/server/card.supabase.ts`, `src/app/actions/card.actions.ts`):**
  - Wired all lifecycle operations with strict `auth.getUser()` / `getCurrentContext()` verification and `revalidatePath(...)` for `/dashboard`, `/dashboard/cards`, editors, and `/v/[slug]`.
- **Media Service & Server Actions (`src/lib/media-validation.ts`, `src/services/server/media.supabase.ts`, `src/app/actions/media.actions.ts`, `src/services/server/index.ts`, `src/services/providers/supabase-browser-provider.ts`):**
  - Replaced `supabaseDeferredMediaService` in browser & server Supabase providers with `supabaseServerMediaService` + `uploadCardAssetAction`.
- **Client Media Component (`src/components/shared/file-uploader.tsx`):** Added `onUploadFile` async persisted server upload path while keeping local preview fallback for `mock` mode.

---

## 6. Security & RLS Verification

- **Zero Client Trust for Ownership or Quota:** `create()` and `uploadValidatedCardAsset()` derive `owner_user_id` and active organization memberships strictly from `supabaseServerSessionService.getCurrentContext()`. Client-supplied `ownerId` fields are ignored on the server.
- **Role & Cross-Tenant Enforcement:** Organization card mutations require active membership with `owner | admin | manager | editor` role; `viewer` and outsiders are rejected at both service checks and Postgres RLS / RPC `has_org_role()` / `can_edit_card()`.
- **Draft & Private Card Isolation:** Anonymous requests in `/v/[slug]` use `getSupabasePublicClient()` querying strictly `public_published_cards` and `card_slug_history`. Private cards, draft cards, unpublished cards, and `card_drafts` are inaccessible anonymously (`permission denied` on direct tables in PGlite RLS tests; empty projection in `public_published_cards`).
- **XSS / Code Execution Prevention:** All 16 templates render trusted React components via `resolveTemplateRendererKey` and `resolveTokens` token sanitization; no user-supplied HTML, JSX, or SVG files are executed or accepted into Storage.
- **Zero Secret Leakage:** Build bundle scan across `.next/static/` returned **0 matches** for `sb_secret_`, `SUPABASE_SECRET_KEY`, or `service_role`.

---

## 7. Mock Services & Fallbacks Audit

- **Phase 2C Card & Media Modules:** Zero mock fallbacks remain in Supabase mode for `cards`, `media`, `session`, `auth`, `account`, `organizations`, `team`, or `admin`. Unimplemented admin endpoints return explicit `NOT_IMPLEMENTED`.
- **Editor & Overview UX:** Removed misleading `"Saved (demo)"` copy from Supabase editor flows and gated fake KPI deltas behind `analyticsReport.isDemoData`.
- **Isolated `mock` Provider Preserved:** `src/services/providers/mock-provider.ts` and `src/services/mock/*` remain untouched and operational when `NEXT_PUBLIC_SERVICE_PROVIDER=mock` (`10/10` Playwright E2E flows pass).

---

## 8. Verification & Test Results

> **Strict Label Honesty:** Postgres/RLS behavior is **Verified with PGlite (`0001`–`0008`)**; component/service logic is **Verified with Vitest / React Testing Library**; full UI routes were **Verified with Playwright (`mock` mode)**. **Zero tests executed against the live hosted Supabase database** per safety rules.

### Commands Executed (All Passed After Final Source Edits)
| Command | Scope / Mode | Result | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck` | Next typegen + strict `tsc --noEmit` | **PASS (0 errors)** | Executed after all edits |
| `npm run lint` | ESLint across `src/` | **PASS (0 warnings, 0 errors)** | Executed after all edits |
| `npm run test` | Vitest (`11` test files) | **PASS (`11/11` files, `51/51` tests)** | Includes PGlite `0001`–`0008` + Phase 2C RTL/unit tests |
| `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run build` | Production Next.js build (mock mode) | **PASS (`75/75` static/SSG routes)** | Clean exit 0 |
| `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run test:e2e` | Playwright Chromium E2E (`10` specs) | **PASS (`10/10` passed in `10.8s`)** | Ran with host port binding outside sandbox after initial sandbox port-bind timeout (`1m4s`) |
| `npm run build` | Production Next.js build (`.env.local` `supabase` mode) | **PASS (`64/64` static/SSG routes + `ƒ` SSR)** | Followed by `.next/static/` secret grep (`0` secret matches) |

### Coverage Matrix for the 20 Required Scenarios

| # | Scenario | Verification Basis | Result |
| :--- | :--- | :--- | :--- |
| 1 | Authenticated user creates a card | PGlite `0008` (`create_card_with_draft`) + RTL service test | **Verified locally (PGlite / Unit)** |
| 2 | User creates multiple cards | PGlite `0008` (2 personal cards created by `USER_OWNER`) + quota test | **Verified locally (PGlite / Unit)** |
| 3 | Unauthenticated user cannot create a card | PGlite `0008` (`anon` rejected) + `supabaseServerCardService.create()` (`UNAUTHENTICATED`) | **Verified locally (PGlite / Unit)** |
| 4 | User A cannot edit User B's card | PGlite RLS + `0008` (`USER_OUTSIDER` rejected on `USER_OWNER` card) | **Verified locally (PGlite)** |
| 5 | User can save a draft | `saveDraft` implementation + PGlite draft updates + RTL `SimpleCardEditor` wiring | **Verified locally (PGlite / RTL)** |
| 6 | Autosave handles failures & preserves unsaved state | `phase2c-card-engine.test.tsx` (`SimpleCardEditor` preserves input + surfaces `CONFLICT`) | **Verified locally (RTL)** |
| 7 | Preview displays draft data | Draft Preview modal + live `BusinessCardRenderer` wired in Simple/Advanced Editors & My Cards | **Implemented & typechecked (not separately E2E asserted in Supabase)** |
| 8 | Invalid card cannot be published | `phase2c-card-engine.test.tsx` (`validatePublishableDraft` rejects missing contact & invalid template) | **Verified locally (Unit)** |
| 9 | Valid card can be published | PGlite `0008` (`publish_card_snapshot` v1) + `validatePublishableDraft` valid case | **Verified locally (PGlite / Unit)** |
| 10 | Published snapshot remains immutable | PGlite `0008` (`authenticated` UPDATE -> `0 rows` RLS, privileged `db` UPDATE -> `immutable` trigger error) | **Verified locally (PGlite)** |
| 11 | Republish creates a new version | PGlite `0008` (draft revision 2 -> `publish_card_snapshot` returns `version_number = 2`) | **Verified locally (PGlite)** |
| 12 | Public published card renders correctly | PGlite `public_published_cards` + Playwright E2E `/v/[slug]` (`mock`) | **Verified locally (PGlite + Mock E2E)** |
| 13 | Private card is not publicly accessible | PGlite `public_published_cards` excludes private/draft/unpublished + `resolveSlug` returns `not_found` | **Verified locally (PGlite)** |
| 14 | Unlisted card accessible by direct URL & noindexed | PGlite `public_published_cards` includes `unlisted` + `generatePublicCardMetadata` returns `index: false, follow: false` | **Verified locally (PGlite + Unit)** |
| 15 | Invalid slug returns not found | `generatePublicCardMetadata` missing slug returns `Card Not Found` + `noindex`; `/v/[slug]` calls `notFound()` | **Verified locally (Unit)** |
| 16 | Slug update preserves history | PGlite `0007` (`update_card_slug` inserts retired slug into `card_slug_history`) | **Verified locally (PGlite)** |
| 17 | Old slug resolves correctly | `resolveSlug()` checks `card_slug_history` -> redirects to canonical slug | **Implemented in `card.supabase.ts` & tested via PGlite `card_slug_history`** |
| 18 | Organization permissions are enforced | PGlite `0008` (`USER_VIEWER` rejected calling `create_card_with_draft` for `org1Id`) + service membership checks | **Verified locally (PGlite)** |
| 19 | Cross-tenant access is denied | PGlite `0007` cross-org isolation + assigned member/dept composite FK checks (`postgres-rls.test.ts`) | **Verified locally (PGlite)** |
| 20 | All 16 templates render without errors | `phase2c-card-engine.test.tsx` mounts all 16 `TEMPLATE_REGISTRY` templates (full data + minimal missing fields + `"non-existent-template-999"` -> `"aurora"` fallback) | **Verified locally (RTL)** |

---

## 9. Build Results

- **Mock Mode Build (`NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run build`):** `75/75` static/SSG routes built cleanly (`Proxy (Middleware)` enabled).
- **Supabase Mode Build (`npm run build`):** `64/64` static/SSG routes + all dynamic `/dashboard/*`, `/admin/*`, `/v/[slug]` routes built cleanly with `0` TypeScript or bundler errors.
- **Static Bundle Hygiene:** `grep -rn -E "sb_secret_|SUPABASE_SECRET_KEY|service_role" .next/static/ | wc -l` -> **`0` matches**.

---

## 10. Known Limitations

1. **Migration `0008` Pending Hosted Push:** `create_card_with_draft`, `publish_card_snapshot`, `trg_immutable_published_snapshots`, and the `card-assets` bucket policies are NOT yet present on hosted Supabase (`yvuluwssvmpsyaxaqlww`) until explicitly pushed. Until pushed, `create()` and `publish()` use the built-in `42883` pre-`0008` fallback, and Storage uploads return `STORAGE_ERROR` advising that `0008` be applied.
2. **Signed URL Expiry on `card-assets` Private Bucket:** `uploadValidatedCardAsset()` generates 7-day signed URLs because `card-assets` is private (`public = false`) so unreferenced draft uploads are never leaked anonymously. A future signed-URL refresh helper or public/published asset promotion strategy should be planned alongside Phase 2D public card asset publishing if cards use long-lived uploaded images.
3. **E2E Suite Covers Mock Mode Only:** Automated Playwright tests verified all UI flows in `mock` mode; live end-to-end tests against real hosted Supabase Auth/DB should be run once migration `0008` is authorized and pushed.

---

## 11. Features Still `NOT_IMPLEMENTED` in Supabase Mode

- Public lead enquiry submission & Leads CRM (`EnquiryService`, `LeadService`) — Phase 2D
- Contacts manager persistence (`ContactService`) — Phase 2D
- Live analytics event tracking & aggregation (`AnalyticsService.trackEvent`, real view/scan metrics) — Phase 2D
- Subscription checkout, Razorpay billing, and NFC card orders (`BillingService`) — Future Phase
- Saved QR preset records (`QrService`) — Future Phase
- Custom domain DNS verification & linking (`DomainService`) — Future Phase
- Third-party CRM/webhook integrations (`IntegrationService`) — Future Phase
- Persistent in-app notifications & Support ticket database (`NotificationService`, `SupportService`) — Future Phase
- Account deletion workflow & Admin write endpoints (`refundPayment`, `createCoupon`, `updateNfcOrderStatus`, `saveCategory`) — Future Phase

---

## 12. Manual Verification & Next Steps

### Awaiting Human Review & Authorization
1. Review `supabase/migrations/202612090008_card_engine_publish_and_storage.sql`.
2. When ready to push to hosted Supabase (`yvuluwssvmpsyaxaqlww`), run (or authorize running):
   ```sql
   -- Apply migration 0008 in Supabase SQL Editor or via `supabase db push`
   ```
3. Manual smoke test checklist in a running local dev server (`npm run dev` with Supabase `.env.local`) after `0008` is applied:
   1. Sign up / log in as a verified test user, navigate to `/dashboard/cards/create`, test duplicate slug rejection and valid draft creation.
   2. Open `/dashboard/cards/[cardId]/edit` and `/advanced-editor`, edit text/sections/visibility/theme/hours, verify status transitions (`Unsaved changes` → `Saving...` → `Saved`), upload a PNG/JPEG/WebP image, and confirm SVG uploads are rejected.
   3. Open Draft Preview modal to confirm draft changes appear without altering the public card yet.
   4. Click **Publish**, visit `/v/[slug]` in a private/incognito browser window (confirm private cards 404, published `public` cards render cleanly, and `unlisted` cards emit `noindex`).
   5. Edit slug to a new slug, verify old slug `/v/[old-slug]` redirects to `/v/[new-slug]`.
   6. Edit draft again and click **Republish Changes**, then confirm two sequential snapshots (`version_number = 1` and `2`) exist in `card_published_snapshots` and cannot be `UPDATE`d.
   7. Test Unpublish and Archive on `/dashboard/cards` and confirm `/v/[slug]` immediately stops serving unpublished/archived cards.
