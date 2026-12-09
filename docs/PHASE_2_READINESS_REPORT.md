# Phase 2 Readiness Report & Critical Architecture Decisions

**Date:** 2026-12-09
**Target Stack:** Next.js 16 App Router · Supabase Auth · Supabase PostgreSQL + RLS · Supabase Storage · Server Actions / Route Handlers

---

## 1. Critical Architecture Decisions (A–J)

### A. Individual Card Ownership vs. Organization Card Ownership
- **Current State (`src/types/card.ts:164-170`):** `BusinessCard` has `ownerId: string`, `organizationId?: string`, and `accountType: "individual" | "organization"`. This overloads `ownerId` and lacks clarity when an admin creates a card for an employee.
- **Recommendation:** Separate **owner** from **assignee**:
  - `ownership_type`: `'individual' | 'organization'`
  - `owner_user_id`: non-null for `individual` cards; null (or creator audit `created_by`) for `organization` cards
  - `organization_id`: non-null when `ownership_type = 'organization'`
  - `assigned_member_id` (nullable FK to `organization_memberships.id`): identifies which employee the card represents while the organization owns the asset.
  - Database `CHECK` constraint enforces `(ownership_type = 'individual' AND owner_user_id IS NOT NULL AND organization_id IS NULL) OR (ownership_type = 'organization' AND organization_id IS NOT NULL)`.

### B. Employee Card Ownership When an Employee Leaves an Organization
- **Current State:** `TeamMember.cardId` (`src/types/domain.ts:154`) is a loose reference; `mockTeamService.removeMember` (`team.mock.ts:45`) deletes the member row without handling their card, QR code, or leads.
- **Recommendation:**
  - Organization-owned cards (`ownership_type = 'organization'`) remain **strictly owned by the organization**.
  - On employee removal / offboarding:
    1. Immediately set `organization_memberships.status = 'removed'` and `removed_at = now()`.
    2. Transition the employee's assigned card to `status = 'unpublished'` (or `archived`) OR reassign `assigned_member_id` to another teammate (keeping company QR/NFC hardware alive if desired), while retaining leads inside the org workspace.
    3. Optionally allow an explicit **"Clone/Transfer Personal Copy"** workflow (admin-approved) that duplicates non-proprietary profile fields into a new `individual` draft for the departing user, without transferring org leads or company slug.

### C. Draft Editing and Immutable Published Snapshots
- **Current State:** `SimpleCardEditor` (`simple-editor.tsx:47`) and `AdvancedCardEditor` (`advanced-editor.tsx:237`) overwrite the single `BusinessCard` record directly.
- **Recommendation:** Implement a dual-record model:
  - `business_cards`: stable identity record (`id`, `slug`, `ownership_type`, `organization_id`, `owner_user_id`, `status`, `visibility`, `current_published_snapshot_id`, `version`).
  - `card_drafts`: mutable working copy (`card_id`, `payload` / normalized tables, `template_id`, `template_version`, `theme_overrides`, `updated_at`, `updated_by`).
  - `card_published_snapshots`: **immutable, append-only** snapshots created only on explicit `Publish` (`id`, `card_id`, `version_number`, `template_id`, `template_version`, `snapshot_json`, `published_at`, `published_by`).
  - `/v/[slug]` reads **only** from `card_published_snapshots` joined with `business_cards` (`status = 'published' AND visibility <> 'private'`). Draft edits never affect the live card until published.

### D. Template Versioning and Backwards Compatibility
- **Current State:** `TEMPLATE_REGISTRY` (`src/features/templates/registry.ts`) defines `version: "1.0.0"`, `BusinessCard` has only `templateId: string`, and `TEMPLATE_RENDERERS` (`renderers/index.tsx`) keys only by `template.id`.
- **Recommendation:**
  - Store both `template_id` and `template_version` (`semver`, e.g., `"1.0.0"`) on `card_drafts` and `card_published_snapshots`.
  - Keep template metadata in Postgres (`templates`, `template_versions`) while keeping React renderers in trusted versioned code (`renderers["aurora@1.0.0"]` or major-version key `"aurora@v1"` -> fallback to latest compatible v1 renderer).
  - Never mutate a breaking layout change under an existing major version; publish `"2.0.0"` as a new `template_versions` row and render older snapshots with their pinned major renderer or a deterministic token/section migration adapter.
  - Note on Admin Template Creation (`src/app/admin/templates/page.tsx`): Admin UI can configure preset token/layout variants built atop existing **registered base renderer layouts** (`base_renderer_id`, e.g. `cover-centered`, `split`, `editorial`) rather than arbitrary React code.

