# Business Smart Card — Phase 2D Real Lead Management, Contacts & Mini CRM Report

**Date:** 2026-12-10
**Scope:** Real Lead Capture, Pipeline Management, Notes, Activity Timeline, Follow-ups, Contacts Management, In-App Notifications & Authorized Formula-Safe CSV Export
**Hosted Database Status:** **NO REMOTE MUTATIONS EXECUTED.** Existing migrations `202612090001`–`202612090007` remain untouched on hosted Supabase (`yvuluwssvmpsyaxaqlww`). Local additive migrations `202612090008_card_engine_publish_and_storage.sql` and `202612090009_leads_contacts_crm.sql` are staged locally and verified with PGlite, awaiting explicit human authorization before pushing.

---

## Overall Phase 2D Verdict

| Module / Capability | Honest Status | Verification Basis |
| :--- | :--- | :--- |
| Public Card Enquiry Form + Security/Spam Guards | **COMPLETE** *(local + PGlite + Vitest + Mock E2E)* | Validated Zod input (`enquiryInputSchema`), byte limit, honeypot, consent, rate limits, duplicate hash (`10m`), private/draft/unpublished rejection in `submit_public_card_enquiry` RPC (`0009`). |
| Lead Pipeline, Statuses, Priorities, Notes, Timeline & Follow-ups | **COMPLETE** *(local + PGlite + Vitest)* | Full Postgres persistence in `leads`, `lead_notes`, `lead_activities`, `lead_followups` via `supabaseServerLeadService`. |
| Multi-Tenant Lead Assignment & Organization RBAC | **COMPLETE** *(local + PGlite + Vitest)* | Cross-org composite FK `fk_leads_assigned_member_same_org`, manager+ assignment enforcement, `viewer` read-only, `employee` assigned-only, outsider denied. |
| Contacts Management & Safe Lead-to-Contact Conversion | **COMPLETE** *(local + PGlite + Vitest)* | Individual & org contacts (`contacts`), strict normalized email/phone duplicate detection (`findDuplicates`, zero silent name-based merges), explicit link-or-create conversion flow. |
| In-App Notifications (`notifications` table + `AppTopbar`) | **COMPLETE** *(local + PGlite + Vitest)* | Recipient-scoped RLS (`recipient_user_id = auth.uid()`), automatic inserts on public enquiry, assignment, status update, and follow-up scheduling; click-to-read + mark-all-read UI. |
| Authorized Formula-Safe CSV Export (`leads` & `contacts`) | **COMPLETE** *(local + Vitest)* | Server-side session & filter scoping + `buildCsvString()` neutralizing `=`, `+`, `-`, `@`, `\t`, `\r`. |
| External Email / WhatsApp Lead Alert Delivery | **NOT IMPLEMENTED** | Intentionally omitted (no email/WhatsApp provider configured yet); explicitly surfaced in UI without fake success. |
| Analytics Event Ingestion, Billing, NFC Orders, Domains, Integrations | **NOT IMPLEMENTED** *(deferred to future phases)* | Remains cleanly isolated behind `supabaseDeferred*` fail-closed adapters. |

---

## 1. Initial Audit Findings

Before Phase 2D implementation:
1. Phase 2C card lifecycle modules (`card.supabase.ts`, `card.actions.ts`, `media.supabase.ts`, `media.actions.ts`, editors, public `/v/[slug]`) passed `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` with no blockers to CRM integration.
2. Leads, contacts, enquiries, and notifications in Supabase mode were routed to fail-closed stubs in `src/services/providers/supabase-deferred-services.ts`.
3. `src/types/domain.ts` and `src/lib/validations/lead.schema.ts` omitted `proposal_sent` status, `LeadPriority`, `subject`, `preferredContactMethod`, `consent`, `LeadActivity`, and `LeadFollowup`, and had a source enum mismatch (`card_enquiry` vs `enquiry_form`).
4. `src/app/dashboard/leads/page.tsx` queried only `cards.list({ ownerId: user.id })`, excluding organization cards accessible to the member, and lacked `/dashboard/leads/[leadId]`.
5. `LeadsClient`, `ContactsClient`, and `AppTopbar` contained Phase 1 CSV browser-only helpers (`"leads-demo.csv"`, `"Demo"` badge, `"(demo)"` toasts) without server authorization checks.

---

## 2. Existing Reusable Functionality Preserved

