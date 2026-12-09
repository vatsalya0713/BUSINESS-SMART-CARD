# Business Smart Card — Phase 2A Initial Source Code Audit

**Date:** 2026-12-09
**Scope:** Complete source code audit prior to Phase 2A refactoring (`src/`). No source files were modified during this audit.

---

## 1. Files Inspected

- **Service layer & locator:** `src/services/index.ts`, `src/services/contracts.ts`, `src/services/mock/{card,misc,leads,analytics,team,billing,qr,auth,admin}.mock.ts`
- **Domain types:** `src/types/{index,card,template,domain}.ts`
- **Mock datasets:** `src/mocks/{cards,users,leads,analytics,team,billing,qr,admin,marketing,images}.ts`
- **Templates & styling:** `src/features/templates/{registry,tokens}.ts`, `src/features/templates/renderers/index.tsx`, `src/features/templates/components/{card-renderer,card-sections,token-styles,template-marketplace,template-detail-preview,card-share-dialog}.tsx`
- **App routes & layouts:** `src/app/dashboard/**`, `src/app/admin/**`, `src/app/v/[slug]/page.tsx`, `src/app/(marketing)/**`, `src/app/(auth)/**`, `src/app/onboarding/page.tsx`
- **Feature modules:** `src/features/{cards,editor,leads,analytics,qr,team,billing,onboarding,marketing,admin}/**`
- **Shared utilities & components:** `src/lib/{safe-url,validation,vcard,format,date-range,fonts}.ts`, `src/components/shared/{file-uploader,date-range-selector}.tsx`, `src/config/{plans,navigation,site}.ts`

---

## 2. Existing Service Architecture

`src/services/index.ts` exports a static `services` singleton bound directly to 12 mock implementations:

| Service Key | Existing Mock Implementation | Contract Gap Summary |
| :--- | :--- | :--- |
| `cards` | `mockCardService` | Lacks `CardIdentity`/`CardDraft`/`PublishedCardSnapshot` split, `CardPublicView` projection, `saveDraft`, `publish`, `unpublish`, `archive`, `resolveSlug`, `getPublishedBySlug`, `getPublishedCardForOwnerPreview`, `expectedRevision` optimistic concurrency, `CardScope` filtering, and cursor pagination. |
| `templates` | `mockTemplateService` | Lacks `version` lookup, `getCategories`, `getFeatured`, `getAvailableForTenant`, `baseRendererKey` mapping, and `status` filtering alignment. |
| `enquiries` | `mockEnquiryService` | Should integrate with lead creation & validation without hardcoded author attribution. |
| `session` | `mockSessionService` | `getCurrentUser()` is non-nullable (`Promise<User>`); lacks `getCurrentContext(): Promise<CurrentUserContext | null>`, multi-org memberships, active org switching, and unauthenticated state handling. |
| `leads` | `mockLeadService` | Missing `getById`, `assign`, `organizationId`/`ownerId` query scope, pagination, and server-derived note authorship (defaults `author = "Aditi Sharma"`). |
| `contacts` | `mockContactService` | Missing `getById`, `update`, `organizationId`/`ownerId` query scope, and pagination. |
| `analytics` | `mockAnalyticsService` | Lacks `trackEvent(input)` typed union (`card_view`, `qr_scan`, `nfc_tap`, `whatsapp_click`, `call_click`, `email_click`, `vcard_save`, `lead_submit`, `share`). |
| `team` | `mockTeamService` | Missing separate `OrganizationService` multi-org methods, `offboardMember` card disposition (`unpublish`/`archive`/`reassign`), department CRUD, `acceptInvitation`, and `bulkImportMembers`. |
| `billing` | `mockBillingService` | Lacks `getEntitlements(tenant)`, `createCheckoutSession`, `createPortalSession`, `listNfcOrders`, `createNfcOrder`; `PriceTable` uses rupees rather than integer minor units + ISO currency codes. |
| `qr` | `mockQrService` | `QrRecord` is imported from `@/mocks/qr` inside `contracts.ts`! Stores static URLs instead of deriving destination from canonical card slug/URL; lacks `getById`, `update`, `remove`. |
| `auth` | `mockAuthService` | Missing `signOut`, `signInWithGoogle`, `resendVerificationEmail`; method names (`login`/`signup`) can remain aliased alongside `signIn`/`signUp`. |
| `admin` | `mockAdminService` | Missing `getReports`, `getPlatformSettings`, `updatePlatformSettings`, `replyToSupportTicket`, pagination/search on lists. |
| **Missing Services** | *None* | `account`, `notifications`, `domains`, `integrations`, `media`, `support`, and `organizations` do not exist yet. |

