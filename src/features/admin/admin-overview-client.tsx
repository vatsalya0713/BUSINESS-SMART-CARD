"use client";

import Link from "next/link";
import { LuActivity as Activity, LuArrowUpRight as ArrowUpRight, LuBuilding2 as Building2, LuCreditCard as CreditCard, LuIdCard as IdCard, LuNfc as Nfc, LuReceipt as Receipt, LuUsers as Users, LuWalletCards as WalletCards } from "react-icons/lu";

import { AreaChart, DonutChart } from "@/components/charts";
import { StatCard } from "@/components/shared/stat-card";
import { DemoDataNotice, PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import type { AdminMetric, NfcOrder, User } from "@/types";

const ICON_MAP = {
  totalUsers: Users,
  activeUsers: Activity,
  totalCards: IdCard,
  publishedCards: WalletCards,
  organizations: Building2,
  revenueDemo: CreditCard,
  activeSubscriptions: Receipt,
  pendingOrders: Nfc,
} as const;

const PLATFORM_GROWTH = [
  { label: "Jul", value: 8400, secondary: 1920 },
  { label: "Aug", value: 9650, secondary: 2210 },
  { label: "Sep", value: 11200, secondary: 2540 },
  { label: "Oct", value: 12450, secondary: 2890 },
  { label: "Nov", value: 13680, secondary: 3180 },
  { label: "Dec", value: 14820, secondary: 3420 },
];

const PLAN_MIX = [
  { label: "Free", value: 11400 },
  { label: "Pro", value: 2540 },
  { label: "Business", value: 760 },
  { label: "Enterprise", value: 120 },
];

export function AdminOverviewClient({
  metrics,
  users,
  orders,
}: {
  metrics: AdminMetric[];
  users: User[];
  orders: NfcOrder[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform Operations"
        title="Super Admin Overview"
        description="Monitor platform adoption, templates, subscriptions and NFC fulfillment."
        actions={
          <Button variant="outline" asChild>
            <Link href="/admin/reports">
              Platform Reports <ArrowUpRight />
            </Link>
          </Button>
        }
      />

      <DemoDataNotice>Platform metrics and revenue figures shown here are Phase 1 demo data.</DemoDataNotice>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m, idx) => (
          <StatCard
            key={m.key}
            label={m.label}
            value={m.format === "currency" ? formatCurrency(m.value, "INR", { compact: true }) : m.value}
            format={m.format === "currency" ? "raw" : "number"}
            change={m.change}
            icon={ICON_MAP[m.key as keyof typeof ICON_MAP]}
            index={idx}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <SectionCard title="Platform User & Subscription Growth" description="Total users vs paid subscriptions (demo)">
          <AreaChart data={PLATFORM_GROWTH} caption="Platform growth chart" valueLabel="Users" secondaryLabel="Paid Subs" />
        </SectionCard>

        <SectionCard title="Plan Distribution" description="Active accounts by tier">
          <DonutChart data={PLAN_MIX} caption="Accounts by plan tier" />
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Recent Users"
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/users">Manage users</Link>
            </Button>
          }
        >
          <div className="divide-y">
            {users.slice(0, 5).map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase text-muted-foreground">{u.planId}</span>
                  <StatusBadge status={u.status} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent NFC Card Orders"
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/nfc-orders">All orders</Link>
            </Button>
          }
        >
          <div className="divide-y">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">
                    {o.id} · {o.customer}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {o.cardType} × {o.quantity} · {o.city}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
