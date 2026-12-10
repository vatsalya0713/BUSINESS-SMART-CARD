import "server-only";

import { hasAdminPermission, type AdminPermission } from "@/lib/platform-roles";
import { AppServiceError } from "@/services/errors";
import type { CurrentUserContext, UserRole } from "@/types";

export type { AdminPermission };

/**
 * Server-only authorization and boundary guards.
 *
 * Phase 2A defines strict module boundaries (`import "server-only"`) so that
 * privileged server logic, service-role database clients, webhook verification,
 * and admin entitlement checks added in Phase 2B can NEVER be accidentally
 * imported into Client Components.
 */
export function assertAuthenticatedServerContext(
  ctx: CurrentUserContext | null,
): CurrentUserContext {
  if (!ctx) {
    throw new AppServiceError("UNAUTHENTICATED", "Authentication is required on the server.");
  }
  return ctx;
}

export function assertPlatformRole(
  ctx: CurrentUserContext | null,
  allowedRoles: readonly UserRole[],
): CurrentUserContext {
  const authed = assertAuthenticatedServerContext(ctx);
  if (!allowedRoles.includes(authed.platformRole)) {
    throw new AppServiceError("FORBIDDEN", "You do not have permission to perform this server operation.");
  }
  return authed;
}

export function assertAdminPermission(
  ctx: CurrentUserContext | null,
  permission: AdminPermission,
): CurrentUserContext {
  const authed = assertAuthenticatedServerContext(ctx);
  if (!hasAdminPermission(authed.platformRole, permission)) {
    throw new AppServiceError("FORBIDDEN", "You do not have permission to perform this administrative operation.");
  }
  return authed;
}

export function assertOrganizationScope(
  ctx: CurrentUserContext | null,
  organizationId: string,
): CurrentUserContext {
  const authed = assertAuthenticatedServerContext(ctx);
  const hasMembership = authed.memberships.some(
    (m) => m.organizationId === organizationId && m.status === "active",
  );
  if (!hasMembership) {
    throw new AppServiceError("FORBIDDEN", "User does not belong to the requested organization.");
  }
  return authed;
}
