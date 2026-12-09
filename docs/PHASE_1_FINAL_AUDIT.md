# Phase 1 Final Architecture Audit — Business Smart Card

**Audit Date:** 2026-12-09
**Scope:** Read-only code-level audit of Phase 1 implementation prior to Phase 2 backend/database work
**Baseline Verified:** `npm run typecheck` (0 errors), `npm run lint` (0 errors, 0 warnings), `npm run test` (5 files, 13/13 Vitest tests passed)

---

## 1. Executive Verdict

**Verdict: READY FOR PHASE 2 WITH TARGETED REFACTORS (NO REWRITE NEEDED).**

Phase 1 delivers a clean, modular Next.js 16 App Router + TypeScript strict-mode frontend with well-separated domain types (`src/types/*`), centralized design tokens (`src/app/globals.css`), 16 distinct lazy-loaded template renderers (`src/features/templates/renderers/*`), safe link sanitisation (`src/lib/safe-url.ts`), and an async service-locator boundary (`src/services/index.ts`).

However, transitioning from single-user in-memory demo state to a production multi-tenant SaaS backed by Supabase + PostgreSQL RLS requires closing **5 P0 blockers** and **11 P1 gaps** identified directly in the codebase below.

---

## 2. Severity Legend

| Severity | Meaning |
| --- | --- |
| **P0** | Critical blocker — must be resolved before exposing real user data, auth, or multi-tenant storage in Phase 2 |
| **P1** | Must fix at the start of Phase 2 alongside database schema & auth wiring |
| **P2** | Should fix during Phase 2 before general availability |
| **P3** | Future enhancement (Phase 3+ / post-MVP scale) |

---

## 3. Codebase Inspection Summary (Verified From Source)

