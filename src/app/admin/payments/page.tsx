"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { DemoDataNotice, PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { services } from "@/services";
import type { Payment } from "@/types";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    services.admin.listPayments().then(setPayments);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => !q || p.customer.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }, [payments, search]);

  async function refund(id: string) {
    const res = await services.admin.refundPayment(id);
    if (res.ok && res.data) {
      setPayments((prev) => prev.map((p) => (p.id === id ? res.data! : p)));
      toast.success("Payment marked refunded (demo)");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="Payments" description="Platform transaction log across subscriptions, NFC cards and templates." />
      <DemoDataNotice>Display-only transactions — no real gateway calls occur in Phase 1.</DemoDataNotice>
      <SearchInput value={search} onChange={setSearch} placeholder="Search payments…" />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">ID</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.id}</td>
                <td className="px-4 py-3 font-medium">{p.customer}</td>
                <td className="px-4 py-3 text-xs">{p.description}</td>
                <td className="px-4 py-3 text-xs uppercase text-muted-foreground">{p.method}</td>
                <td className="px-4 py-3 font-medium tabular-nums">{formatCurrency(p.amount, p.currency)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(p.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  {p.status === "succeeded" && (
                    <ConfirmDialog
                      trigger={
                        <Button size="xs" variant="outline">
                          Refund
                        </Button>
                      }
                      title="Issue demo refund?"
                      description={`Mark ${formatCurrency(p.amount, p.currency)} to ${p.customer} as refunded in demo state.`}
                      confirmLabel="Mark refunded"
                      onConfirm={() => refund(p.id).then(() => undefined)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
