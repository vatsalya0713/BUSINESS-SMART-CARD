import { errResult, okResult } from "@/services/errors";
import type { NotificationRecord } from "@/types";

import type { NotificationService } from "../contracts/notification.contract";

const clone = <T,>(v: T): T => structuredClone(v);

let dashboardNotifications: NotificationRecord[] = [
  {
    id: "ntf_dash_1",
    title: "New lead from D2C Summit QR",
    body: "Rohan Verma requested an advisory consultation for a 15-person team.",
    category: "lead",
    href: "/dashboard/leads",
    read: false,
    createdAt: "2026-12-09T09:50:00+05:30",
  },
  {
    id: "ntf_dash_2",
    title: "Card reached 1,280 total views",
    body: "Aditi Sharma — Consulting crossed 1,200 views this month.",
    category: "system",
    href: "/dashboard/analytics",
    read: false,
    createdAt: "2026-12-09T08:00:00+05:30",
  },
  {
    id: "ntf_dash_3",
    title: "Team invitation accepted",
    body: "Vikram Nair joined the Sales workspace.",
    category: "team",
    href: "/dashboard/team/members",
    read: true,
    createdAt: "2026-12-08T16:20:00+05:30",
  },
];

let adminNotifications: NotificationRecord[] = [
  {
    id: "ntf_adm_1",
    title: "3 NFC orders awaiting print dispatch",
    body: "Batch #NFC-2026-12 is queued for brass engraving.",
    category: "admin",
    href: "/admin/nfc-orders",
    read: false,
    createdAt: "2026-12-09T09:45:00+05:30",
  },
  {
    id: "ntf_adm_2",
    title: "2 open high-priority support tickets",
    body: "Enterprise SSO & custom DNS tickets need review.",
    category: "admin",
    href: "/admin/support",
    read: false,
    createdAt: "2026-12-09T07:10:00+05:30",
  },
  {
    id: "ntf_adm_3",
    title: "1 flagged public card pending review",
    body: "Automated spam filter queued 1 new submission.",
    category: "admin",
    href: "/admin/cards",
    read: true,
    createdAt: "2026-12-08T20:15:00+05:30",
  },
];

function getScopeStore(scope: "dashboard" | "admin" = "dashboard") {
  return scope === "admin" ? adminNotifications : dashboardNotifications;
}

export const mockNotificationService = {
  async list(query = {}) {
    const store = getScopeStore(query.scope);
    const items = query.limit ? store.slice(0, query.limit) : store;
    return clone(items);
  },

  async listUnread(query = {}) {
    const unread = getScopeStore(query.scope).filter((n) => !n.read);
    return clone(query.limit ? unread.slice(0, query.limit) : unread);
  },

  async markRead(id) {
    for (const store of [dashboardNotifications, adminNotifications]) {
      const idx = store.findIndex((n) => n.id === id);
      if (idx !== -1) {
        store[idx] = { ...store[idx], read: true };
        return okResult(clone(store[idx]));
      }
    }
    return errResult("NOT_FOUND", "Notification not found.");
  },

  async markAllRead(query = {}) {
    const scope = query.scope ?? "dashboard";
    let updatedCount = 0;
    if (scope === "admin") {
      adminNotifications = adminNotifications.map((n) => {
        if (!n.read) updatedCount++;
        return { ...n, read: true };
      });
    } else {
      dashboardNotifications = dashboardNotifications.map((n) => {
        if (!n.read) updatedCount++;
        return { ...n, read: true };
      });
    }
    return okResult({ updatedCount });
  },
} satisfies NotificationService;