| Area | Inspected Files | Status & Evidence |
| --- | --- | --- |
| **Routes & Layouts** | `src/app/(marketing)/*`, `src/app/(auth)/*`, `src/app/onboarding/page.tsx`, `src/app/dashboard/**`, `src/app/admin/**`, `src/app/v/[slug]/page.tsx` | All 49 route patterns exist and build. **Gap [P0]:** No auth middleware (`middleware.ts`/`proxy.ts`), no server-side session/role enforcement in `src/app/dashboard/layout.tsx` or `src/app/admin/layout.tsx` (uses static `DEMO_SUPER_ADMIN`). |
| **Template Renderers & Registry** | `src/features/templates/registry.ts`, `tokens.ts`, `renderers/index.tsx`, `renderers/*.tsx`, `components/card-renderer.tsx`, `template-marketplace.tsx` | 16 distinct React renderers lazily loaded via `next/dynamic`. **Gaps [P1]:** `template-marketplace.tsx:31`, `card-wizard.tsx`, and `simple-editor.tsx` read `TEMPLATE_REGISTRY` synchronously instead of `services.templates`; `resolveTokens` (`tokens.ts:4-22`) does not enforce `isSafeHexColor()` on overrides; renderer ignores `template.version`. |
| **Domain Models** | `src/types/card.ts`, `src/types/template.ts`, `src/types/domain.ts` | Clean JSON-serializable `BusinessCard` without raw HTML/JS. **Gaps [P0/P1]:** No separation of `CardDraft` vs `PublishedCardSnapshot`; no `version`/optimistic concurrency field; no `SlugHistory`; `Organization.departments` is `string[]` (`domain.ts:139`); no offboarding/reassignment metadata for org cards. |
| **Simple & Advanced Editors** | `src/features/editor/simple-editor.tsx`, `src/features/editor/advanced-editor.tsx`, `src/features/cards/card-wizard.tsx` | Simple Editor manages local React state with `services.cards.update`; Advanced Editor provides `@dnd-kit` accessible DnD, 25-step Undo/Redo stack, `beforeunload` & confirm guards. **Gaps [P0/P1]:** Editors write directly to live card record (no draft/publish split); `edit/page.tsx` & `advanced-editor/page.tsx` do not verify card ownership; no autosave debounce or conflict detection. |
| **Public Card & QR** | `src/app/v/[slug]/page.tsx`, `src/features/templates/components/card-sections.tsx`, `src/features/qr/qr-manager.tsx`, `src/config/site.ts`, `src/lib/vcard.ts` | Mobile-first `/v/[slug]` uses `safe-url.ts` + `vcard.ts`. `QrManagerClient` encodes canonical `publicCardUrl(slug)` (`site.ts:24-26`) via `qrcode` PNG/SVG. **Gaps [P1/P2]:** No slug history redirects; `QrManagerClient` logo overlay is visual CSS only (not composited into exported PNG/SVG files); `vcard.ts` escapes `\n` but not `\r`; `unlisted` privacy toggles in `settings/page.tsx` are local-only. |
| **Leads, Contacts & Analytics** | `src/features/leads/*`, `src/features/analytics/analytics-client.tsx`, `src/services/mock/leads.mock.ts`, `analytics.mock.ts` | Leads inbox, notes, CSV export, and range-scaled analytics work cleanly in memory. **Gap [P1/P2]:** CSV exports do not neutralise spreadsheet formulas (`=`, `+`, `-`, `@`); no pagination on list APIs; no `AnalyticsEvent` ingestion contract. |
| **Team & Organization** | `src/features/team/*`, `src/app/dashboard/team/*`, `src/config/navigation.ts` | UI supports Owner/Admin/Manager/Employee roles, departments, invitations, and bulk CSV UI. **Gap [P0]:** `filterNavByRole(dashboardNav, DEMO_TEAM_ROLE)` (`dashboard/layout.tsx:33`) is UI-only; no server-side RBAC or multi-org switcher (`User.organizationId` is single optional string in `domain.ts:18`). |
| **Media Upload** | `src/components/shared/file-uploader.tsx`, `next.config.ts` | Local `URL.createObjectURL` preview with MIME + size checks. **Gaps [P1]:** `accept` includes `image/svg+xml` (stored XSS risk if served inline); `next.config.ts:13` only allows `images.unsplash.com`, not `yvuluwssvmpsyaxaqlww.supabase.co`; no `MediaAsset` DB contract or signed-upload service. |
| **Billing & Entitlements** | `src/config/plans.ts`, `src/features/billing/billing-client.tsx`, `src/types/domain.ts` | `PLANS` defines `free`, `pro`, `business`, `enterprise` with `entitlements` and INR/USD prices. **Gaps [P1]:** Entitlements are never checked in UI/services; `PriceTable` stores major units instead of minor units (paise/cents); no `NfcOrder` user-side service/UI. |
| **Admin Functionality** | `src/app/admin/**`, `src/services/mock/admin.mock.ts` | 14 admin routes exist and function against mock data. **Gaps [P0/P1]:** No `super_admin` gate; `admin/reports` & `admin/settings` lack service contracts; creating a template in `admin/templates` generates an ID with no matching entry in `TEMPLATE_RENDERERS`. |

---

## 4. Consolidated Findings Register

### P0 — Critical Blockers (Must Solve at Phase 2 Entry)
1. **P0-1 · Zero Route/Server Authorization & Missing Middleware (`src/app/dashboard/layout.tsx`, `src/app/admin/layout.tsx`, `[cardId]/edit/page.tsx`)** — Protected layouts and card editors have no authenticated session check, tenant membership check, or `super_admin` role verification.
2. **P0-2 · No Draft vs. Published Snapshot Separation (`src/types/card.ts`, `src/features/editor/*`, `src/app/v/[slug]/page.tsx`)** — Editing a `published` card mutates the same `BusinessCard` object that `/v/[slug]` renders. Phase 2 must separate mutable `card_drafts` from immutable `card_published_snapshots` so drafts never leak onto public URLs or break live cards mid-edit.
3. **P0-3 · Missing PostgreSQL Multi-Tenant Ownership & Offboarding Model (`src/types/card.ts`, `src/types/domain.ts`)** — `BusinessCard` has `ownerId` + `organizationId?`, and `TeamMember` has `cardId?`, without explicit ownership semantics (`individual` vs `organization`), employee offboarding/reassignment states, or multi-organization membership (`organization_memberships`).
4. **P0-4 · Unenforced CSS Token Sanitisation (`src/features/templates/tokens.ts:4-22`)** — `resolveTokens` merges user `CardThemeOverrides` without invoking `isSafeHexColor()` (`tokens.ts:25`), and `backgroundImageUrl` (`card.ts:155`) is unvalidated. Server-side Zod validation + `resolveTokens` sanitisation are mandatory before saving user themes to Postgres.
5. **P0-5 · Unsecured SVG Uploads in `FileUploader` (`src/components/shared/file-uploader.tsx:18`)** — Accepting `image/svg+xml` creates stored XSS risk once files are uploaded to Supabase Storage in Phase 2 unless restricted to raster formats (`png`, `jpeg`, `webp`) or served via sandboxed attachment headers.

