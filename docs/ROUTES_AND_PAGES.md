# Routes and Pages — Phase 1 Inventory

## A. Public Marketing Website (`src/app/(marketing)/`)
| Route | Description | Indexing |
| --- | --- | --- |
| `/` | 17-section SaaS landing page with interactive hero product preview | Public |
| `/features` | 10 platform capabilities including NFC & AI Assistant (Coming Soon) | Public |
| `/templates` | Filterable marketplace of 16 templates with Mobile/Desktop preview modal | Public |
| `/templates/[slug]` | SSG detail view per template with design token breakdown | Public |
| `/pricing` | Free, Pro, Business, Enterprise plans (Monthly/Yearly, INR/USD) + NFC add-ons | Public |
| `/about` | Platform mission and values | Public |
| `/contact` | Validated RHF + Zod contact enquiry form & office info | Public |
| `/faq` | Searchable, categorized FAQ accordion | Public |
| `/privacy` | Privacy Policy (Phase 1 preview) | Public |
| `/terms` | Terms of Service (Phase 1 preview) | Public |

## B. Authentication & Onboarding
| Route | Description | Indexing |
| --- | --- | --- |
| `/login` | Split-screen sign-in UI with show/hide password, remember me, Google UI | `noindex` |
| `/signup` | Registration with real-time password strength meter & terms check | `noindex` |
| `/forgot-password` | Password reset request UI | `noindex` |
| `/reset-password` | Password update UI with confirmation match | `noindex` |
| `/verify-email` | 6-digit verification code form | `noindex` |
| `/onboarding` | 5-step onboarding wizard (Type, Info, Category, Goal, Complete) | `noindex` |

## C. User Dashboard (`src/app/dashboard/`)
| Route | Description |
| --- | --- |
| `/dashboard` | Overview KPIs, performance chart, recent leads, activity & empty-state toggle |
| `/dashboard/cards` | Grid/List cards manager with status filter, duplicate, share, QR & delete confirm |
| `/dashboard/cards/create` | 10-step guided card creation wizard |
| `/dashboard/cards/[cardId]/edit` | Simple form-based card editor with sticky live preview |
| `/dashboard/cards/[cardId]/advanced-editor` | 3-pane Visual Studio with DnD section ordering, Undo/Redo & token studio |
| `/dashboard/templates` | Authenticated-workspace template marketplace |
| `/dashboard/leads` | Searchable, filterable lead inbox with detail Sheet, notes & CSV export |
| `/dashboard/contacts` | Saved contacts address book with Add Contact modal & CSV export |
| `/dashboard/analytics` | 8 KPIs, date range filter, Daily/Monthly/Traffic/Device charts & top cards |
| `/dashboard/qr` | QR generator (PNG/SVG downloads, color pickers, logo overlay, history) |
| `/dashboard/team` | Organization overview, brand settings & bulk CSV import modal |
| `/dashboard/team/members` | Team members table with role/dept filters & role assignment |
| `/dashboard/team/invitations` | Pending/historical team invitations with invite, resend & revoke |
| `/dashboard/domains` | Custom domain CNAME setup & verification UI |
| `/dashboard/integrations` | CRM, WhatsApp, Zapier & GA4 integration cards & configuration modal |
| `/dashboard/billing` | Current plan, usage meters, upgrade plans, invoices & cancel confirm |
| `/dashboard/settings` | 9-section settings tabs + Delete Account confirmation dialog |

## D. Public Digital Business Card
| Route | Description |
| --- | --- |
| `/v/[slug]` | Mobile-first public card renderer (Call, WhatsApp, Email, Website, vCard, Share, Enquiry) |

## E. Super Admin Panel (`src/app/admin/`)
14 routes (`noindex`): `/admin`, `/admin/users`, `/admin/organizations`, `/admin/cards`, `/admin/templates`, `/admin/categories`, `/admin/subscriptions`, `/admin/payments`, `/admin/nfc-orders`, `/admin/coupons`, `/admin/reports`, `/admin/support`, `/admin/audit-logs`, `/admin/settings`.