- **Trusted Card Engine & Public View (`0005`–`0008`):** Anonymous public routing reads strictly `public_published_cards` and `card_slug_history`.
- **Rate Limiter Provider (`src/lib/server-only/rate-limit.ts`):** Sliding-window `checkRateLimitAsync` separating `local-process` from distributed Redis/Upstash providers.
- **CSV Formula Injection Neutralizer (`src/lib/csv.ts`):** `sanitizeCsvCell` and `buildCsvString` reused identically on both server exports.
- **Safe URL Utilities (`src/lib/safe-url.ts`):** `telHref`, `whatsappHref`, and `mailtoHref` enforced on all Lead Detail and Contact action links.
- **All Phase 1 Mock Flows:** `src/services/mock/leads.mock.ts` and `src/mocks/leads.ts` upgraded to satisfy extended CRM contracts while passing existing E2E and Phase 2A mock tests.

---

## 3. New CRM Features Implemented

1. **Enhanced Public Business Card Enquiry (`src/features/templates/components/card-sections.tsx`):**
   - Captures `name`, `phone`, `email`, optional `company`, `subject`, `preferredContactMethod` (`phone | whatsapp | email`), `message`, explicit `consent` checkbox, and hidden `websiteHoneypot` input.
   - Detects URL source parameters (`?src=qr` / `?source=qr_code` / `referral`) vs default `public_website`.
   - Preserves clean mock demo messages only when `isSupabaseProviderEnabled()` is `false`.
2. **Full Lead Pipeline & Management Dashboard (`/dashboard/leads` — `src/features/leads/leads-client.tsx`):**
   - Real KPI metrics computed from persisted leads (`Total`, `New`, `Contacted`, `Qualified / Proposal`, `Converted`, `Lost`, `Pending Follow-ups`).
   - Search, 6-stage `status` filter (`new`, `contacted`, `qualified`, `proposal_sent`, `converted`, `lost`), `priority` filter (`low`, `medium`, `high`, `urgent`), `source` filter, card filter, date range filter (`all | 7d | 30d | 90d`), sort modes (`newest | oldest | priority | next_followup`), pending follow-up toggle, and 12/page pagination.
   - Manual Lead logging modal, Lost Reason capture dialog, Delete confirmation modal, and Server-Backed `Export CSV`.
3. **Dedicated Lead Detail Workspace (`/dashboard/leads/[leadId]` — `src/features/leads/lead-detail-client.tsx`):**
   - Pipeline stage & priority dropdowns, validated Call / WhatsApp / Email buttons, organization member assignment control (manager+), Follow-up scheduler with Complete/Cancel actions, Internal Notes composer, full `lead_activities` audit timeline, Lost Reason workflow, and Safe Convert-to-Contact modal checking normalized email/phone duplicates before creating or linking contacts.
   - Explicitly displays that in-app notifications are active while external Email/WhatsApp notifications remain `NOT_IMPLEMENTED`.
4. **Contacts Address Book (`/dashboard/contacts` — `src/features/leads/contacts-client.tsx`):**
   - Full CRUD (`create`, `view` sheet, `edit`, `ConfirmDialog` `delete`), workspace ownership support (personal or writable org), linked business card selector, normalized duplicate email/phone warning prompt (never merging automatically on name alone), filters (`search`, `source`, `card`), pagination, and authorized CSV export.
5. **Real In-App Notifications (`src/components/layout/app-topbar.tsx`, `src/app/dashboard/layout.tsx`, `src/features/dashboard/overview-client.tsx`):**
   - Notification bell reads persisted unread alerts, supports mark-read on click (navigating cleanly to `href`) and `"Mark all read"`, and hides `"Demo"` badge in Supabase mode.
   - Dashboard Overview renders real `Recent Leads` in both Supabase and mock modes with direct links to `/dashboard/leads/[leadId]`.

---

## 4. Database Changes (`supabase/migrations/202612090009_leads_contacts_crm.sql`)

> **CRITICAL NOTICE:** Migration `0009` was created and tested locally with PGlite only. It has **NOT** been applied to hosted Supabase (`yvuluwssvmpsyaxaqlww`).