### P1 — Must Fix Before / At Start of Phase 2
6. **P1-1 · Missing Service Contracts for 6 Implemented UI Modules** (`domains`, `integrations`, `settings`, `notifications`, `admin/reports`, `admin/settings`) — see `docs/SERVICE_CONTRACT_GAP_ANALYSIS.md`.
7. **P1-2 · Direct Imports of `TEMPLATE_REGISTRY` / `MOCK_CARDS` / `DEMO_USER` in Client Pages** (`template-marketplace.tsx:14,17`, `card-wizard.tsx:22`, `simple-editor.tsx:31`, `settings/page.tsx:17`).
8. **P1-3 · Missing `QrRecord` Type Placement & Service Layering** (`src/services/contracts.ts:49` imports `QrRecord` from `@/mocks/qr`).
9. **P1-4 · No `card_slug_history` & Redirect Resolution** — Changing `slug` breaks previously printed QR/NFC links.
10. **P1-5 · No Template Version Pinning on Cards** — `BusinessCard` stores `templateId` without `templateVersion`; future template layout updates could break existing published cards.
11. **P1-6 · No Optimistic Locking (`version` / `updatedAt` CAS) on Card Updates** — Simultaneous tabs or team admin + employee edits will silently overwrite each other.
12. **P1-7 · No Pagination / Cursor Contract on List Queries** (`cards`, `leads`, `contacts`, `admin/*`).
13. **P1-8 · No Rate Limiting / Bot Protection on Public Enquiry & Auth Endpoints** (`/v/[slug]` enquiry, `/login`, `/signup`, `/forgot-password`).
14. **P1-9 · `next.config.ts` Missing Supabase Storage `remotePatterns`** for `yvuluwssvmpsyaxaqlww.supabase.co`.
15. **P1-10 · Entitlements Not Enforced Server-Side or in UI** (`cards`, `teamSeats`, `customDomain`, `advancedEditor`, `templates: "free" | "all"`, `leadsPerMonth`).
16. **P1-11 · CSV Export Formula Injection & vCard `\r` Escaping** (`leads-client.tsx`, `contacts-client.tsx`, `admin/reports/page.tsx`, `vcard.ts`).

### P2 — Should Fix During Phase 2
17. **P2-1 · User-Facing Privacy Flags Not Persisted** (`settings/page.tsx:29-30`: `indexPublic`, `showPhoneMask`).
18. **P2-2 · QR Logo Overlay Not Baked Into Downloaded PNG/SVG** (`qr-manager.tsx:44-92` renders logo only as DOM `<img>` overlay, not inside downloaded PNG canvas / SVG XML).
19. **P2-3 · Pricing Amounts in Major Units** (`src/config/plans.ts` should migrate to minor units + tax/GST metadata for Razorpay/Stripe).
20. **P2-4 · Missing Normalized `Department` Entities & Multi-Org Membership Support**.
21. **P2-5 · Missing Automated Tests for Multi-Tenant Authz, Visibility, Draft/Snapshot Isolation, Slug Collision & Concurrency**.
22. **P2-6 · Missing `AnalyticsEvent` Ingestion & Aggregation Pipeline**.

### P3 — Future Enhancement
23. **P3-1 · Internationalization (`i18n`) Message Dictionaries & Multi-Language Card Variants** (currently `User.language` is stored as a selector string only).
24. **P3-2 · AI Identity Assistant** (currently badged "Coming Soon" on `/features` and `/admin/settings`).
25. **P3-3 · `cacheComponents` / Partial Prerendering Evaluation** (`next.config.ts` intentionally disables `cacheComponents` in Phase 1).
