import { mockServicesBundle, type ServiceRegistry } from "./mock-provider";

/**
 * Strictly browser-safe Supabase service adapter (`"use client"` compatible).
 * Uses dynamic imports to invoke `"use server"` Server Actions lazily so client
 * bundles and mock-mode tests never eagerly pull server modules.
 */
export const supabaseBrowserServicesBundle: ServiceRegistry = {
  ...mockServicesBundle,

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
    ...mockServicesBundle.team,
    list: async (orgId, query) =>
      (await import("@/app/actions/org-team.actions")).listTeamMembersAction(orgId, query),
    invite: async (orgId, input) =>
      (await import("@/app/actions/org-team.actions")).inviteTeamMemberAction(orgId, input),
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
  },

  cards: {
    ...mockServicesBundle.cards,
    list: async (query) => (await import("@/app/actions/card.actions")).listCardsAction(query),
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
    setStatus: async (id, status) =>
      (await import("@/app/actions/card.actions")).setCardStatusAction(id, status),
  },

  admin: {
    ...mockServicesBundle.admin,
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
  },
};