---

## 3. Direct Coupling Findings

### 3.1 Direct `DEMO_USER` / `DEMO_USER_ID` / `DEMO_TEAM_ROLE` / `DEMO_SUPER_ADMIN` Coupling
- `src/app/dashboard/layout.tsx`: imports `DEMO_TEAM_ROLE` from `@/mocks/users` and hardcodes a `NOTIFICATIONS` array.
- `src/app/admin/layout.tsx`: imports `DEMO_SUPER_ADMIN` from `@/mocks/users` and hardcodes `ADMIN_NOTIFICATIONS`.
- `src/app/dashboard/settings/page.tsx`: imports `DEMO_USER`, `COUNTRIES`, `LANGUAGES` from `@/mocks/users` and initializes local `useState` without persisting through `AccountService` or loading from `SessionService`.
- `src/features/cards/card-wizard.tsx`: imports `DEMO_USER_ID` from `@/mocks/cards` (lines 23, 97, 163) to assign card ownership directly on the client.

### 3.2 Direct `@/mocks/*` Imports in UI Components & Pages
- `src/app/dashboard/domains/page.tsx`: local `useState<DomainRow[]>` mock state with no `DomainService`.
- `src/app/dashboard/integrations/page.tsx`: local `useState(INITIAL_INTEGRATIONS)` mock state with no `IntegrationService`.
- `src/app/admin/reports/page.tsx`: inline mock chart arrays + raw CSV export without formula neutralization or `AdminService`.
- `src/app/admin/settings/page.tsx`: local `useState` flags without `AdminService.getPlatformSettings()` / `updatePlatformSettings()`.
- `src/features/marketing/contact-form.tsx`: `setTimeout` fake submit instead of `services.support.submitPublicContact(input)`.
- `src/features/templates/components/template-marketplace.tsx`: imports `MOCK_CARDS` from `@/mocks/cards` and `TEMPLATE_REGISTRY` directly instead of `services.templates` + sample preview helper/service.
- `src/features/qr/qr-manager.tsx`: imports `QrRecord` from `@/mocks/qr` (`contracts.ts:49` also imports from `@/mocks/qr`).
- `src/features/analytics/analytics-client.tsx`: imports `buildMockAnalyticsReport` directly from `@/mocks/analytics` on client range switching instead of calling `services.analytics.getReport`.
- `src/features/marketing/hero-product-preview.tsx`: imports `MOCK_CARDS` directly in client component.
- `src/app/(marketing)/templates/[slug]/page.tsx`: imports `MOCK_CARDS` and `TEMPLATE_REGISTRY` directly instead of `services.templates` & `services.cards`.
- `src/features/editor/simple-editor.tsx` & `src/features/editor/advanced-editor.tsx`: import `ALL_SECTION_TYPES` from `@/mocks/cards`, `IMG`/`unsplash` from `@/mocks/images`, and `TEMPLATE_REGISTRY` directly.
- `src/features/onboarding/onboarding-wizard.tsx` & `src/app/dashboard/settings/page.tsx`: import `COUNTRIES`, `LANGUAGES` from `@/mocks/users` (these are reference/config constants, not mock records — should live in `src/config/locale.ts`).
- `src/features/marketing/faq-client.tsx` & `src/app/(marketing)/(features|pricing|page).tsx`: import marketing copy/FAQs from `@/mocks/marketing` (static marketing content; low risk, can remain in config/data or service).

### 3.3 Direct `TEMPLATE_REGISTRY` Imports in UI / Pages
- `src/features/templates/components/template-marketplace.tsx`
- `src/features/templates/components/card-renderer.tsx`
- `src/features/cards/card-wizard.tsx`
- `src/features/cards/my-cards-client.tsx`
- `src/features/editor/simple-editor.tsx`
- `src/features/editor/advanced-editor.tsx`
- `src/app/admin/templates/page.tsx`
- `src/app/(marketing)/page.tsx` & `src/app/(marketing)/templates/[slug]/page.tsx`

