"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import { services } from "@/services";
import type { SupportTicket } from "@/types";

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState("");

  useEffect(() => {
    services.admin.listSupportTickets().then(setTickets);
  }, []);

  async function setStatus(id: string, status: SupportTicket["status"]) {
    const res = await services.admin.updateTicketStatus(id, status);
    if (res.ok && res.data) {
      setTickets((prev) => prev.map((t) => (t.id === id ? res.data! : t)));
      if (selected?.id === id) setSelected(res.data);
      toast.success(`Ticket ${id} marked ${status}`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Operations" title="Support Queue" description="Triage customer support requests and domain verification tickets." />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Ticket</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {tickets.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <p className="font-mono text-xs text-muted-foreground">{t.id}</p>
                  <p className="font-medium">{t.subject}</p>
                </td>
                <td className="px-4 py-3 text-xs">{t.customer}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.priority} />
                </td>
                <td className="px-4 py-3">
                  <Select value={t.status} onValueChange={(v) => setStatus(t.id, v as SupportTicket["status"])}>
                    <SelectTrigger className="h-8 w-32 text-xs">
                      <StatusBadge status={t.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {(["open", "pending", "resolved", "closed"] as const).map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(t.updatedAt)}</td>
                <td className="px-4 py-3 text-right">
                  <Button size="xs" variant="outline" onClick={() => setSelected(t)}>
                    Respond
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent>
          {selected && (
            <div className="space-y-4 p-1">
              <SheetHeader>
                <SheetTitle>{selected.id}</SheetTitle>
                <SheetDescription>{selected.subject}</SheetDescription>
              </SheetHeader>
              <p className="text-xs text-muted-foreground">Customer: {selected.customer}</p>
              <Textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write internal note or customer reply…" />
              <Button
                className="w-full"
                onClick={() => {
                  setReply("");
                  setStatus(selected.id, "resolved");
                }}
              >
                Send Reply &amp; Resolve (Demo)
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
