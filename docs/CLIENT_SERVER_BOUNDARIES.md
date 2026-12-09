# Business Smart Card — Client vs. Server Boundaries

**Target Architecture:** Next.js App Router + React 19 + Supabase SSR (Phase 2B)

---

## 1. Client-Safe Layer

Modules safe to import in `"use client"` components:
- `src/types/**` — Serializable TypeScript DTOs (`CardPublicView`, `CardDraft`, `PublishedCardSnapshot`, `User`, `CurrentUserContext`, etc.).
- `src/lib/validations/**` — Zod validation schemas for client React Hook Form validation and shared validation helpers.
- `src/config/**` — Pure configuration (`site.ts`, `locale.ts`, `plans.ts`, `navigation.ts`, `template-fonts.ts`, `template-categories.ts`, `card-defaults.ts`).
- `src/lib/{safe-url,csv,vcard,public-card,format,date-range}.ts` — Deterministic helpers with no secrets, no DB access, and no `next/font/google` runtime calls inside pure token/validation paths.
- `src/services/index.ts` & `src/services/contracts/*` — Client-safe service locator and typed contracts (`Phase 2A` binds mock implementations; `Phase 2B` will invoke Server Actions / Route Handlers / user-scoped browser Supabase queries behind the same interfaces).

## 2. Server-Only Layer

Modules strictly isolated to Server Components, Route Handlers, and Server Actions:
- `src/lib/server-only/auth-boundary.ts` — Guarded with `import "server-only";`. Exports `assertAuthenticatedServerContext`, `assertPlatformRole`, and `assertOrganizationScope`.
- **Planned Phase 2B server-only modules:**
  - `src/lib/supabase/server.ts` (`createServerClient` using cookies)
  - `src/lib/supabase/admin.ts` (`SUPABASE_SECRET_KEY` / service role — NEVER imported by client components)
  - Razorpay/Stripe webhook signature verifiers and `integration_secrets` encrypted storage readers.

## 3. Enforced Architectural Constraints (Tested Automatically)

`src/services/__tests__/architecture-boundaries.test.ts` asserts:
1. No `"use client"` module imports `@/lib/server-only/*` or `server-only`.
2. No UI component or App route imports `src/services/mock/*`, `TEMPLATE_REGISTRY`, `DEMO_USER`, `DEMO_USER_ID`, `DEMO_TEAM_ROLE`, `DEMO_SUPER_ADMIN`, or `@/mocks/*` business fixtures (other than static marketing copy).
3. Service contracts under `src/services/contracts/*` have zero `@/mocks/*` imports.
4. No secret tokens (`endpointSummary` only) are serialized into `IntegrationRecord` DTOs.
