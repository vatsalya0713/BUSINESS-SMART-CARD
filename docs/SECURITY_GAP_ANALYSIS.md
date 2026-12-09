# Security Gap Analysis — Business Smart Card (Phase 1 -> Phase 2)

**Date:** 2026-12-09
**Scope:** Application Security, XSS, URL Handling, Multi-Tenant Isolation, AuthZ, Storage, Privacy & Abuse Controls

---

## 1. Existing Security Strengths Observed in Phase 1
1. **No Raw HTML/JS Execution in Cards:** Card templates (`src/features/templates/renderers/*`) render pure structured `BusinessCard` fields through registered React components (`src/features/templates/components/card-renderer.tsx`), avoiding `dangerouslySetInnerHTML`.
2. **URL Protocol Allowlisting (`src/lib/safe-url.ts`):** `toSafeWebUrl` permits only `http:` / `https:` with a dotted hostname; `telHref`, `whatsappHref`, `mailtoHref`, and `directionsHref` reject `javascript:`, `data:`, and `vbscript:`.
3. **Secrets Hygiene:** `.env.local` is excluded via `.gitignore` (`.env*`), `SUPABASE_SECRET_KEY` has no `NEXT_PUBLIC_` prefix, and `next.config.ts` sets `poweredByHeader: false`.
4. **Private Route `noindex`:** `dashboard/layout.tsx`, `admin/layout.tsx`, `(auth)/layout.tsx`, `onboarding/page.tsx`, and `unlisted` `/v/[slug]` cards set `robots: { index: false, follow: false }`.

---

## 2. Identified Security Gaps & Required Controls

### Gap S-1 [P0] — Absence of Server-Side Authentication & Authorization
- **Evidence:**
  - `src/app/dashboard/layout.tsx:25` unconditionally loads `DEMO_USER` via `services.session.getCurrentUser()`.
  - `src/app/admin/layout.tsx:31` unconditionally passes `DEMO_SUPER_ADMIN` (`src/mocks/users.ts:39`) and renders all 14 admin routes with no session or role check.
  - `src/app/dashboard/cards/[cardId]/edit/page.tsx:12` & `advanced-editor/page.tsx:12` fetch any `cardId` via `services.cards.getById(cardId)` without verifying `ownerId` or organization membership.
  - `src/app/dashboard/team/layout.tsx` & `src/config/navigation.ts:172` hide menu items based on `DEMO_TEAM_ROLE` in UI only (`filterNavByRole`).
- **Required Phase 2 Enforcement:**
  - Next.js `middleware.ts` (or `proxy.ts`) refreshing Supabase SSR cookies and redirecting unauthenticated requests from `/dashboard/*`, `/admin/*`, `/onboarding`.
  - Server-side `requireUser()` and `requireSuperAdmin()` (backed by `platform_admins` table, **never** user-editable `profiles` columns) in layouts, Server Actions, and API Route Handlers.
  - PostgreSQL RLS policies enforcing tenant isolation on every table (`business_cards`, `card_drafts`, `leads`, `contacts`, `qr_codes`, `custom_domains`, `media_assets`, `analytics_events`, `subscriptions`).

### Gap S-2 [P0] — Unvalidated CSS Theme Overrides (`resolveTokens`)
- **Evidence:** `src/features/templates/tokens.ts:4-22` merges `card.theme` (`primaryColor`, `accentColor`, `backgroundColor`, `surfaceColor`, `textColor`, `headingFont`, `bodyFont`, etc.) directly into CSS properties (`token-styles.ts:42,51,90`). Although `isSafeHexColor()` is defined on `tokens.ts:25`, it is **never called** inside `resolveTokens()`! Furthermore, `CardThemeOverrides.backgroundImageUrl` (`src/types/card.ts:155`) is not yet guarded.
- **Risk:** If Phase 2 persists user-supplied `theme` JSONB, a malicious `primaryColor` containing CSS syntax (e.g., `#000; ...` or `url(...)` inside `linear-gradient(...)`) or an arbitrary `backgroundImageUrl` could trigger CSS injection or tracking pixels.
- **Fix Required:**
  1. Enforce `isSafeHexColor()` inside `resolveTokens()` for every color token, falling back to `template.tokens.*` if invalid.
  2. Enforce a strict Zod schema on `CardThemeOverrides` server-side before database writes (`z.enum(...)` for fonts/radii/buttons/spacing/borders/shadows; regex `^#[0-9a-fA-F]{6}$` for colors; allowlisted storage domain via `toSafeWebUrl` for `backgroundImageUrl`).

### Gap S-3 [P0] — SVG Upload XSS Vector in `FileUploader`
- **Evidence:** `src/components/shared/file-uploader.tsx:18` sets `accept = "image/png,image/jpeg,image/svg+xml,image/webp"`.
- **Risk:** Accepting `image/svg+xml` for user avatars, logos, or QR center overlays introduces stored XSS if an SVG containing `<script>` or `onload=` handlers is served from the same origin or opened directly in a browser tab.
- **Fix Required:** Restrict user-uploaded raster media (`avatar`, `cover`, `product`, `gallery`) to `image/png`, `image/jpeg`, `image/webp`. If SVG logos are ever supported in QR/branding, validate/sanitize server-side (strip scripts/event handlers/foreignObject) or convert to raster PNG, and verify magic bytes server-side before Supabase Storage commit.

