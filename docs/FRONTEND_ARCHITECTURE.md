# Frontend Architecture — Business Smart Card (Phase 1)

## 1. Directory Structure

```text
src/
├── app/                     # Next.js 16 App Router route groups & pages
│   ├── (marketing)/         # Public marketing site (10 routes)
│   ├── (auth)/              # Authentication UI screens (5 routes, noindex)
│   ├── onboarding/          # 5-step onboarding wizard (noindex)
│   ├── dashboard/           # Authenticated-area UI shell + 16 routes (noindex)
│   ├── admin/               # Super Admin panel shell + 14 routes (noindex)
│   └── v/[slug]/            # Mobile-first public digital business cards
├── components/
│   ├── ui/                  # 38 shadcn/ui Radix primitives
│   ├── shared/              # Reusable SaaS blocks (StatCard, SearchInput, ColorPicker, etc.)
│   ├── forms/               # React Hook Form + Zod field wrappers
│   ├── charts/              # Lightweight responsive SVG Area/Bar/Donut/Sparkline charts
│   ├── layout/              # MarketingHeader/Footer, AppSidebar, AppTopbar
│   └── providers/           # ThemeProvider, MotionConfig, TooltipProvider, Toaster
├── config/                  # Site config, pricing plans & centralized navigation
├── features/                # Modular feature domains
│   ├── analytics/
│   ├── auth/
│   ├── billing/
│   ├── cards/
│   ├── dashboard/
│   ├── editor/              # Simple + dynamically loaded Advanced Visual Studio
│   ├── leads/
│   ├── marketing/
│   ├── onboarding/
│   ├── qr/
│   ├── team/
│   └── templates/           # Registry, token resolver, 16 lazy-loaded renderers
├── hooks/                   # Custom hooks (useIsMobile via useSyncExternalStore)
├── lib/                     # Utilities: format, safe-url, vcard, validation, fonts
├── mocks/                   # Typed realistic Phase 1 demo datasets
├── services/                # Abstract Service Contracts + Phase 1 mock implementations
└── types/                   # Strict TypeScript domain & template interfaces
```

## 2. Architectural Principles
1. **Strict Separation of Data vs. Presentation:** `BusinessCard` holds pure JSON-serializable data. Templates (`src/features/templates/renderers/*`) are trusted React components resolved via `TEMPLATE_RENDERERS`. User input never renders raw HTML or executable JS.
2. **Safe URL Handling:** Every external link (`tel:`, `wa.me`, `mailto:`, `https://`, Google Maps) passes through `src/lib/safe-url.ts`.
3. **Phase 2 Ready Service Layer:** UI components call `services.*` (`src/services/index.ts`). Swapping mock implementations (`src/services/mock/*`) with Supabase queries in Phase 2 requires zero UI rewrites.
4. **Bundle Hygiene:** All 16 template renderers use `next/dynamic` and the Advanced Card Editor is loaded dynamically with `ssr: false`.
5. **SEO Guardrails:** Dashboard, Admin, Auth, and Onboarding routes carry `robots: { index: false, follow: false }`. Public cards `/v/[slug]` index only when `status === "published" && visibility === "public"`.
