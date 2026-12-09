"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { services } from "@/services";
import type { NfcOrder, NfcOrderStatus } from "@/types";

const ORDER_STATUSES: NfcOrderStatus[] = ["pending", "processing", "printed", "shipped", "delivered", "cancelled"];

export default function AdminNfcOrdersPage() {
  const [orders, setOrders] = useState<NfcOrder[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<NfcOrderStatus | "all">("all");

  useEffect(() => {
    services.admin.listNfcOrders().then(setOrders);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => statusFilter === "all" || o.status === statusFilter)
      .filter((o) => !q || o.customer.toLowerCase().includes(q) || o.id.toLowerCase().includes(q) || o.city.toLowerCase().includes(q));
  }, [orders, search, statusFilter]);

  async function changeStatus(id: string, status: NfcOrderStatus) {
    const res = await services.admin.updateNfcOrderStatus(id, status);
    if (res.ok && res.data) {
      setOrders((prev) => prev.map((o) => (o.id === id ? res.data! : o)));
      toast.success(`Order ${id} updated to ${status}`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hardware" title="NFC Card Orders" description="Track engraving, printing and shipping stages for physical NFC card orders." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search order ID, customer or city…" />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as NfcOrderStatus | "all")}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Card Type &amp; Qty</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Ordered</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{o.id}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{o.customer}</p>
                  <p className="text-xs text-muted-foreground">{o.city}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  {o.cardType} × {o.quantity}
                </td>
                <td className="px-4 py-3 font-medium tabular-nums">{formatCurrency(o.amount, o.currency)}</td>
                <td className="px-4 py-3">
                  <Select value={o.status} onValueChange={(v) => changeStatus(o.id, v as NfcOrderStatus)}>
                    <SelectTrigger className="h-8 w-36 text-xs">
                      <StatusBadge status={o.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
