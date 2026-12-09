# Design System — Business Smart Card (Phase 1)

## 1. Visual Direction
Inspired by modern international SaaS products (Linear, Stripe, Notion, Framer, Vercel) while maintaining an original identity built around a minimal, structured card-and-surface hierarchy.

## 2. Color Tokens (`src/app/globals.css`)
All UI colours flow from CSS custom properties mapped into Tailwind CSS v4 `@theme inline`.

### Brand Palette
| Token | Hex | Usage |
| --- | --- | --- |
| `--color-navy` | `#111827` | Deep Navy primary brand ink |
| `--color-midnight` | `#0B1220` | Dark mode canvas & feature showcase cards |
| `--color-electric` | `#2563EB` | Electric Blue primary CTA & focus accents |
| `--color-indigo` | `#6366F1` | Secondary chart & highlight tone |
| `--color-violet` | `#7C3AED` | Pro / AI Coming Soon accents |

### Semantic Tokens (Light / Dark)
| Token | Light | Dark |
| --- | --- | --- |
| `--background` | `#FFFFFF` | `#0B1220` |
| `--subtle` | `#F8FAFC` | `#0E1627` |
| `--foreground` | `#111827` | `#F1F5F9` |
| `--card` | `#FFFFFF` | `#111A2C` |
| `--primary` | `#2563EB` | `#3B82F6` |
| `--muted-foreground` | `#64748B` | `#94A3B8` |
| `--border` | `#E2E8F0` | `#1F2A3F` |
| `--success` | `#16A34A` | `#4ADE80` |
| `--warning` | `#D97706` | `#FBBF24` |
| `--destructive` | `#DC2626` | `#F87171` |
| `--info` | `#0284C7` | `#38BDF8` |

## 3. Typography (`src/lib/fonts.ts` & `globals.css`)
- **Primary UI Font:** `Geist` (`--font-geist-sans`) & `Geist Mono` (`--font-geist-mono`)
- **Template Fonts (lazy loaded on demand):** Inter, Manrope, DM Sans, Space Grotesk, Playfair Display, Cormorant Garamond, Fraunces
- **Type Utilities:** `.type-display`, `.type-h1`, `.type-h2`, `.type-h3`, `.type-h4`, `.type-lead`, `.type-body`, `.type-body-sm`, `.type-label`, `.type-caption`, `.type-overline`

## 4. Radii, Shadows & Motion
- **Radius scale:** `--radius: 0.625rem` (`sm`, `md`, `lg`, `xl`, `2xl`, `3xl`, `4xl`)
- **Shadows:** `--shadow-xs`, `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-xl`
- **Motion:** Global `<MotionConfig reducedMotion="user">` + CSS `@media (prefers-reduced-motion: reduce)` safeguard. Purposeful `transform`/`opacity` transitions via Framer Motion (`src/components/shared/motion.tsx` & `src/components/charts/index.tsx`).
