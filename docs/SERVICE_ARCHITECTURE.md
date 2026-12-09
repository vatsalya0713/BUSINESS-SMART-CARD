# Business Smart Card — Service Architecture

**Phase:** 2A (Frontend Service Layer Refactoring & Backend Readiness)
**Active Provider:** `mock` (`src/services/providers/mock-provider.ts`)

---

## 1. Architecture Overview

The frontend is strictly decoupled from storage and mock implementation details through typed TypeScript service contracts and a centralized provider registry:

```
App Pages (Server/Client) & Features
        │  imports only `@/services`, `@/types`, `@/lib/validations`
        ▼
src/services/index.ts (`services` locator, `ACTIVE_SERVICE_PROVIDER`)
        │
        ├── src/services/contracts/*.contract.ts  (18 modular domain interfaces)
        ├── src/services/errors.ts                 (`ServiceResult<T>`, `PaginatedResult<T>`, `ServiceErrorCode`)
        └── src/services/providers/
                ├── mock-provider.ts               (active in Phase 2A)
                └── [Phase 2B] supabase-provider.ts (planned next phase)
```

## 2. Modular File Structure

- `src/services/errors.ts` — Standardized error envelope (`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `SLUG_ALREADY_EXISTS`, `QUOTA_EXCEEDED`, `RATE_LIMITED`, `STORAGE_ERROR`, `INTERNAL_ERROR`), pagination type `PaginatedResult<T>`, and helpers `okResult` / `errResult`.
- `src/services/contracts/` — One contract file per domain:
  - `card.contract.ts`, `template.contract.ts`, `session.contract.ts`, `auth.contract.ts`, `organization.contract.ts`, `team.contract.ts`, `lead.contract.ts`, `contact.contract.ts`, `analytics.contract.ts`, `billing.contract.ts`, `qr.contract.ts`, `admin.contract.ts`, `account.contract.ts`, `notification.contract.ts`, `domain.contract.ts`, `integration.contract.ts`, `media.contract.ts`, `support.contract.ts`.
  - `index.ts` re-exports all contracts; `src/services/contracts.ts` preserves backward-compatible imports.
- `src/services/mock/` — Stateful in-memory Phase 2A mock implementations using `satisfies` against every contract interface, backed by Zod input schemas and seed fixtures in `src/mocks/`.
- `src/services/providers/mock-provider.ts` — Aggregates all 19 bound service keys into `mockServicesBundle` (`ServiceRegistry`).

## 3. Draft vs. Published Snapshot Separation

1. **`CardIdentity`**: Stable card metadata (`id`, `slug`, `ownershipType`, `ownerId`, `organizationId`, `assignedMemberId`, `status`, `visibility`).
2. **`CardDraft`**: Mutable editor state with monotonic `revision` integer (`saveDraft(id, patch, expectedRevision)`). Stale writes return `CONFLICT`.
3. **`PublishedCardSnapshot`**: Immutable point-in-time freeze created only by `publish(id, expectedRevision)`. Subsequent draft edits do not alter public URLs until published again.
4. **`CardPublicView`**: Strictly sanitized public projection (`src/lib/public-card.ts`) rendered at `/v/[slug]` and in previews. Never contains `ownerId`, `organizationId`, `assignedMemberId`, or private `stats`.
5. **`SlugResolution`**: Supports `active`, `redirect` (when a card's slug changes, previous slugs resolve to canonical slug), and `not_found` (draft/private cards).

## 4. Provider Selection Strategy

`src/services/index.ts` selects the service bundle via `ACTIVE_SERVICE_PROVIDER: ServiceProvider` (`"mock" | "supabase"`). Only `"mock"` is bound in Phase 2A so no fake Supabase credentials or partial database queries execute.