### E. Public Card Slug Changes and Old URL Redirects
- **Current State:** `CardWizard` allows editing `slug`; `mockCardService.isSlugAvailable` checks active cards only (`card.mock.ts:97`).
- **Recommendation:**
  - Create `card_slug_history` (`slug`, `card_id`, `is_current`, `created_at`, `retired_at`).
  - Enforce global case-insensitive uniqueness across **both** active slugs and non-expired historical slugs (plus a reserved-words list: `admin`, `dashboard`, `api`, `login`, `signup`, `v`, `templates`, `pricing`, etc.).
  - When a card's slug changes, insert the previous slug with `is_current = false` and have `/v/[slug]/page.tsx` issue a permanent `redirect()` (308/301) to `/v/${currentSlug}` whenever `currentCard.status === 'published' && currentCard.visibility !== 'private'`.
  - Lock slug edits or require explicit warning in UI because printed NFC/QR physical assets depend on the slug.

### F. Public, Unlisted, and Private Card Access
- **Current State (`src/types/card.ts:10`, `src/app/v/[slug]/page.tsx:31,42`):**
  - `public` + `published`: visible at `/v/[slug]`, indexed by search engines (`robots: index, follow`), included in `generateStaticParams` / sitemap.
  - `unlisted` + `published`: visible at `/v/[slug]`, `robots: noindex, nofollow`, excluded from public directories/sitemaps.
  - `private` (or `status !== 'published'`): `getPublishedBySlug` returns `null` -> 404.
- **Recommendation for Phase 2:**
  - Keep `public` and `unlisted` public-readable via a narrow Postgres `SECURITY DEFINER` view/RPC or RLS `SELECT` policy that exposes **only** published snapshot fields (never `owner_user_id`, `stats`, internal notes, or private contacts if masked).
  - For `private` or `draft` cards, allow access **only** to authenticated owners / authorized organization members via `/dashboard/cards/[cardId]/preview` (authenticated route) — or `/v/[slug]` when authenticated as owner (with a clear "Private Preview" banner and `Cache-Control: private, no-store`).
  - Persist the `indexPublic` and `showPhoneMask` settings currently stubbed in `src/app/dashboard/settings/page.tsx:29-30` directly onto `business_cards` / `card_published_snapshots`.

### G. Organization-Level and User-Level Permissions
- **Current State:** `User.role` (`"user" | "super_admin"`) and `TeamRole` (`"owner" | "admin" | "manager" | "employee"`). Navigation filtering happens only in client/layout (`navigation.ts:172`).
- **Recommendation:**
  - User-level platform role (`super_admin`) must live in an immutable server-only claim/table (`platform_admins` or `profiles.platform_role` guarded by service role — never user-editable via `UPDATE profiles`).
  - Organization permissions must be stored in `organization_memberships` (`role`, optional `department_id`) and enforced via PostgreSQL RLS helper functions (`is_org_member(org_id)`, `has_org_role(org_id, array['owner','admin'])`) and Next.js Server Action / Route Handler checks:
    - `owner`: full org lifecycle, billing, custom domains, delete org, transfer ownership.
    - `admin`: manage members, invitations, org branding, templates, integrations, all org cards & leads.
    - `manager`: manage cards & leads within assigned `department_id` (cannot edit billing/domains/admin roles).
    - `employee`: edit own assigned card (subject to org template lock) and view own card leads/analytics only.

### H. Media Storage Authorization
- **Current State:** `FileUploader` returns ephemeral `blob:` URLs; no storage buckets exist.
- **Recommendation:**
  - Use two Supabase Storage buckets:
    1. `public-card-media` (public CDN read for published avatars, covers, logos, product/gallery images, partitioned by `{tenant_type}/{tenant_id}/{card_id}/{asset_id}.{ext}`; write/delete restricted by Storage RLS to authenticated owner/org admin).
    2. `private-workspace-assets` (signed URLs only for bulk CSV imports, invoices, NFC print proofs, support attachments).
  - Issue short-lived signed upload URLs from a validated Next.js API/Server Action that enforces quota, raster-only MIME types (`image/png`, `image/jpeg`, `image/webp` — block SVG), and file size limits before writing a `media_assets` record.