### 3.4 `setTimeout` Usage Inventory
- **Simulated API delays (to move/encapsulate strictly inside mock service layer):**
  - `src/features/marketing/contact-form.tsx:37` (`await new Promise((r) => setTimeout(r, 450))` -> move to `mockSupportService`).
  - `src/app/(auth)/login/page.tsx:48` (`setTimeout(() => router.push(...), 450)` -> unnecessary UI delay; navigate cleanly).
  - `src/services/mock/auth.mock.ts` & `src/services/mock/misc.mock.ts` (acceptable simulated network latency strictly inside mock services).
- **Legitimate UI timers (preserve):**
  - Ephemeral clipboard badge reset (`1800ms`) in `qr-manager.tsx`, `card-share-dialog.tsx`, `card-sections.tsx`.
  - Deferred `URL.revokeObjectURL` (`1000ms`) after Blob download in `vcard.ts`, `leads-client.tsx`, `contacts-client.tsx`, `qr-manager.tsx`, `admin/reports/page.tsx`.

### 3.5 Server-Only / Client Boundary Check
- Zero files currently use `import "server-only"`. `src/services/index.ts` is imported by both Server Components (`page.tsx` routes) and Client Components (`"use client"` features).
- **Phase 2A requirement:** Keep `src/services/index.ts` client-safe for Phase 2A mock compatibility, establish `src/lib/server-only/` (`import "server-only";`) for privileged/server-only contract boundaries so client components trigger a build/lint/architecture test error if they import server-only modules.

### 3.6 Security Findings Confirmed in Source
1. **`resolveTokens()` (`src/features/templates/tokens.ts:4-22`):** Does NOT validate `overrides` with `isSafeHexColor()` (even though `isSafeHexColor` is defined at line 25), nor font allowlists, enum bounds (`radius`, `buttonStyle`, `spacing`, `backgroundStyle`, `shadow`, `borderStyle`), or `backgroundImageUrl`.
2. **`FileUploader` (`src/components/shared/file-uploader.tsx:18`):** Accepts `image/svg+xml`, enabling stored XSS if uploaded SVGs are later served inline. Must restrict default `accept` to `image/png,image/jpeg,image/webp` and route uploads through `MediaService`.
3. **CSV Formula Injection (`leads-client.tsx:78`, `contacts-client.tsx:81`, `admin/reports/page.tsx:33`):** Exports raw strings without neutralizing leading `=`, `+`, `-`, `@`, `\t`, `\r`.
4. **vCard CRLF Injection (`src/lib/vcard.ts:6-8`):** `esc()` escapes `\n` but does NOT strip `\r`, allowing header injection via `\r`.
5. **Public DTO Exposure (`src/app/v/[slug]/page.tsx`, `card-renderer.tsx`):** Passes full `BusinessCard` including `ownerId`, `organizationId`, and `stats` into public RSC payloads and template renderers instead of a sanitized `CardPublicView`.
6. **Renderer Fallback:** `card-renderer.tsx` picks renderer solely via `TEMPLATE_RENDERERS[template.id]` without checking `baseRendererKey` or version compatibility.

---

## 4. Compatibility Risks & Behavior to Preserve

- **Next.js 16 + Turbopack + React 19 Strict Rules:** Keep `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` in `next.config.ts`; avoid passing component functions across RSC boundaries; avoid `setState` in `useEffect` and `react-hook-form` `watch()` where ESLint flags it.
- **Backward Compatibility During Migration:**
  - `src/services/contracts.ts` must re-export modular interfaces from `src/services/contracts/index.ts` so existing external/test imports keep resolving cleanly.
  - Existing mock routes and unit/E2E assertions (`card_doctor`, `dr-ananya-rao`, 16 templates, Simple Editor live preview, Advanced Editor DnD/undo-redo/tokens, QR PNG/SVG downloads, CSV exports, Leads/Contacts, Team, Billing, Admin) must remain intact.
  - Template section helpers (`ALL_SECTION_TYPES`, `buildSections`, `weekdayHours`, `DEFAULT_CARD_STOCK`) must be promoted from `@/mocks/cards` / `@/mocks/images` into `src/config/card-defaults.ts` or `src/features/cards/` so UI components never import `@/mocks/*` for constants.
