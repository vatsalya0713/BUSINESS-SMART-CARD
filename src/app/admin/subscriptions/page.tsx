"use client";

import { useEffect, useMemo, useState } from "react";

import { SearchInput } from "@/components/shared/search-input";
import { DemoDataNotice, PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/format";
import { services } from "@/services";
import type { AdminSubscription, PlanId } from "@/types";

export default function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<AdminSubscription[]>([]);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<PlanId | "all">("all");

  useEffect(() => {
    services.admin.listSubscriptions().then(setSubs);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subs
      .filter((s) => planFilter === "all" || s.planId === planFilter)
      .filter((s) => !q || s.customer.toLowerCase().includes(q));
  }, [subs, search, planFilter]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="Subscriptions" description="Overview of customer plan subscriptions and renewal cycles." />
      <DemoDataNotice>Subscription records are Phase 1 demo data.</DemoDataNotice>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search customer or organization…" />
        <Select value={planFilter} onValueChange={(v) => setPlanFilter(v as PlanId | "all")}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All plans</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="business">Business</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Billing</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Renews</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.customer}</td>
                <td className="px-4 py-3 text-xs font-semibold uppercase">{s.planId}</td>
                <td className="px-4 py-3 text-xs capitalize text-muted-foreground">{s.interval}</td>
                <td className="px-4 py-3 font-medium tabular-nums">{formatCurrency(s.amount, s.currency)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(s.renewsAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