### I. Subscription Entitlement Architecture
- **Current State:** `PLANS` (`src/config/plans.ts`) stores `entitlements` in TypeScript; billing mock tracks `Subscription` globally.
- **Recommendation:**
  - Store canonical plan definitions (`plans`) and active tenant subscriptions (`subscriptions` keyed by `owner_user_id` OR `organization_id`, never both) in PostgreSQL.
  - Resolve effective entitlements server-side via a cached helper / SQL function `get_tenant_entitlements(tenant_id)` that returns numeric limits and feature booleans, plus live usage counts (`cards_count`, `seats_used`, `monthly_leads_count`, `domains_count`).
  - Enforce entitlements at **mutation boundaries** (Postgres RLS / triggers or Server Actions): e.g., prevent creating card #2 on Free plan, publishing with a `premium` template on Free plan, adding a custom domain on Pro plan, or adding seat #26 on Business plan.

### J. Multi-Currency and Internationalization Readiness
- **Current State:** `src/config/plans.ts` supports `INR` & `USD` display switching; `src/types/domain.ts:173` declares `INR | USD | EUR | GBP | AED`; `src/mocks/users.ts` lists 7 countries and 6 languages (`en`, `hi`, `mr`, `ta`, `te`, `bn`).
- **Recommendation:**
  - **Currency:** Store prices in **minor units** (`amount_minor: integer`, e.g., `29900` paise for ₹299) alongside `currency_code` (`ISO 4217`) in `plan_prices`, `payments`, `invoices`, and `nfc_orders`. Freeze price/currency on `subscriptions` at checkout so catalog updates don't silently alter existing renewals.
  - **i18n:** Adopt a typed message catalog (`next-intl` or lightweight JSON dictionaries keyed by `locale`) for UI chrome, and add optional `locale` + `card_translations` JSONB on `BusinessCard` if multi-language public cards are required in Phase 2/3.

---

## 2. Recommended Phase 2 Migration Sequence

1. **Step 1 — Auth, Profiles & Platform Admin Guard:** Configure `@supabase/ssr`, `src/proxy.ts` / `middleware.ts`, `profiles` table + trigger on `auth.users`, and `platform_admins` isolation.
2. **Step 2 — Organizations, Memberships, Departments & Invitations:** Create org tables + RLS helper functions (`is_org_member`, `has_org_role`), replacing `DEMO_ORGANIZATION` & `DEMO_TEAM_ROLE`.
3. **Step 3 — Templates & Template Versions:** Seed `template_categories`, `templates`, and `template_versions` from `TEMPLATE_REGISTRY`; update marketplace/wizard/editors to read via `services.templates`.
4. **Step 4 — Cards, Drafts, Published Snapshots & Slug History:** Deploy `business_cards`, `card_drafts`, `card_published_snapshots`, normalized child tables (or validated JSONB + child tables for services/products/leads), and `card_slug_history`.
5. **Step 5 — Media Assets & Supabase Storage RLS:** Create buckets, `media_assets` table, signed upload endpoint, and add Supabase host to `next.config.ts` `images.remotePatterns`.
6. **Step 6 — Leads, Contacts, Notifications & Analytics Ingestion:** Deploy `leads`, `lead_notes`, `contacts`, `notifications`, and partitioned `analytics_events` + daily rollup views/RPCs.
7. **Step 7 — Plans, Subscriptions, Entitlement Enforcement & Billing Hooks:** Deploy `plans`, `plan_prices`, `subscriptions`, `invoices`, `payments`, `coupons`, `nfc_orders`, and server-side entitlement checks.
8. **Step 8 — Custom Domains, Integrations, Audit Logs & Support:** Add `custom_domains`, `integrations` (encrypted credentials via Vault/server-only), `support_tickets`, `audit_logs`, and rate limiting (Upstash/Edge/Postgres).

---

## 3. Phase 2 Prerequisites Checklist

- [ ] Rotate the `SUPABASE_SECRET_KEY` that was pasted in earlier chat history and update `.env.local` & production env.
- [ ] Configure `src/lib/supabase/{client,server,admin}.ts` ensuring `SUPABASE_SECRET_KEY` is marked `import "server-only"`.
- [ ] Add `src/middleware.ts` (or Next 16 `proxy.ts`) refreshing Supabase sessions and protecting `/dashboard/*`, `/admin/*`, `/onboarding`.
- [ ] Update `next.config.ts` `images.remotePatterns` with `yvuluwssvmpsyaxaqlww.supabase.co` and confirm whether `experimental.turbopackPluginRuntimeStrategy` is only needed for restricted build sandboxes.
- [ ] Implement server-side Zod schemas covering every card/theme/enquiry/admin mutation.
- [ ] Add missing automated tests (ownership, RLS policy tests via pgTAP/integration, snapshot isolation, slug redirects, concurrency).
