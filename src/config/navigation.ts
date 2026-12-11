import { LuChartColumn as BarChart3, LuBlocks as Blocks, LuBuilding2 as Building2, LuCreditCard as CreditCard, LuFileClock as FileClock, LuFolderTree as FolderTree, LuGauge as Gauge, LuGlobe as Globe, LuCircleHelp as HelpCircle, LuInbox as Inbox, LuLayoutDashboard as LayoutDashboard, LuLayoutTemplate as LayoutTemplate, LuLifeBuoy as LifeBuoy, LuNfc as Nfc, LuQrCode as QrCode, LuReceipt as Receipt, LuSettings as Settings, LuShieldCheck as ShieldCheck, LuContact as Contact, LuSparkles as Sparkles, LuTicket as Ticket, LuUsers as Users, LuWalletCards as WalletCards, LuIdCard as IdCard, LuFileChartColumn as FileBarChart } from "react-icons/lu";
import type { IconType } from "react-icons";

import { canAccessAdminPath } from "@/lib/platform-roles";
import type { TeamRole, UserRole } from "@/types";

export interface NavItem {
  title: string;
  href: string;
  icon?: IconType;
  description?: string;
  badge?: string;
  /** Team roles allowed to see this item. Omitted = everyone. UI-only in Phase 1. */
  roles?: TeamRole[];
  /** Match nested routes as active (default true for non-root items). */
  exact?: boolean;
  external?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/* -------------------------------------------------------------- Marketing */
export const marketingNav: NavItem[] = [
  { title: "Features", href: "/features" },
  { title: "Templates", href: "/templates" },
  { title: "Pricing", href: "/pricing" },
  { title: "Solutions", href: "/features#teams" },
  { title: "Resources", href: "/about" },
  { title: "FAQ", href: "/faq" },
];

export const footerNav: NavGroup[] = [
  {
    label: "Product",
    items: [
      { title: "Features", href: "/features" },
      { title: "Templates", href: "/templates" },
      { title: "Pricing", href: "/pricing" },
      { title: "NFC Cards", href: "/features#nfc" },
      { title: "For Teams", href: "/features#teams" },
    ],
  },
  {
    label: "Company",
    items: [
      { title: "About", href: "/about" },
      { title: "Contact", href: "/contact" },
      { title: "Resources", href: "/features" },
      { title: "FAQ", href: "/faq" },
    ],
  },
  {
    label: "Examples",
    items: [
      { title: "Doctor", href: "/v/dr-ananya-rao" },
      { title: "Real Estate", href: "/v/vikram-malhotra" },
      { title: "Freelancer", href: "/v/aarav-designs" },
      { title: "Corporate", href: "/v/priya-nair" },
      { title: "Business Owner", href: "/v/rohan-chai-co" },
    ],
  },
  {
    label: "Legal",
    items: [
      { title: "Privacy Policy", href: "/privacy" },
      { title: "Terms of Service", href: "/terms" },
    ],
  },
];

/* -------------------------------------------------------------- Dashboard */
export const dashboardNav: NavGroup[] = [
  {
    label: "Main",
    items: [
      { title: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
      { title: "My Cards", href: "/dashboard/cards", icon: IdCard },
      { title: "AI Custom Studio", href: "/dashboard/custom-studio", icon: Sparkles, badge: "New" },
      { title: "Templates", href: "/dashboard/templates", icon: LayoutTemplate },
      { title: "Leads", href: "/dashboard/leads", icon: Inbox, badge: "4" },
      { title: "Contacts", href: "/dashboard/contacts", icon: Contact },
      { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Business",
    items: [
      { title: "QR Manager", href: "/dashboard/qr", icon: QrCode },
      { title: "Team", href: "/dashboard/team", icon: Users, roles: ["owner", "admin", "manager"] },
      { title: "Custom Domains", href: "/dashboard/domains", icon: Globe, roles: ["owner", "admin"] },
      { title: "Integrations", href: "/dashboard/integrations", icon: Blocks, roles: ["owner", "admin"] },
    ],
  },
  {
    label: "Account",
    items: [
      { title: "Subscription", href: "/dashboard/billing", icon: CreditCard, roles: ["owner", "admin"] },
      { title: "Settings", href: "/dashboard/settings", icon: Settings },
      { title: "Help & Support", href: "/contact", icon: HelpCircle },
    ],
  },
];

/* ------------------------------------------------------------------ Admin */
export const adminNav: NavGroup[] = [
  {
    label: "Platform",
    items: [
      { title: "Dashboard", href: "/admin", icon: Gauge, exact: true },
      { title: "Users", href: "/admin/users", icon: Users },
      { title: "Organizations", href: "/admin/organizations", icon: Building2 },
      { title: "Cards", href: "/admin/cards", icon: WalletCards },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { title: "Templates", href: "/admin/templates", icon: LayoutTemplate },
      { title: "Categories", href: "/admin/categories", icon: FolderTree },
    ],
  },
  {
    label: "Commerce",
    items: [
      { title: "Subscriptions", href: "/admin/subscriptions", icon: Receipt },
      { title: "Payments", href: "/admin/payments", icon: CreditCard },
      { title: "NFC Orders", href: "/admin/nfc-orders", icon: Nfc },
      { title: "Coupons", href: "/admin/coupons", icon: Ticket },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Reports", href: "/admin/reports", icon: FileBarChart },
      { title: "Support", href: "/admin/support", icon: LifeBuoy },
      { title: "Audit Logs", href: "/admin/audit-logs", icon: FileClock },
      { title: "Settings", href: "/admin/settings", icon: ShieldCheck },
    ],
  },
];

export function isNavItemActive(item: NavItem, pathname: string) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Filter nav groups by the viewer's team role (UI-only; enforced by backend later). */
export function filterNavByRole(groups: NavGroup[], role: TeamRole): NavGroup[] {
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(role)) }))
    .filter((g) => g.items.length > 0);
}

/** Filter admin nav groups by platform admin role (UI convenience only; enforced server-side). */
export function filterAdminNavByRole(groups: NavGroup[], platformRole: UserRole): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => canAccessAdminPath(platformRole, i.href)),
    }))
    .filter((g) => g.items.length > 0);
}
