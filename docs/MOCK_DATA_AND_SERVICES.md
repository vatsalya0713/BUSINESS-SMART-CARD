# Mock Data & Service Interfaces — Phase 1

## 1. Separation of Concerns
All UI components import exclusively from `@/services` (`src/services/index.ts`).
No component queries Supabase or persists data directly in Phase 1. Every service method is `async` so Phase 2 can swap `src/services/mock/*` with Supabase-backed implementations without modifying pages or forms.

## 2. Service Contracts (`src/services/contracts.ts`)
| Service | Contract | Mock Implementation |
| --- | --- | --- |
| `services.cards` | `CardService` (`list`, `getById`, `getPublishedBySlug`, `create`, `update`, `duplicate`, `setStatus`, `remove`, `isSlugAvailable`) | `src/services/mock/card.mock.ts` |
| `services.templates` | `TemplateService` (`list`, `getBySlug`, `getById`) | `src/services/mock/misc.mock.ts` |
| `services.enquiries` | `EnquiryService` (`submit`) | `src/services/mock/misc.mock.ts` |
| `services.session` | `SessionService` (`getCurrentUser`) | `src/services/mock/misc.mock.ts` |
| `services.leads` | `LeadService` (`list`, `updateStatus`, `addNote`, `remove`) | `src/services/mock/leads.mock.ts` |
| `services.contacts` | `ContactService` (`list`, `create`, `remove`) | `src/services/mock/leads.mock.ts` |
| `services.analytics` | `AnalyticsService` (`getReport`, `getRecentActivity`) | `src/services/mock/analytics.mock.ts` |
| `services.team` | `TeamService` (`getOrganization`, `updateOrganization`, `listMembers`, `addMember`, `updateMemberRole`, `removeMember`, `listInvitations`, `sendInvitation`, `revokeInvitation`, `resendInvitation`) | `src/services/mock/team.mock.ts` |
| `services.billing` | `BillingService` (`getSubscription`, `getUsage`, `listInvoices`, `changePlan`, `cancelSubscription`) | `src/services/mock/billing.mock.ts` |
| `services.qr` | `QrService` (`listHistory`, `saveRecord`) | `src/services/mock/qr.mock.ts` |
| `services.auth` | `AuthService` (UI validation & flow simulation only) | `src/services/mock/auth.mock.ts` |
| `services.admin` | `AdminService` (Users, Organizations, Cards, Templates, Categories, Subscriptions, Payments, NFC Orders, Coupons, Tickets, Audit Logs) | `src/services/mock/admin.mock.ts` |

## 3. Demo Datasets (`src/mocks/`)
- `cards.ts`: 14 realistic business cards including 5 public showcase profiles (`/v/dr-ananya-rao`, `/v/vikram-malhotra`, `/v/aarav-designs`, `/v/priya-nair`, `/v/rohan-chai-co`) plus 4 user workspace cards across `published`, `draft`, `unpublished`, and `archived` statuses.
- `users.ts`, `leads.ts`, `analytics.ts`, `team.ts`, `billing.ts`, `qr.ts`, `admin.ts`, `marketing.ts`.

## 4. Phase 1 Limitations & Phase 2 Dependencies
- In-memory mutations reset on page refresh or server restart.
- Analytics charts display deterministic demo series scaled by date range (`isDemoData: true`).
- Auth screens simulate validation and transitions only; Supabase Auth + RLS + Stripe/Razorpay webhooks belong to Phase 2+.