### Gap S-4 [P1] — Public vs. Private Data Leakage Surface
- **Evidence:** `src/app/v/[slug]/page.tsx` renders `BusinessCard`, which currently bundles `stats` (`views`, `scans`, `leads`, `saves`) and `ownerId` inside the same `BusinessCard` type (`src/types/card.ts:164,183`).
- **Risk:** If a Supabase query fetches `select *` from `business_cards` into a Client Component (`BusinessCardRenderer`), private stats, `ownerId`, or `organizationId` could be serialized into the RSC payload of `/v/[slug]`.
- **Fix Required:**
  - In Phase 2, `/v/[slug]` MUST query only a dedicated `public_card_snapshots` projection (`CardPublicView` DTO) that omits `ownerId`, `stats`, internal settings, and masked phone numbers when `mask_phone_when_unlisted` is enabled.
  - Ensure `Card` list queries (`listPublishedSlugs`) exclude `private` and `unlisted` cards from `sitemap.xml` and `generateStaticParams`.

### Gap S-5 [P1] — CSV Formula Injection & vCard CRLF Injection
- **Evidence:**
  - `src/features/leads/leads-client.tsx:76`, `src/features/leads/contacts-client.tsx:74`, `src/app/admin/reports/page.tsx:31` build CSV strings using `"${String(v).replace(/"/g, '""')}"`.
  - `src/lib/vcard.ts:7` escapes `\`, `\n`, `,`, `;`, but does not strip `\r`.
- **Risk:** A visitor submitting an enquiry starting with `=CMD(...)`, `+1`, `-1`, or `@SUM(...)` into `/v/[slug]` could trigger formula execution when an admin exports Leads to CSV and opens it in Excel. A `\r` inside a field could inject extra vCard properties.
- **Fix Required:**
  - Prefix CSV cell values matching `/^[=+\-@\t\r]/` with a leading apostrophe (`'`).
  - Strip `\r` (`value.replace(/\r/g, "")`) in `src/lib/vcard.ts` before escaping `\n`.

### Gap S-6 [P1] — Missing Rate Limiting & Anti-Abuse on Public Endpoints
- **Evidence:** `mockEnquiryService.submit` (`src/services/mock/misc.mock.ts:35-44`), `mockAuthService`, and future `/v/[slug]` analytics event endpoints have no throttling or spam protection.
- **Required Phase 2 Controls:**
  - IP + card-slug sliding-window rate limiting on `/api/enquiries` and `/api/analytics/events`.
  - Optional CAPTCHA / Turnstile verification when an IP crosses threshold, plus duplicate submission debouncing.
  - Strict payload size limits on enquiry messages and card JSONB patches.

### Gap S-7 [P1] — Super Admin & Impersonation Auditability
- **Evidence:** `src/app/admin/**` performs mutations (`updateUserStatus`, `refundPayment`, `updateNfcOrderStatus`, `updateTemplate`) without recording an audit log entry (`admin.mock.ts` does not append to `MOCK_AUDIT_LOGS` on mutations).
- **Required Phase 2 Control:** Every admin action and destructive org action must run inside a server-side transaction or trigger that writes an immutable row to `audit_logs` (`actor_user_id`, `action`, `resource_id`, `ip`, `before_json`, `after_json`).

---

## 3. PostgreSQL RLS Policy Matrix (Required for Phase 2)

| Table | `SELECT` | `INSERT` | `UPDATE` / `DELETE` |
| --- | --- | --- | --- |
| `profiles` | Own profile (`auth.uid() = id`) + shared org teammates (safe columns) | Trigger on `auth.users` | Own profile (`auth.uid() = id`), excluding privileged fields |
| `platform_admins` | `service_role` / self-check RPC only | `service_role` only | `service_role` only |
| `organizations` | Active members (`is_org_member(id)`) | Authenticated user (becomes `owner`) | `has_org_role(id, ['owner','admin'])` |
| `organization_memberships` | Active members of same org | `owner` / `admin` | `owner` / `admin` (cannot demote last `owner`) |
| `business_cards` & `card_drafts` | Individual `owner_user_id = uid`; or Org `owner`/`admin`; or `manager` in dept; or `employee` if `assigned_member_id` | Quota-checked owner or org `owner`/`admin` | Owner or authorized org role (respecting org `locked_fields`) |
| `card_published_snapshots` | Anyone if parent card `status = 'published' AND visibility IN ('public','unlisted')`; else owner/org | Owner or authorized org role (server/RPC) | Immutable (append-only; no `UPDATE`) |
| `leads` & `lead_notes` | Card owner or org `owner`/`admin`/`manager` (dept) or assigned employee | Anyone (`anon`) ONLY via validated RPC/API on `published` cards with `enquiry` enabled | Card owner / org `owner`/`admin`/manager |
| `contacts` | `owner_user_id = uid` or org workspace member | Owner / org member | Owner / org member |
| `analytics_events` | **No direct anon SELECT.** Aggregated reads via owner/org RPCs | Anyone (`anon`) ONLY via validated ingestion endpoint | Immutable (no `UPDATE`/`DELETE`) |
| `subscriptions`, `invoices`, `payments` | Billing owner (`user_id = uid` or org `owner`/`admin`) | `service_role` (Stripe/Razorpay webhook) only | `service_role` only |
| `audit_logs` | `platform_admins` (and org `owner`/`admin` for org-scoped events) | `service_role` / DB triggers only | Immutable |
