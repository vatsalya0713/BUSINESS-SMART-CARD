import type { PlatformAdminRole, UserRole } from "@/types/domain";

export type AdminPermission =
  | "admin:panel"
  | "admin:metrics:read"
  | "admin:reports:read"
  | "admin:users:read"
  | "admin:users:write"
  | "admin:organizations:read"
  | "admin:organizations:write"
  | "admin:cards:read"
  | "admin:cards:write"
  | "admin:templates:manage"
  | "admin:categories:manage"
  | "admin:billing:read"
  | "admin:billing:write"
  | "admin:nfc:manage"
  | "admin:coupons:manage"
  | "admin:support:read"
  | "admin:support:write"
  | "admin:audit:read"
  | "admin:settings:read"
  | "admin:settings:write";

export const SUPER_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  "admin:panel",
  "admin:metrics:read",
  "admin:reports:read",
  "admin:users:read",
  "admin:users:write",
  "admin:organizations:read",
  "admin:organizations:write",
  "admin:cards:read",
  "admin:cards:write",
  "admin:templates:manage",
  "admin:categories:manage",
  "admin:billing:read",
  "admin:billing:write",
  "admin:nfc:manage",
  "admin:coupons:manage",
  "admin:support:read",
  "admin:support:write",
  "admin:audit:read",
  "admin:settings:read",
  "admin:settings:write",
] as const;

export const SUPPORT_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  "admin:panel",
  "admin:users:read",
  "admin:organizations:read",
  "admin:support:read",
  "admin:support:write",
] as const;

const ROLE_PERMISSION_SET: Record<UserRole, ReadonlySet<AdminPermission>> = {
  user: new Set<AdminPermission>(),
  super_admin: new Set<AdminPermission>(SUPER_ADMIN_PERMISSIONS),
  support_admin: new Set<AdminPermission>(SUPPORT_ADMIN_PERMISSIONS),
};

const SUPPORT_ADMIN_ALLOWED_PREFIXES = [
  "/admin/support",
  "/admin/users",
  "/admin/organizations",
] as const;

export function isPlatformAdminRole(role: UserRole): role is PlatformAdminRole {
  return role === "super_admin" || role === "support_admin";
}

export function hasAdminPermission(role: UserRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSION_SET[role]?.has(permission) ?? false;
}

export function canAccessAdminPath(role: UserRole, pathname: string): boolean {
  if (role === "super_admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/");
  }
  if (role === "support_admin") {
    return SUPPORT_ADMIN_ALLOWED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
  }
  return false;
}

export function getDefaultAdminLandingPath(role: UserRole): string {
  if (role === "super_admin") return "/admin";
  if (role === "support_admin") return "/admin/support";
  return "/dashboard";
}