### Tables, Constraints & RPC Added
1. `public.contacts`: Individual or organization ownership CHECK (`chk_contacts_ownership`), generated `email_normalized` and `phone_normalized` columns + partial indexes for fast scoped deduplication, `business_card_id` optional FK (`ON DELETE SET NULL`), `updated_at` trigger.
2. `public.leads`: Ownership CHECK (`chk_leads_ownership`), composite cross-org FK `fk_leads_assigned_member_same_org (organization_id, assigned_member_id) REFERENCES organization_memberships (organization_id, id) ON DELETE SET NULL`, immutability trigger `trg_prevent_lead_ownership_transfer`, dedupe hash index `(business_card_id, dedupe_hash, created_at DESC)`, statuses (`new`, `contacted`, `qualified`, `proposal_sent`, `converted`, `lost`), priorities (`low`, `medium`, `high`, `urgent`), `updated_at` trigger.
3. `public.lead_notes`: Lead-scoped internal notes (`author_user_id`, `author_name`, `note`) + `updated_at` trigger.
4. `public.lead_activities`: Append-only timeline (`lead_created`, `status_changed`, `priority_changed`, `assigned`, `note_added`, `followup_scheduled`, `followup_completed`, `converted_to_contact`, `marked_lost`).
5. `public.lead_followups`: Persisted scheduled reminders (`assigned_member_id`, `scheduled_at`, `status` in `pending | completed | cancelled`, `notes`) + `updated_at` trigger.
6. `public.notifications`: Recipient-scoped in-app alerts (`recipient_user_id`, `organization_id`, `lead_id`, `title`, `body`, `category`, `href`, `read`).
7. **RPC `public.submit_public_card_enquiry(...)`:** `SECURITY DEFINER` (`SET search_path = public, auth`), callable by `anon, authenticated`; resolves only `published` cards with `public` or `unlisted` visibility (plus `card_slug_history`), rejects private/draft/unpublished (`P0002`), rejects duplicate submissions within 10 minutes (`23505`), inherits card ownership, records `lead_created` activity, and creates in-app `notifications` for the owner or active org `owner | admin | manager` + assigned member.

### Rollback Considerations
Migration `0009` adds strictly net-new tables, helper functions, policies, and RPCs without modifying any existing `0001`–`0008` table columns. If rollback is ever needed before CRM data is live:
```sql
DROP FUNCTION IF EXISTS public.submit_public_card_enquiry(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT);
DROP TABLE IF EXISTS public.notifications, public.lead_followups, public.lead_activities, public.lead_notes, public.leads, public.contacts;
DROP FUNCTION IF EXISTS public.can_notify_for_lead(UUID, UUID, UUID);
DROP FUNCTION IF EXISTS public.can_edit_contact(UUID, UUID);
DROP FUNCTION IF EXISTS public.can_read_contact(UUID, UUID);
DROP FUNCTION IF EXISTS public.can_delete_lead(UUID, UUID);
DROP FUNCTION IF EXISTS public.can_edit_lead(UUID, UUID);
DROP FUNCTION IF EXISTS public.can_read_lead(UUID, UUID);
DROP FUNCTION IF EXISTS public.prevent_arbitrary_lead_ownership_transfer();
```

---

## 5. RLS Policies & Security Controls

- **Anonymous Lockout:** `REVOKE ALL` from `PUBLIC, anon` across `contacts`, `leads`, `lead_notes`, `lead_activities`, `lead_followups`, `notifications`. Verified in PGlite that `anon` queries fail with `permission denied`.
- **Snapshot-Safe Inline Policies (`contacts`, `leads`):** `SELECT` and `UPDATE` policies evaluate row attributes directly (`owner_user_id = auth.uid()` or `has_org_role(...)`), avoiding `STABLE` self-table lookup failures during `INSERT ... RETURNING`.
- **Multi-Tenant & Role Separation:**
  - `owner | admin | manager | editor`: read and update org leads/notes/follow-ups/activities and org contacts; only `owner | admin` can delete leads or contacts.
  - `owner | admin | manager`: authorized to assign org leads to active members of the **same** organization.
  - `viewer`: read-only access on org leads/contacts; `UPDATE`, note creation, and `DELETE` rejected by RLS.
  - `employee`: read/update scoped only to leads/cards explicitly assigned to their active `organization_memberships.id`; unassigned org leads invisible.
  - Unrelated users / cross-organization members: strictly denied (0 rows / RLS rejection).
- **Notifications Isolation:** `SELECT` and `UPDATE` strictly restricted to `recipient_user_id = auth.uid()`. `INSERT` restricted via `can_notify_for_lead(lead_id, recipient_user_id, auth.uid())`.
- **Enquiry Anti-Spam & Security:** Zod validation, control-character stripping, 8 KB payload size limit, honeypot rejection, sliding-window rate limits (by IP+slug and per slug), SHA-256 duplicate hash window (`10m`), zero `SUPABASE_SECRET_KEY` exposure (`0` hits in `.next/static/`).

