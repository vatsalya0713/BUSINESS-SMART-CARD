# Business Smart Card — Realistic 3D Physical Digital Business Card Report

**Date:** 2026-12-10
**Scope:** Interactive 3D Physical Business Card Engine (`src/features/card-3d/`), Material Finishes, Public `/v/[slug]` Showcase, Simple & Advanced Card Editor 3D Preview Integration

---

## Summary & Feature Status

| Capability | Status | Details |
| :--- | :--- | :--- |
| Photorealistic CSS 3D Card Engine (`PhysicalBusinessCard3D`) | **COMPLETE** | `preserve-3d`, `1400px` camera perspective, 6 stacked physical slab core layers + beveled chamfer edges, dynamic specular lighting & floor shadow. Zero new dependencies (no Three.js bundle bloat). |
| Physical Material Finishes (`matte`, `glossy`, `metallic`, `brushed-metal`, `gold-foil`) | **COMPLETE** | Distinct CSS micro-textures, emboss/deboss lettering shadows, directional brushed grain, hot gold-foil gradient text & filigree border. |
| Physical Material Presets (`brand`, `matte-black`, `metallic-gold`, `silver`, `pearl-white`) | **COMPLETE** | Mapped seamlessly per template with user overrides in `CardThemeOverrides`. |
| Front & Back Data Sides from Real Card Data | **COMPLETE** | Front: logo/monogram, company, profile photo/initials, embossed name, designation, tagline, NFC emblem. Back: live `qrcode` PNG from canonical `/v/[slug]`, Save vCard, Phone, WhatsApp, Email, Website, Address, safe Social links. |
| Interactive 360° Rotation, Drag, Touch, Flip, Tilt & Auto-Spin | **COMPLETE** | Mouse & mobile touch drag (`touch-action: none`, zero scroll hijack/text selection), directional spring inertia, tap-to-flip (<6px movement), cursor hover tilt, keyboard arrows/Enter, accessible Rotate Left / Right / Flip / Reset / Auto-Rotate controls. |
| Public Business Card Showcase (`PublicCard3DShowcase`) | **COMPLETE** | Lazy-loaded with zero-CLS aspect skeleton above `#full-profile`, `"Drag to explore your card"` prompt, and `"Open Full Profile"` smooth-scroll CTA. |
| Card Editor Integration (`SimpleCardEditor` & `AdvancedCardEditor`) | **COMPLETE** | Live `"3D Card"` preview toggle in both editors reflecting live draft changes immediately, plus Physical Finish & Card Material pickers persisted through Zod-validated `card.theme`. |
| Reduced Motion & Performance | **COMPLETE** | Honors `useReducedMotion()` (disables spring physics, hover tilt, and auto-rotate cleanly while keeping flip/reset & card actions functional). |
| WebGL Shader / PBR Environment Map Renderer | **NOT IMPLEMENTED** *(by design)* | Intentionally avoided Three.js/R3F to prevent unnecessary WebGL memory/bundle overhead; CSS 3D + Framer Motion spring physics delivers crisp retina vector typography and scannable QR codes smoothly on mobile. |

---

## Architecture & Security Compliance

- **Zero Raw HTML / JS Injection:** All branding text uses React text nodes, images check `isApprovedImageUrl`, external/contact URLs pass `telHref`, `whatsappHref`, `mailtoHref`, `toSafeWebUrl`, and finish/material keys are strictly allowlisted in `src/lib/validations/theme.schema.ts` and `src/features/templates/tokens.ts`.
- **Published-Only Public Exposure:** `/v/[slug]` passes only validated `CardPublicView` resolved from `public_published_cards`; private drafts are never exposed.
- **Playwright Accessibility & SEO Safety:** Front card name intentionally renders in a styled `<p>` element and back card uses `"Save vCard"` so existing profile `<h1>` and primary `"Save Contact"` accessibility queries remain unique.

---

## Files Added & Updated

### Created (`src/features/card-3d/`)
- `src/features/card-3d/materials.ts` — Physical finish & material definitions, all-16-template physical defaults, and appearance resolver.
- `src/features/card-3d/card-front-face.tsx` — Embossed/foil front face layout bound to live profile & business fields.
- `src/features/card-3d/card-back-face.tsx` — High-contrast scannable QR plate, Save vCard download, validated contact & social actions.
- `src/features/card-3d/physical-business-card-3d.tsx` — Spring-physics 3D slab, 6 core thickness layers, chamfer rim, pointer/touch gestures, keyboard support, dynamic glare/shadow, reduced-motion fallback, and accessible controls.
- `src/features/card-3d/public-card-3d-showcase.tsx` — `next/dynamic` lazy showcase wrapper with zero-CLS skeleton and Open Full Profile scroll CTA.
- `src/features/card-3d/__tests__/physical-card-3d.test.tsx` — Automated Vitest + RTL tests covering front/back data, QR generation, 360° controls, mouse drag, touch flip, dynamic draft re-renders, all 16 templates, all 5 finishes × 5 materials, unsafe URL blocking, and `prefers-reduced-motion`.

### Updated
- `src/types/card.ts` — Exported `PhysicalCardFinish`, `PhysicalCardMaterialPreset`, and added `cardFinish` / `cardMaterialPreset` to `CardThemeOverrides`.
- `src/lib/validations/theme.schema.ts` & `src/features/templates/tokens.ts` — Added Zod enum validation and token allowlisting.
- `src/app/v/[slug]/page.tsx` — Rendered `<PublicCard3DShowcase card={card} template={template} />` above `#full-profile`.
- `src/features/editor/simple-editor.tsx` & `src/features/editor/advanced-editor.tsx` — Added lazy `3D Card` live preview modes plus Finish & Material pickers.

---

## Verification Results

- `npm run typecheck`: **PASS (0 errors)**
- `npm run lint`: **PASS (0 errors)**
- `npm run test`: **PASS (`13/13` files, `62/62` tests)** — includes `physical-card-3d.test.tsx` verifying 360° rotation, mouse/touch gestures, tap/button flip, reset, live prop reactivity, all 16 templates, all 25 finish×material combinations, and `prefers-reduced-motion`.
- `NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run build`: **PASS (`75/75` static/SSG routes compiled)**
- `PLAYWRIGHT_PORT=3100 NEXT_PUBLIC_SERVICE_PROVIDER=mock npm run test:e2e`: **PASS (`10/10` Playwright tests passed in `12.0s`)** — verified `/v/[slug]` desktop & `375px` mobile rendering with zero console/page errors and zero horizontal overflow, plus Simple & Advanced editors.
- `npm run build` (Supabase `.env.local`): **PASS (`64/64` static/SSG + SSR routes)**; static bundle scan returned **0** secret matches.

---

## Honest Limitations

1. Automated Playwright E2E verifies clean rendering, zero console errors, and zero horizontal overflow on desktop & `375px` mobile across all public card & editor routes; physical drag rotation physics and reduced-motion state transitions are verified via Vitest pointer/RTL tests rather than visual pixel-diffing in Playwright.
2. CSS 3D lighting relies on gradient specular glare synced to pointer/tilt angles rather than real-time raytraced HDRI cubemaps (an intentional trade-off to keep mobile frame rates smooth and zero-KB overhead).
