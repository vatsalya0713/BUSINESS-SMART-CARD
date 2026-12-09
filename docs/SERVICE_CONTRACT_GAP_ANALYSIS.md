# Service Contract Gap Analysis — Phase 1 -> Phase 2

**Date:** 2026-12-09
**Source Audited:** `src/services/contracts.ts`, `src/services/index.ts`, `src/services/mock/*.ts`, and all page/feature consumers

---

## 1. Compatibility Assessment
The `services` locator pattern (`src/services/index.ts`) cleanly isolates UI components from storage details for **Cards**, **Leads**, **Contacts**, **Analytics**, **Team**, **Billing**, **QR**, and most **Admin** screens. However, an audit of every component reveals **direct mock imports**, **missing service contracts**, and **missing method capabilities** that must be addressed before swapping in Supabase implementations.

---

## 2. Existing Service Contracts Audit (`src/services/contracts.ts`)

| Contract | Can Swap Directly? | Gaps Found in Source Code |
| --- | --- | --- |
| **`CardService`** (`contracts.ts:63-75`) | **Needs extension** | 1. `list({ ownerId })` lacks `organizationId` / `scope: "personal" \| "organization"` and pagination (`limit`, `cursor`, `total`).<br>2. No `saveDraft(id, draftPatch)` vs `publish(id)` / `unpublish(id)` split for snapshot safety.<br>3. `update()` has no optimistic concurrency guard (`expectedRevision` / `expectedUpdatedAt`).<br>4. No `resolveSlug(slug)` returning `{ card, redirectToSlug? }` for `card_slug_history`.<br>5. No `getPublishedCardForOwnerPreview(cardId)` for `private`/`draft` preview. |
| **`TemplateService`** (`contracts.ts:84-88`) | **Contract OK, Consumers bypass it** | `TemplateMarketplace` (`template-marketplace.tsx:31`), `CardWizard` (`card-wizard.tsx:249`), and `SimpleCardEditor` (`simple-editor.tsx:31`) import `TEMPLATE_REGISTRY` synchronously instead of calling `services.templates.list()`. Also needs `version` parameter (`getById(id, version?)`). |
| **`EnquiryService`** (`contracts.ts:90-93`) | **Needs metadata** | `submit(input)` should accept optional `source` (`qr_scan \| nfc_tap \| enquiry_form`) and `captchaToken` for Phase 2 rate limiting/turnstile. |
| **`SessionService`** (`contracts.ts:95-98`) | **Needs nullability & org role** | `getCurrentUser(): Promise<User>` cannot represent an unauthenticated visitor (`Promise<User \| null>`). Needs `getCurrentContext()` returning `{ user, memberships, activeOrg, activeTeamRole, entitlements }` instead of `DEMO_TEAM_ROLE` (`dashboard/layout.tsx:10`). |
| **`LeadService`** (`contracts.ts:107-112`) | **Needs org scope & pagination** | `list()` has no `ownerId`/`organizationId` scope or pagination. `addNote()` accepts `author?: string` — Phase 2 must derive `authorUserId` from server session. |
| **`ContactService`** (`contracts.ts:120-124`) | **Needs update & pagination** | Missing `update(id, patch)` and owner/org scoping + pagination. |
| **`AnalyticsService`** (`contracts.ts:126-129`) | **Needs scope + tracking** | `getReport(range)` needs `{ ownerId?, organizationId?, cardId? }`. Missing `trackEvent(input)` for public `/v/[slug]` views, QR scans, WhatsApp/Call/Email/vCard clicks. |
| **`TeamService`** (`contracts.ts:131-142`) | **Needs orgId & departments** | Assumes a single implicit organization. Every method needs `organizationId`. Missing `acceptInvitation(token)`, `createDepartment()`, `deleteDepartment()`, `bulkImportMembers()`, and `offboardMember(id, cardDisposition)`. |
| **`BillingService`** (`contracts.ts:144-150`) | **Needs checkout & entitlements** | Missing `getEntitlements(tenantId)`, `createCheckoutSession(planId, interval, currency)`, `createPortalSession()`, and `listNfcOrders()` / `createNfcOrder()` for user-side NFC hardware orders. |
| **`QrService`** (`contracts.ts:152-155`) | **Layering bug + missing delete** | **Bug (`contracts.ts:49`):** Imports `QrRecord` from `@/mocks/qr` instead of `@/types`. Also lacks `cardId` filter, `remove(id)`, and `logoAssetId` storage reference. |
| **`AuthService`** (`contracts.ts:167-175`) | **Needs OAuth & logout** | Missing `signOut()`, `signInWithGoogle()`, `resendVerificationEmail()`. |
| **`AdminService`** (`contracts.ts:177-201`) | **Missing 3 methods** | Missing `getReports()`, `getPlatformSettings()`, `updatePlatformSettings()`, `replyToSupportTicket(id, message)`, and pagination/search parameters on all `list*` methods. |

---

## 3. UI Modules Bypassing `@/services` (Must Refactor Before Phase 2)

| File | Current Direct / Local Coupling | Required Change |
| --- | --- | --- |
| `src/app/dashboard/domains/page.tsx` | Local `useState<DomainRow[]>` only (`lines 22-42`) | Add **`DomainService`** (`list`, `add`, `verifyDns`, `remove`, `linkCard`) to `contracts.ts` |
| `src/app/dashboard/integrations/page.tsx` | Local `useState(INITIAL_INTEGRATIONS)` (`lines 23-33`) | Add **`IntegrationService`** (`list`, `toggle`, `configure`) to `contracts.ts` |
| `src/app/dashboard/settings/page.tsx` | Imports `DEMO_USER` directly (`line 17`); local `useState` for profile/security/preferences/notifications/privacy | Add **`AccountService`** (`updateProfile`, `updatePreferences`, `updatePrivacy`, `requestAccountDeletion`) and load user via `services.session` |
| `src/app/dashboard/layout.tsx` & `src/app/admin/layout.tsx` | Hardcoded `NOTIFICATIONS` / `ADMIN_NOTIFICATIONS` & `DEMO_TEAM_ROLE` / `DEMO_SUPER_ADMIN` | Add **`NotificationService`** (`listUnread`, `markRead`, `markAllRead`) and load admin/team context via `services.session` |
| `src/features/marketing/contact-form.tsx` | Uses `setTimeout` (`line 36`) without calling any service | Add **`SupportService.submitPublicContact`** |
| `src/features/templates/components/template-marketplace.tsx` | Directly reads `TEMPLATE_REGISTRY` and `MOCK_CARDS` (`lines 14, 17, 48`) | Pass initial templates/samples from Server Components or fetch via `services.templates.list()` |
| `src/features/cards/card-wizard.tsx` | Hardcodes `ownerId: DEMO_USER_ID` (`lines 97, 163`) & imports `TEMPLATE_REGISTRY` | Derive `ownerId` from `services.session` / server action; receive templates via props or `services.templates` |
| `src/components/shared/file-uploader.tsx` | Returns `blob:` URLs locally | Add **`MediaService`** (`createSignedUploadUrl`, `confirmUpload`, `remove`) for Phase 2 Supabase Storage integration |
| `src/app/admin/reports/page.tsx` & `src/app/admin/settings/page.tsx` | Hardcoded chart arrays & local feature-flag `useState` | Wire to `AdminService.getReports()` and `AdminService.getPlatformSettings()` / `updatePlatformSettings()` |