---

## 6. Server Actions & Service Layer

- Added Server Actions in `src/app/actions/crm.actions.ts` (`submitEnquiryAction`, `listLeadsAction`, `listLeadsPaginatedAction`, `getLeadByIdAction`, `createManualLeadAction`, `updateLeadStatusAction`, `updateLeadPriorityAction`, `addLeadNoteAction`, `assignLeadAction`, `scheduleLeadFollowupAction`, `updateLeadFollowupStatusAction`, `convertLeadToContactAction`, `exportLeadsCsvAction`, `deleteLeadAction`, Contact & Notification equivalents) with `revalidatePath` updates.
- Implemented `src/services/server/lead.supabase.ts` (`supabaseServerEnquiryService`, `supabaseServerLeadService`), `src/services/server/contact.supabase.ts` (`supabaseServerContactService`), and `src/services/server/notification.supabase.ts` (`supabaseServerNotificationService`), wired cleanly into `src/services/server/index.ts` and `src/services/providers/supabase-browser-provider.ts`.

---

## 7. Mock Functionality Remaining

- When `NEXT_PUBLIC_SERVICE_PROVIDER=mock`, `src/services/mock/leads.mock.ts` and `notification.mock.ts` remain intentionally active for local demonstrations and Playwright E2E testing.
- When `NEXT_PUBLIC_SERVICE_PROVIDER=supabase`, **zero mock CRM/notification fallbacks remain**.

---

## 8. Automated Test Results & 17-Scenario Coverage

All commands passed **after final edits**:

| Command | Result | Scope |
| :--- | :--- | :--- |
| `npm run typecheck` | **PASS (0 errors)** | `next typegen && tsc --noEmit` |
| `npm run lint` | **PASS (0 errors)** | ESLint (`2` pre-existing React Hook Form `watch()` warnings only) |
| `npm run test` | **PASS (`13/13` files, `62/62` tests)** | Unit + RTL + PGlite PostgreSQL (`0001`–`0009`) |
| `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run build` | **PASS (`75/75` routes)** | Mock production build incl. `/dashboard/leads/[leadId]` |
| `PLAYWRIGHT_PORT=3100 NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run test:e2e` | **PASS (`10/10` passed in `12.0s`)** | Chromium full route & critical flow suite (outside sandbox on port `3100`) |
| `npm run build` | **PASS (`64/64` static/SSG + `ƒ` dynamic)** | Default `.env.local` Supabase production build |
| `grep -rn -E "sb_secret_\|SUPABASE_SECRET_KEY\|service_role" .next/static/ \| wc -l` | **PASS (`0` matches)** | Zero secret credentials leaked in client JS |

### Required 17 Scenarios Verification Matrix

| # | Scenario | Verification Basis | Result |
| :--- | :--- | :--- | :--- |
| 1 | Public enquiry creates a lead | PGlite `0009` (`submit_public_card_enquiry` creates `leads`, `lead_activities`, `notifications`) | **PASS (PGlite)** |
| 2 | Enquiry against private card rejected | PGlite `0009` (`owner-private-card` -> error) + `phase2d-crm.test.tsx` (`NOT_FOUND`) | **PASS (PGlite + Unit)** |
| 3 | Enquiry against unpublished/draft card rejected | PGlite `0009` (`phase2d-owner-draft` -> error) | **PASS (PGlite)** |
| 4 | Invalid input rejected | `phase2d-crm.test.tsx` (honeypot, >8 KB payload, missing consent, invalid fields) | **PASS (Unit)** |
| 5 | Rate limiting works | `phase2d-crm.test.tsx` (5 allowed -> 6th returns `RATE_LIMITED`) | **PASS (Unit)** |
| 6 | Duplicate submission protection works | PGlite `0009` (duplicate hash within 10m raises `23505`) + unit `CONFLICT` mapping | **PASS (PGlite + Unit)** |
| 7 | User A cannot read User B's leads | PGlite `0009` (`USER_OUTSIDER` receives 0 rows & 0 UPDATE rows on `USER_OWNER` lead) | **PASS (PGlite)** |
| 8 | Organization member permissions enforced | PGlite `0009` (`viewer` read-only / blocked on write & notes; `employee` sees only assigned) | **PASS (PGlite)** |
| 9 | Cross-organization access denied | PGlite `0009` (`USER_SUPPORT_ADMIN` non-member 0 rows + `fk_leads_assigned_member_same_org` rejects org2 member) | **PASS (PGlite)** |
| 10 | Lead status updates recorded | `phase2d-crm.test.tsx` (`proposal_sent`, activities) + `lead.supabase.ts` (`lead_activities`) | **PASS (Unit / PGlite)** |
| 11 | Lead assignment authorized | `phase2d-crm.test.tsx` (editor `FORBIDDEN`) + PGlite org FK + notification trigger | **PASS (PGlite + Unit)** |
| 12 | Notes persisted | PGlite `lead_notes` RLS (`viewer` blocked, authorized allowed) + `lead.supabase.ts` session author | **PASS (PGlite)** |
| 13 | Follow-ups persisted | PGlite `lead_followups` + `phase2d-crm.test.tsx` (`scheduleFollowup` & `completed` update) | **PASS (PGlite + Unit)** |
| 14 | Lead conversion creates or links contact safely | `phase2d-crm.test.tsx` (normalized email/phone conflict check, no name-only merge, explicit link) | **PASS (PGlite + Unit)** |
| 15 | Unauthorized users cannot export leads | `phase2d-crm.test.tsx` (unauthenticated returns `UNAUTHENTICATED`) | **PASS (Unit)** |
| 16 | CSV formula injection prevented | `phase2d-crm.test.tsx` (`=CMD`, `@SUM`, `+1+2` prefixed with `'`) | **PASS (Unit)** |
| 17 | Pagination and filters return correct results | `phase2d-crm.test.tsx` (`listPaginated` limit/priority sort) + `LeadsClient` / `ContactsClient` UI | **PASS (Unit)** |

