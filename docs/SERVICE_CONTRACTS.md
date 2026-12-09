# Business Smart Card — Service Contracts Reference

Every contract is exported from `@/services` (`src/services/contracts/index.ts`).

| Key | Interface | Primary Methods |
| :--- | :--- | :--- |
| `cards` | `CardService` | `list`, `listPaginated`, `getById`, `getDraft`, `create`, `update`, `saveDraft`, `publish`, `unpublish`, `archive`, `delete`, `duplicate`, `isSlugAvailable(slug, excludeCardId?)`, `resolveSlug`, `getPublishedBySlug` (`CardPublicView`), `getPublishedCardForOwnerPreview` (`PublishedCardSnapshot`), `listSamplePreviewCards` |
| `templates` | `TemplateService` | `list`, `getById(id, version?)`, `getBySlug`, `getCategories`, `getFeatured`, `getAvailableForTenant` |
| `session` | `SessionService` | `getCurrentUser(): Promise<User | null>`, `getCurrentContext(): Promise<CurrentUserContext | null>` |
| `auth` | `AuthService` | `signUp`, `signIn`, `signOut`, `signInWithGoogle`, `requestPasswordReset`, `resetPassword`, `verifyEmail`, `resendVerificationEmail`, `completeOnboarding` (+ compatibility aliases `login`, `signup`) |
| `organizations` | `OrganizationService` | `listForCurrentUser`, `getById`, `create`, `update`, `switchActiveOrganization` |
| `team` | `TeamService` | `list`, `invite`, `acceptInvitation`, `updateMember`, `removeMember`, `offboardMember` (`unpublish` / `archive` / `reassign`), `listDepartments`, `createDepartment`, `updateDepartment`, `deleteDepartment`, `bulkImportMembers`, plus active-org helpers |
| `leads` | `LeadService` | `list`, `listPaginated`, `getById`, `updateStatus`, `addNote` (session-derived author), `assign`, `delete` |
| `enquiries` | `EnquiryService` | `submit(input)` |
| `contacts` | `ContactService` | `list`, `listPaginated`, `getById`, `create`, `update`, `delete` |
| `analytics` | `AnalyticsService` | `getReport`, `getRecentActivity`, `trackEvent(AnalyticsEventInput)` |
| `billing` | `BillingService` | `getSubscription`, `getEntitlements`, `getUsage`, `listInvoices`, `changePlan`, `cancelSubscription`, `createCheckoutSession` (`amountMinor` + ISO currency, mock mode), `createPortalSession`, `listNfcOrders`, `createNfcOrder` |
| `qr` | `QrService` | `list`, `getById`, `create`, `update`, `remove` (canonical `targetUrl` resolved dynamically from card slug; `QrRecord` typed in `@/types`) |
| `admin` | `AdminService` | `getMetrics`, `getReports`, `getPlatformSettings`, `updatePlatformSettings`, `listUsers`, `updateUserStatus`, `listOrganizations`, `updateOrganizationStatus`, `listCards`, `updateCard`, `listTemplates`, `createTemplate`, `updateTemplate`, `listCategories`, `saveCategory`, `listSubscriptions`, `listPayments`, `refundPayment`, `listNfcOrders`, `updateNfcOrderStatus`, `listCoupons`, `createCoupon`, `toggleCoupon`, `listSupportTickets`, `updateTicketStatus`, `replyToSupportTicket`, `listAuditLogs` |
| `account` | `AccountService` | `getProfile`, `updateProfile`, `getPreferences`, `updatePreferences`, `getPrivacy`, `updatePrivacy`, `requestAccountDeletion` |
| `notifications` | `NotificationService` | `list`, `listUnread`, `markRead`, `markAllRead` |
| `domains` | `DomainService` | `list`, `add`, `verifyDns`, `remove`, `linkCard` |
| `integrations` | `IntegrationService` | `list`, `toggle`, `configure` (masked endpoint summaries only; zero client secrets) |
| `media` | `MediaService` | `createSignedUploadUrl`, `confirmUpload`, `getById`, `remove` (raster-only PNG/JPEG/WebP, SVG blocked) |
| `support` | `SupportService` | `submitPublicContact`, `createTicket`, `listTickets`, `replyToTicket` |
