# Business Smart Card — Phase 2B Supabase Integration Guide

This guide documents exact integration points to swap `ACTIVE_SERVICE_PROVIDER` in `src/services/index.ts` from `"mock"` to `"supabase"` without rewriting UI components.

---

## 1. Supabase SSR Client Architecture

1. Install `@supabase/supabase-js` and `@supabase/ssr`.
2. Implement two strictly separated client factories:
   - `src/lib/supabase/browser.ts` — `createBrowserClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)` for client-safe authenticated queries and auth UI actions.
   - `src/lib/supabase/server.ts` (`import "server-only";`) — `createServerClient` bound to Next.js `cookies()` inside Server Components, Server Actions, and Route Handlers, plus `src/lib/supabase/admin.ts` (`SUPABASE_SERVICE_ROLE_KEY`) restricted exclusively to privileged webhook handlers and admin actions verified via `assertPlatformRole`.
3. Add `src/proxy.ts` / Next middleware to refresh Supabase Auth tokens on `/dashboard/:path*` and `/admin/:path*`, redirecting unauthenticated requests to `/login`.

## 2. Environment Variables Required

Configure locally in `.env.local` (never commit real keys):
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only — omit `NEXT_PUBLIC_`)

## 3. Database & Ownership Mapping

| Contract / Table | Key PostgreSQL Constraints & RLS Expectations |
| :--- | :--- |
| `profiles` (`auth.users.id` FK) | `id` matches `auth.uid()`. `platform_role` readable by owner/super_admin, never client-writable. |
| `organizations` & `organization_memberships` | Unique `(organization_id, user_id)`. RLS checks active membership; `offboardMember` revokes membership row and applies card disposition in one DB transaction/RPC. |
| `cards` (`CardIdentity`) | Separates `ownership_type` (`individual` vs `organization`), `owner_id`, `organization_id`, `assigned_member_id`, canonical `slug` (unique). |
| `card_drafts` (`CardDraft`) | `card_id` unique FK + integer `revision` for optimistic locking (`WHERE card_id = $1 AND revision = $expected`). |
| `published_card_snapshots` (`PublishedCardSnapshot`) | Immutable append-only snapshots created by `publish` RPC; public view `public_cards_view` exposes only `CardPublicView` columns for `status = 'published' AND visibility != 'private'`. |
| `card_slug_history` (`SlugResolution`) | Stores retired slugs pointing to `card_id` for HTTP 301/permanent redirect resolution in `/v/[slug]`. |
| `templates` & `template_versions` | Stores metadata tokens and `base_renderer_key` (`aurora`, `noir-luxe`, etc.). Never stores executable code or JSX. |
| `media_assets` (`MediaService`) | Private/public Supabase Storage buckets with MIME check (`image/png`, `image/jpeg`, `image/webp`) + server-side magic-byte inspection before `confirmUpload`. |
| `leads`, `lead_notes`, `contacts` | Authenticated `author_id = auth.uid()` enforced server-side / RLS; public enquiry `POST` rate-limited and insert-only via `EnquiryService`. |

## 4. Recommended Migration & Replacement Sequence

1. **Schema & RLS Migration:** Provision PostgreSQL tables, triggers, `slug_history`, `publish_card` RPC, and strict RLS policies for personal vs. organization tenants.
2. **Auth & Session Swap:** Implement `SupabaseAuthService` and `SupabaseSessionService` (`getCurrentUser` / `getCurrentContext` loading `profiles` + `organization_memberships`).
3. **Core Data Services:** Implement `SupabaseCardService` (`saveDraft`, `publish`, `resolveSlug`), `SupabaseTemplateService`, `SupabaseOrganizationService`, `SupabaseTeamService`.
4. **CRM, Media & Infra:** Implement `SupabaseLeadService`, `SupabaseContactService`, `SupabaseQrService`, `SupabaseDomainService`, `SupabaseMediaService`, `SupabaseNotificationService`, `SupabaseAccountService`.
5. **Admin & Billing Foundations:** Server-action protected `SupabaseAdminService`, followed in Phase 3 by Razorpay/Stripe checkout & webhook settlement.
6. **Provider Flip:** Bind `src/services/providers/supabase-provider.ts` into `src/services/index.ts`.

## 5. Security Verification Checklist for Phase 2B

- Automated RLS tests verifying cross-tenant card/lead/contact isolation (`user A` cannot read/write `user B` or `org X` records).
- Optimistic concurrency integration test confirming stale `expectedRevision` returns `CONFLICT`.
- File upload test verifying SVG and spoofed MIME headers are rejected server-side.
- Verify `/v/[slug]` queries `public_cards_view` directly and never exposes `owner_id` or `organization_id`.
