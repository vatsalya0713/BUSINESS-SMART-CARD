"use server";

import type { AdminListQuery } from "@/services/contracts/admin.contract";
import { getServerServices } from "@/services/server";
import type { AdminOrganization, PlatformSettings, UserStatus } from "@/types";

export async function getAdminMetricsAction() {
  return getServerServices().admin.getMetrics();
}

export async function getAdminReportsAction(query?: { range?: "30d" | "90d" | "12m" }) {
  return getServerServices().admin.getReports(query);
}

export async function getAdminPlatformSettingsAction() {
  return getServerServices().admin.getPlatformSettings();
}

export async function updateAdminPlatformSettingsAction(input: Omit<PlatformSettings, "updatedAt">) {
  return getServerServices().admin.updatePlatformSettings(input);
}

export async function listAdminUsersAction(query?: AdminListQuery) {
  return getServerServices().admin.listUsers(query);
}

export async function updateAdminUserStatusAction(id: string, status: UserStatus) {
  return getServerServices().admin.updateUserStatus(id, status);
}

export async function listAdminOrgsAction(query?: AdminListQuery) {
  return getServerServices().admin.listOrganizations(query);
}

export async function updateAdminOrgStatusAction(id: string, status: AdminOrganization["status"]) {
  return getServerServices().admin.updateOrganizationStatus(id, status);
}
