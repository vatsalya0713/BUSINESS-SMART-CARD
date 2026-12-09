"use client";

import { Download, Inbox, Mail, MessageCircle, Phone, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatDateTime } from "@/lib/format";
import { mailtoHref, telHref, whatsappHref } from "@/lib/safe-url";
import { buildCsvString } from "@/lib/csv";
import { services } from "@/services";
import type { BusinessCard, Lead, LeadStatus } from "@/types";

const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "converted", "lost"];

export function LeadsClient({ initialLeads, cards }: { initialLeads: Lead[]; cards: BusinessCard[] }) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const [cardFilter, setCardFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [noteInput, setNoteInput] = useState("");

  const cardName = (id: string) => cards.find((c) => c.id === id)?.name ?? "Business Card";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => status === "all" || l.status === status)
      .filter((l) => cardFilter === "all" || l.cardId === cardFilter)
      .filter(
        (l) =>
          !q ||
          l.name.toLowerCase().includes(q) ||
          (l.email?.toLowerCase().includes(q) ?? false) ||
          (l.company?.toLowerCase().includes(q) ?? false) ||
          l.message.toLowerCase().includes(q),
      );
  }, [leads, search, status, cardFilter]);

  async function changeStatus(id: string, nextStatus: LeadStatus) {
    const res = await services.leads.updateStatus(id, nextStatus);
    if (res.ok && res.data) {
      setLeads((prev) => prev.map((l) => (l.id === id ? res.data! : l)));
      if (selected?.id === id) setSelected(res.data);
      toast.success(`Lead status updated to ${nextStatus}`);
    }
  }

  async function addNote() {
    if (!selected || !noteInput.trim()) return;
    const res = await services.leads.addNote(selected.id, { body: noteInput });
    if (res.ok && res.data) {
      setLeads((prev) => prev.map((l) => (l.id === selected.id ? res.data! : l)));
      setSelected(res.data);
      setNoteInput("");
      toast.success("Note added (demo)");
    } else {
      toast.error(res.error ?? "Unable to add note");
    }
  }

  async function deleteLead(id: string) {
    await services.leads.delete(id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Lead removed (demo)");
  }

  function exportCsv() {
    const rows = [
      ["Name", "Company", "Email", "Phone", "Status", "Source", "Date"],
      ...filtered.map((l) => [l.name, l.company ?? "", l.email ?? "", l.phone ?? "", l.status, l.source, l.createdAt]),
    ];
    const csv = buildCsvString(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leads-demo.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Exported ${filtered.length} leads to CSV`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lead Inbox"
        title="Enquiries & Leads"
        description="Track enquiries captured from your digital business cards and update conversion statuses."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download /> Export CSV
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search leads by name, company or message…" />
        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus | "all")}>
            <SelectTrigger className="w-36" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {LEAD_STATUSES.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={cardFilter} onValueChange={setCardFilter}>
            <SelectTrigger className="w-52" aria-label="Filter by card">
              <SelectValue placeholder="All cards" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cards</SelectItem>
              {cards.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No leads match your filters"
          description="Share your digital business card QR or URL to collect enquiries directly into this inbox."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Card</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((lead) => (
                <tr key={lead.id} className="hover:bg-subtle/60">
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setSelected(lead)} className="text-left font-medium hover:text-primary">
                      {lead.name}
                    </button>
                    <p className="text-xs text-muted-foreground">{lead.company || lead.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{cardName(lead.cardId)}</td>
                  <td className="px-4 py-3 text-xs capitalize text-muted-foreground">{lead.source.replace("_", " ")}</td>
                  <td className="px-4 py-3">
                    <Select value={lead.status} onValueChange={(v) => changeStatus(lead.id, v as LeadStatus)}>
                      <SelectTrigger className="h-8 w-32 text-xs">
                        <StatusBadge status={lead.status} />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_STATUSES.map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(lead.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button size="xs" variant="outline" onClick={() => setSelected(lead)}>
                        View
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Delete ${lead.name}`}
                        onClick={() => deleteLead(lead.id)}
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lead Detail Sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <div className="space-y-6 p-1">
              <SheetHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <SheetTitle>{selected.name}</SheetTitle>
                  <StatusBadge status={selected.status} />
                </div>
                <SheetDescription>
                  {selected.company ? `${selected.company} · ` : ""}
                  {formatDateTime(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap gap-2">
                {telHref(selected.phone) && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={telHref(selected.phone)!}>
                      <Phone /> Call
                    </a>
                  </Button>
                )}
                {whatsappHref(selected.phone) && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={whatsappHref(selected.phone)!} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="text-emerald-600" /> WhatsApp
                    </a>
                  </Button>
                )}
                {mailtoHref(selected.email) && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={mailtoHref(selected.email)!}>
                      <Mail /> Email
                    </a>
                  </Button>
                )}
              </div>

              <div className="rounded-xl border bg-subtle p-4 text-sm">
                <p className="type-overline text-muted-foreground">Enquiry Message</p>
                <p className="mt-2 leading-relaxed">{selected.message}</p>
              </div>

              <div className="space-y-3">
                <p className="type-h4">Notes ({selected.notes.length})</p>
                <div className="flex gap-2">
                  <Input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a follow-up note…"
                    onKeyDown={(e) => e.key === "Enter" && addNote()}
                  />
                  <Button type="button" size="sm" onClick={addNote}>
                    <Plus /> Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {selected.notes.map((n) => (
                    <div key={n.id} className="rounded-lg border bg-card p-3 text-xs">
                      <p>{n.body}</p>
                      <p className="mt-1 text-muted-foreground">
                        {n.author} · {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
