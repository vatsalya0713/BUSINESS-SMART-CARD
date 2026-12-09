# Component Inventory — Phase 1

## 1. Design System Primitives (`src/components/ui/`)
38 shadcn/ui components built on Radix UI primitives and Tailwind v4:
`accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `calendar`, `card`, `checkbox`, `collapsible`, `command`, `dialog`, `drawer`, `dropdown-menu`, `hover-card`, `input`, `input-group`, `label`, `pagination`, `popover`, `progress`, `radio-group`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `toggle`, `toggle-group`, `tooltip`.

## 2. Shared SaaS Components (`src/components/shared/`)
- `Logo`, `LogoMark` (`logo.tsx`): Brand wordmark & contactless card SVG mark.
- `ThemeToggle` (`theme-toggle.tsx`): Light / Dark / System theme dropdown.
- `PageHeader`, `EmptyState`, `ErrorState`, `LoadingState`, `PageSkeleton`, `DemoDataNotice`, `SectionCard` (`states.tsx`).
- `StatCard` (`stat-card.tsx`): Animated KPI tile with compact/raw formatting and delta badge.
- `SearchInput` (`search-input.tsx`): Debounce-ready search field with clear button.
- `StatusBadge` (`status-badge.tsx`): Semantic tone badge covering card, lead, order, billing & audit statuses.
- `ConfirmDialog` (`confirm-dialog.tsx`): Accessible destructive confirmation modal with optional `confirmText` gate.
- `ColorPicker` (`color-picker.tsx`): Swatch + native picker + validated hex input.
- `FileUploader` (`file-uploader.tsx`): Drag-and-drop & avatar file previewer (local object URLs in Phase 1).
- `DateRangeSelector` (`date-range-selector.tsx`): Preset range selector (`7d`, `30d`, `90d`, `12m`).
- `Reveal`, `PageTransition` (`motion.tsx`): Reduced-motion aware Framer Motion wrappers.
- `SocialPlatformIcon` (`social-icon.tsx`): Inline SVG social brand icons.

## 3. Forms & Charts
- `TextField`, `PasswordField`, `TextareaField`, `SelectField`, `CheckboxField`, `FieldShell` (`src/components/forms/fields.tsx`)
- `AreaChart`, `BarChart`, `DonutChart`, `Sparkline` (`src/components/charts/index.tsx`)

## 4. Layout Shells (`src/components/layout/`)
- `MarketingHeader`, `MarketingFooter`
- `AppSidebar` (collapsible icon rail, mobile drawer, role-filtered groups, active indicator, user menu)
- `AppTopbar` (breadcrumb, notifications dropdown, theme toggle)

## 5. Template Renderers (`src/features/templates/`)
16 distinct dynamic components: `aurora`, `noir-luxe`, `meridian`, `slate-pro`, `canvas`, `clinic-care`, `estate-prime`, `scholar`, `hearth`, `counsel`, `terminal`, `ledger`, `studio-folio`, `zen`, `verve`, `atelier`.
