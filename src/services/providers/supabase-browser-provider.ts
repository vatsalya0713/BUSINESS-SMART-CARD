import type { ServiceRegistry } from "./mock-provider";
import {
  supabaseDeferredAnalyticsService,
  supabaseDeferredDomainService,
  supabaseDeferredIntegrationService,
  supabaseDeferredQrService,
  supabaseDeferredSupportService,
} from "./supabase-deferred-services";
import { staticTemplateService } from "./template-registry-service";

/**
 * Strictly browser-safe Supabase service adapter (`"use client"` compatible).
 * Zero mock fallbacks are included here — every backed service invokes `"use server"`
 * Server Actions lazily and deferred modules fail closed with explicit `NOT_IMPLEMENTED` / empty results.
 */
export const supabaseBrowserServicesBundle: ServiceRegistry = {
  templates: staticTemplateService,
  customStudio: {
    getAIStatus: async () =>
      (await import("@/app/actions/custom-studio.actions")).getCustomStudioAIStatusAction(),
    generateDesign: async (input) =>
      (await import("@/app/actions/custom-studio.actions")).generateAIDesignAction(input),
    createVariation: async (input) =>
      (await import("@/app/actions/custom-studio.actions")).createAIVariationAction(input),
    validateDesign: async (design) =>
      (await import("@/app/actions/custom-studio.actions")).validateCustomDesignAction(design),
    listMyTemplates: async (query) =>
      (await import("@/app/actions/custom-studio.actions")).listCustomTemplatesAction(query),
    getCustomTemplate: async (id) =>
      (await import("@/app/actions/custom-studio.actions")).getCustomTemplateAction(id),
    saveCustomTemplate: async (input) =>
      (await import("@/app/actions/custom-studio.actions")).saveCustomTemplateAction(input),
    updateCustomTemplate: async (id, patch) =>
      (await import("@/app/actions/custom-studio.actions")).updateCustomTemplateAction(id, patch),
    duplicateCustomTemplate: async (id) =>
      (await import("@/app/actions/custom-studio.actions")).duplicateCustomTemplateAction(id),
    archiveCustomTemplate: async (id) =>
      (await import("@/app/actions/custom-studio.actions")).archiveCustomTemplateAction(id),
    deleteCustomTemplate: async (id) =>
      (await import("@/app/actions/custom-studio.actions")).deleteCustomTemplateAction(id),
    applyTemplateToNewCard: async (input) =>
      (await import("@/app/actions/custom-studio.actions")).applyCustomTemplateToNewCardAction(input),
  },
  enquiries: {
    submit: async (input) => (await import("@/app/actions/crm.actions")).submitEnquiryAction(input),
  },
  leads: {
    list: async (query) => (await import("@/app/actions/crm.actions")).listLeadsAction(query),
    listPaginated: async (query) =>
      (await import("@/app/actions/crm.actions")).listLeadsPaginatedAction(query),
    getById: async (id) => (await import("@/app/actions/crm.actions")).getLeadByIdAction(id),
    createManual: async (input) =>
      (await import("@/app/actions/crm.actions")).createManualLeadAction(input),
    updateStatus: async (id, status, options) =>
      (await import("@/app/actions/crm.actions")).updateLeadStatusAction(id, status, options),
    updatePriority: async (id, priority) =>
      (await import("@/app/actions/crm.actions")).updateLeadPriorityAction(id, priority),
    addNote: async (id, input) =>
      (await import("@/app/actions/crm.actions")).addLeadNoteAction(id, input),
    assign: async (id, memberId) =>
      (await import("@/app/actions/crm.actions")).assignLeadAction(id, memberId),
    scheduleFollowup: async (id, input) =>
      (await import("@/app/actions/crm.actions")).scheduleLeadFollowupAction(id, input),
    updateFollowupStatus: async (leadId, followupId, status) =>
      (await import("@/app/actions/crm.actions")).updateLeadFollowupStatusAction(
        leadId,
        followupId,
        status,
      ),
    convertToContact: async (id, options) =>
      (await import("@/app/actions/crm.actions")).convertLeadToContactAction(id, options),
    exportCsv: async (query) =>
      (await import("@/app/actions/crm.actions")).exportLeadsCsvAction(query),
    delete: async (id) => (await import("@/app/actions/crm.actions")).deleteLeadAction(id),
    remove: async (id) => (await import("@/app/actions/crm.actions")).deleteLeadAction(id),
  },
  contacts: {
    list: async (query) => (await import("@/app/actions/crm.actions")).listContactsAction(query),
    listPaginated: async (query) =>
      (await import("@/app/actions/crm.actions")).listContactsPaginatedAction(query),
    getById: async (id) => (await import("@/app/actions/crm.actions")).getContactByIdAction(id),
    findDuplicates: async (input) =>
      (await import("@/app/actions/crm.actions")).findDuplicateContactsAction(input),
    create: async (input) => (await import("@/app/actions/crm.actions")).createContactAction(input),
    update: async (id, patch) =>
      (await import("@/app/actions/crm.actions")).updateContactAction(id, patch),
    exportCsv: async (query) =>
      (await import("@/app/actions/crm.actions")).exportContactsCsvAction(query),
    delete: async (id) => (await import("@/app/actions/crm.actions")).deleteContactAction(id),
    remove: async (id) => (await import("@/app/actions/crm.actions")).deleteContactAction(id),
  },
  analytics: supabaseDeferredAnalyticsService,
  billing: {
    getSubscription: async (tenant) =>
      (await import("@/app/actions/billing.actions")).getSubscriptionAction(tenant),
    getEntitlements: async (tenant) =>
      (await import("@/app/actions/billing.actions")).getEntitlementsAction(tenant),
    getUsage: async (tenant) =>
      (await import("@/app/actions/billing.actions")).getUsageAction(tenant),
    listInvoices: async (tenant) =>
      (await import("@/app/actions/billing.actions")).listInvoicesAction(tenant),
    changePlan: async (planId, interval) =>
      (await import("@/app/actions/billing.actions")).changePlanAction(planId, interval),
    cancelSubscription: async () =>
      (await import("@/app/actions/billing.actions")).cancelSubscriptionAction(),
    createCheckoutSession: async (planId, interval, currency) =>
      (await import("@/app/actions/billing.actions")).createCheckoutSessionAction(
        planId,
        interval,
        currency,
      ),
    createPortalSession: async () =>
      (await import("@/app/actions/billing.actions")).createPortalSessionAction(),
    listNfcOrders: async (query) =>
      (await import("@/app/actions/billing.actions")).listNfcOrdersAction(query),
    createNfcOrder: async (input) =>
      (await import("@/app/actions/billing.actions")).createNfcOrderAction(input),
  },
  qr: supabaseDeferredQrService,
  notifications: {
    listUnread: async (query) =>
      (await import("@/app/actions/crm.actions")).listUnreadNotificationsAction(query),
    list: async (query) =>
      (await import("@/app/actions/crm.actions")).listNotificationsAction(query),
    markRead: async (id) =>
      (await import("@/app/actions/crm.actions")).markNotificationReadAction(id),
    markAllRead: async (query) =>
      (await import("@/app/actions/crm.actions")).markAllNotificationsReadAction(query),
  },
  domains: supabaseDeferredDomainService,
  integrations: supabaseDeferredIntegrationService,
  media: {
    createSignedUploadUrl: async (input) =>
      (await import("@/app/actions/media.actions")).createSignedMediaUploadAction(input),
    confirmUpload: async (input) =>
      (await import("@/app/actions/media.actions")).confirmMediaUploadAction(input),
    getById: async () => null,
    remove: async (id) =>
      (await import("@/app/actions/media.actions")).removeMediaAssetAction(id),
  },
  support: supabaseDeferredSupportService,

  session: {
    getCurrentUser: async () => (await import("@/app/actions/auth.actions")).getCurrentUserAction(),
    getCurrentContext: async () => (await import("@/app/actions/auth.actions")).getCurrentContextAction(),
  },

  auth: {
    signIn: async (input) => (await import("@/app/actions/auth.actions")).signInAction(input),
    login: async (input) => (await import("@/app/actions/auth.actions")).signInAction(input),
    signUp: async (input) => (await import("@/app/actions/auth.actions")).signUpAction(input),
    signup: async (input) => (await import("@/app/actions/auth.actions")).signUpAction(input),
    signOut: async () => (await import("@/app/actions/auth.actions")).signOutAction(),
    signInWithGoogle: async () => (await import("@/app/actions/auth.actions")).signInWithGoogleAction(),
    requestPasswordReset: async (email) =>
      (await import("@/app/actions/auth.actions")).requestPasswordResetAction(email),
    resetPassword: async (input) =>
      (await import("@/app/actions/auth.actions")).resetPasswordAction(input),
    verifyEmail: async (token) =>
      (await import("@/app/actions/auth.actions")).verifyEmailAction(token),
    resendVerificationEmail: async () =>
      (await import("@/app/actions/auth.actions")).resendVerificationEmailAction(),
    completeOnboarding: async (input) =>
      (await import("@/app/actions/auth.actions")).completeOnboardingAction(input),
  },

  account: {
    getProfile: async () => (await import("@/app/actions/account.actions")).getProfileAction(),
    updateProfile: async (input) =>
      (await import("@/app/actions/account.actions")).updateProfileAction(input),
    getPreferences: async () =>
      (await import("@/app/actions/account.actions")).getPreferencesAction(),
    updatePreferences: async (input) =>
      (await import("@/app/actions/account.actions")).updatePreferencesAction(input),
    getPrivacy: async () => (await import("@/app/actions/account.actions")).getPrivacyAction(),
    updatePrivacy: async (input) =>
      (await import("@/app/actions/account.actions")).updatePrivacyAction(input),
    requestAccountDeletion: async (input) =>
      (await import("@/app/actions/account.actions")).requestAccountDeletionAction(input),
  },

  organizations: {
    listForCurrentUser: async () =>
      (await import("@/app/actions/org-team.actions")).listUserOrganizationsAction(),
    getById: async (id) =>
      (await import("@/app/actions/org-team.actions")).getOrganizationByIdAction(id),
    create: async (input) =>
      (await import("@/app/actions/org-team.actions")).createOrganizationAction(input),
    update: async (id, patch) =>
      (await import("@/app/actions/org-team.actions")).updateOrganizationAction(id, patch),
    switchActiveOrganization: async (id) =>
      (await import("@/app/actions/org-team.actions")).switchActiveOrganizationAction(id),
  },

  team: {
    list: async (orgId, query) =>
      (await import("@/app/actions/org-team.actions")).listTeamMembersAction(orgId, query),
    invite: async (orgId, input) =>
      (await import("@/app/actions/org-team.actions")).inviteTeamMemberAction(orgId, input),
    acceptInvitation: async (token) =>
      (await import("@/app/actions/org-team.actions")).acceptTeamInvitationAction(token),
    updateMember: async (orgId, memberId, patch) =>
      (await import("@/app/actions/org-team.actions")).updateTeamMemberAction(orgId, memberId, patch),
    removeMember: async (orgId, memberId) =>
      (await import("@/app/actions/org-team.actions")).removeTeamMemberAction(orgId, memberId),
    offboardMember: async (orgId, memberId, input) =>
      (await import("@/app/actions/org-team.actions")).offboardTeamMemberAction(orgId, memberId, input),
    listDepartments: async (orgId) =>
      (await import("@/app/actions/org-team.actions")).listDepartmentsAction(orgId),
    createDepartment: async (orgId, name) =>
      (await import("@/app/actions/org-team.actions")).createDepartmentAction(orgId, name),
    updateDepartment: async (orgId, deptId, name) =>
      (await import("@/app/actions/org-team.actions")).updateDepartmentAction(orgId, deptId, name),
    deleteDepartment: async (orgId, deptId) =>
      (await import("@/app/actions/org-team.actions")).deleteDepartmentAction(orgId, deptId),
    bulkImportMembers: async (orgId, rows) =>
      (await import("@/app/actions/org-team.actions")).bulkImportMembersAction(orgId, rows),
    getOrganization: async () =>
      (await import("@/app/actions/org-team.actions")).getActiveOrganizationAction(),
    updateOrganization: async (patch) =>
      (await import("@/app/actions/org-team.actions")).updateActiveOrganizationAction(patch),
    listMembers: async () =>
      (await import("@/app/actions/org-team.actions")).listActiveOrgMembersAction(),
    addMember: async (input) =>
      (await import("@/app/actions/org-team.actions")).addActiveOrgMemberAction(input),
    updateMemberRole: async (id, role) =>
      (await import("@/app/actions/org-team.actions")).updateActiveOrgMemberRoleAction(id, role),
    listInvitations: async () =>
      (await import("@/app/actions/org-team.actions")).listTeamInvitationsAction(),
    sendInvitation: async (input) =>
      (await import("@/app/actions/org-team.actions")).sendTeamInvitationAction(input),
    revokeInvitation: async (id) =>
      (await import("@/app/actions/org-team.actions")).revokeTeamInvitationAction(id),
    resendInvitation: async (id) =>
      (await import("@/app/actions/org-team.actions")).resendTeamInvitationAction(id),
  },

  cards: {
    list: async (query) => (await import("@/app/actions/card.actions")).listCardsAction(query),
    listPaginated: async (query) =>
      (await import("@/app/actions/card.actions")).listCardsPaginatedAction(query),
    getById: async (id) => (await import("@/app/actions/card.actions")).getCardByIdAction(id),
    getDraft: async (cardId) =>
      (await import("@/app/actions/card.actions")).getCardDraftAction(cardId),
    create: async (input) => (await import("@/app/actions/card.actions")).createCardAction(input),
    update: async (id, patch, options) =>
      (await import("@/app/actions/card.actions")).updateCardAction(id, patch, options),
    saveDraft: async (id, patch, expectedRevision) =>
      (await import("@/app/actions/card.actions")).saveCardDraftAction(id, patch, expectedRevision),
    publish: async (id, expectedRevision) =>
      (await import("@/app/actions/card.actions")).publishCardAction(id, expectedRevision),
    unpublish: async (id) =>
      (await import("@/app/actions/card.actions")).unpublishCardAction(id),
    archive: async (id) => (await import("@/app/actions/card.actions")).archiveCardAction(id),
    delete: async (id) => (await import("@/app/actions/card.actions")).deleteCardAction(id),
    remove: async (id) => (await import("@/app/actions/card.actions")).deleteCardAction(id),
    duplicate: async (id) => (await import("@/app/actions/card.actions")).duplicateCardAction(id),
    setStatus: async (id, status) =>
      (await import("@/app/actions/card.actions")).setCardStatusAction(id, status),
    isSlugAvailable: async (slug, excludeCardId) =>
      (await import("@/app/actions/card.actions")).isSlugAvailableAction(slug, excludeCardId),
    resolveSlug: async (slug) => (await import("@/app/actions/card.actions")).resolveSlugAction(slug),
    getPublishedBySlug: async (slug) =>
      (await import("@/app/actions/card.actions")).getPublishedCardBySlugAction(slug),
    getPublishedCardForOwnerPreview: async (cardId) =>
      (await import("@/app/actions/card.actions")).getPublishedCardForOwnerPreviewAction(cardId),
    listPublishedSlugs: async () =>
      (await import("@/app/actions/card.actions")).listPublishedSlugsAction(),
    listSamplePreviewCards: async () =>
      (await import("@/app/actions/card.actions")).listSamplePreviewCardsAction(),
  },

  admin: {
    getMetrics: async () => (await import("@/app/actions/admin.actions")).getAdminMetricsAction(),
    getReports: async (query) =>
      (await import("@/app/actions/admin.actions")).getAdminReportsAction(query),
    getPlatformSettings: async () =>
      (await import("@/app/actions/admin.actions")).getAdminPlatformSettingsAction(),
    updatePlatformSettings: async (input) =>
      (await import("@/app/actions/admin.actions")).updateAdminPlatformSettingsAction(input),
    listUsers: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminUsersAction(query),
    updateUserStatus: async (id, status) =>
      (await import("@/app/actions/admin.actions")).updateAdminUserStatusAction(id, status),
    listOrganizations: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminOrgsAction(query),
    updateOrganizationStatus: async (id, status) =>
      (await import("@/app/actions/admin.actions")).updateAdminOrgStatusAction(id, status),
    listCards: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminCardsAction(query),
    updateCard: async (id, patch) =>
      (await import("@/app/actions/admin.actions")).updateAdminCardAction(id, patch),
    listTemplates: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminTemplatesAction(query),
    createTemplate: async (input) =>
      (await import("@/app/actions/admin.actions")).createAdminTemplateAction(input),
    updateTemplate: async (id, patch) =>
      (await import("@/app/actions/admin.actions")).updateAdminTemplateAction(id, patch),
    listCategories: async () =>
      (await import("@/app/actions/admin.actions")).listAdminCategoriesAction(),
    saveCategory: async (input) =>
      (await import("@/app/actions/admin.actions")).saveAdminCategoryAction(input),
    listSubscriptions: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminSubscriptionsAction(query),
    listPayments: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminPaymentsAction(query),
    refundPayment: async (id) =>
      (await import("@/app/actions/admin.actions")).refundAdminPaymentAction(id),
    listNfcOrders: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminNfcOrdersAction(query),
    updateNfcOrderStatus: async (id, status) =>
      (await import("@/app/actions/admin.actions")).updateAdminNfcOrderStatusAction(id, status),
    listCoupons: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminCouponsAction(query),
    createCoupon: async (input) =>
      (await import("@/app/actions/admin.actions")).createAdminCouponAction(input),
    toggleCoupon: async (id) =>
      (await import("@/app/actions/admin.actions")).toggleAdminCouponAction(id),
    listSupportTickets: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminSupportTicketsAction(query),
    updateTicketStatus: async (id, status) =>
      (await import("@/app/actions/admin.actions")).updateAdminTicketStatusAction(id, status),
    replyToSupportTicket: async (id, input) =>
      (await import("@/app/actions/admin.actions")).replyToAdminSupportTicketAction(id, input),
    listAuditLogs: async (query) =>
      (await import("@/app/actions/admin.actions")).listAdminAuditLogsAction(query),
  },
};