---

## 9. Build Results

Both production builds (`mock` mode `75/75` routes and default `.env.local` `supabase` mode `64/64` static/SSG + SSR routes) compiled with zero TypeScript or bundler errors, and static bundle scanning confirmed `0` secret token leaks.

---

## 10. Manual Testing Instructions (After Approving & Pushing `0008` + `0009`)

1. Apply pending local migrations `0008` and `0009` against hosted Supabase once authorized.
2. Open a published card at `/v/[slug]`, submit the enquiry form -> confirm `"Enquiry received"` appears without page reload.
3. Submit an identical message immediately -> confirm duplicate submission warning appears; submit empty honeypot check passes, invalid fields show inline Zod errors.
4. Log in as the card owner -> verify unread badge on Notification bell, click notification -> navigates directly to `/dashboard/leads/[leadId]`.
5. On `/dashboard/leads/[leadId]`, change stage (`new` -> `contacted` -> `qualified` -> `proposal_sent`), set `urgent` priority, add an internal note, schedule a follow-up, mark follow-up completed, and verify full `Activity Timeline`.
6. Click **Convert to Contact** -> verify duplicate warning when a matching email/phone contact exists, link or create cleanly, and verify contact appears in `/dashboard/contacts`.
7. Test **Export CSV** on `/dashboard/leads` and `/dashboard/contacts` -> verify formula strings starting with `=` or `@` are safely escaped with `'`.

---

## 11. Known Limitations

1. **Hosted Verification Pending:** Because migrations `0008` and `0009` must not be pushed automatically without explicit authorization, live CRUD checks ran against real PostgreSQL via PGlite and unit/RTL/mock E2E rather than mutating hosted Supabase.
2. **Process-Local Default Rate Limiter:** Default rate limiting uses `LocalMemoryRateLimitProvider` (`scope: "local-process"`); multi-worker serverless production deployments should configure a shared Redis/Upstash provider via `setRateLimitProvider(...)`.
3. **E2E Isolated Port:** An existing external `next dev` instance was occupying port `3000` on the host machine, so Playwright E2E ran against a dedicated port (`PLAYWRIGHT_PORT=3100`).

---

## 12. Features Still `NOT_IMPLEMENTED`

- External Email / WhatsApp lead notification dispatch (no provider keys configured).
- Automated follow-up reminder cron/queue worker (no background queue configured).
- Analytics event tracking ingestion (`/v/[slug]` view/scan counters) — deferred to Phase 2E.
- Billing / Razorpay payments / NFC fulfillment / Custom domain DNS verification — deferred.

---

## 13. Recommended Next Phase

1. Authorize pushing `202612090008` and `202612090009` to hosted Supabase and execute a live non-destructive two-tenant smoke test.
2. Proceed to **Phase 2E: Real Analytics Event Ingestion, QR Preset Persistence & Distributed Rate Limiting (Upstash/Redis)**.
