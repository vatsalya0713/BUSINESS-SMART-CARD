# Baseline Repository Audit — Phase 1

**Date:** 2026-12-09
**Auditor role:** Senior SaaS Product Architect / Frontend Lead

## 1. Findings

| Check | Result |
| --- | --- |
| Repository contents | **Empty directory.** No files, no git repository, no prior code. |
| Existing framework | None |
| Folder structure | None |
| Existing components | None (nothing to reuse or preserve) |
| Installed packages | None |
| Tailwind configuration | None |
| Existing routes | None |
| TypeScript configuration | None |
| Lint / build status | Not applicable (no project) |
| Toolchain available | Node v24.22.0, npm 11.19.1, pnpm 11.27.0 |

Because there was no existing functionality, conventions or design tokens to preserve,
the project was bootstrapped from the official `create-next-app` template and then
extended. Nothing was deleted or overwritten.

## 2. Bootstrap decisions

| Decision | Rationale |
| --- | --- |
| `create-next-app@latest` → **Next.js 16.5.1**, React 19.3, Tailwind CSS 4.3, ESLint 10, TypeScript 5 (strict) | Official baseline, matches mandated stack. |
| `src/` directory + `@/*` import alias | Keeps app code separate from config/tests/docs. |
| npm as package manager | Template default; single lockfile. |
| `cacheComponents` / `partialPrefetching` **disabled** | The template enables them by default. Phase 1 is fully mock-data driven and statically rendered; Cache Components (PPR + Activity-preserved routes, which keep dialogs/state mounted across navigations) adds constraints with no Phase 1 benefit. Re-evaluate in Phase 2 with real data. |
| shadcn/ui (new-york style, `radix-ui` primitives, neutral base) | Mandated; components are copied into `src/components/ui` and themed through CSS variables. |

## 3. Dependencies added (and why)

| Package | Purpose | Alternative considered |
| --- | --- | --- |
| `framer-motion` | Mandated animation library | — |
| `react-hook-form`, `zod`, `@hookform/resolvers` | Mandated form + validation stack | — |
| `lucide-react` | Mandated icon set | — |
| `next-themes` | Light/dark theme with no flash, system preference | Hand-rolled script (more code, same result) |
| `sonner` | Toasts (shadcn's official toast component) | — |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | **Accessible** drag-and-drop (keyboard sensor + screen-reader announcements) for editor section ordering | Framer Motion `Reorder` — not keyboard accessible |
| `qrcode` (+ `@types/qrcode`) | Reliable QR generation to SVG and PNG | — |
| Dev: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/*` | Unit and component tests | — |
| Dev: `@playwright/test` | E2E tests | — |

Charts are implemented as small in-house SVG components (no charting dependency) to keep bundles small.
