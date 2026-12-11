"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuArrowUpRight as ArrowUpRight, LuCalendarClock as CalendarClock, LuCircleCheck as CheckCircle2, LuDownload as Download, LuInbox as Inbox, LuMail as Mail, LuPhone as Phone, LuPlus as Plus, LuTrash2 as Trash2, LuUserPlus as UserPlus, LuCircleX as XCircle } from "react-icons/lu";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { WhatsAppIcon } from "@/components/shared/social-icon";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import { mailtoHref, telHref, whatsappHref } from "@/lib/safe-url";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { createManualLeadSchema } from "@/lib/validations/lead.schema";
import { services } from "@/services";
import type {
  BusinessCard,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  TeamMember,
} from "@/types";

const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "proposal_sent",
  "converted",
  "lost",
];

const LEAD_PRIORITIES: LeadPriority[] = ["low", "medium", "high", "urgent"];

const LEAD_SOURCES: LeadSource[] = [
  "public_website",
  "enquiry_form",
  "qr_code",
  "qr_scan",
  "nfc_tap",
  "manual",
  "referral",
  "whatsapp",
  "direct",
  "other",
];

const PRIORITY_WEIGHT: Record<LeadPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const PAGE_SIZE = 12;

type ManualLeadValues = z.input<typeof createManualLeadSchema>;

export function LeadsClient({
  initialLeads,
  cards,
  teamMembers = [],
}: {
  initialLeads: Lead[];
  cards: BusinessCard[];
  teamMembers?: TeamMember[];
}) {
  const isSupabase = isSupabaseProviderEnabled();
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const [priority, setPriority] = useState<LeadPriority | "all">("all");
  const [source, setSource] = useState<LeadSource | "all">("all");
  const [cardFilter, setCardFilter] = useState<string>("all");
  const [dateWindow, setDateWindow] = useState<"all" | "7d" | "30d" | "90d">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "priority" | "next_followup">("newest");
  const [onlyPendingFollowups, setOnlyPendingFollowups] = useState(false);
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<Lead | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [lostPrompt, setLostPrompt] = useState<{ leadId: string; name: string } | null>(null);
  const [lostReasonInput, setLostReasonInput] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ManualLeadValues>({
    resolver: zodResolver(createManualLeadSchema),
    defaultValues: {
      cardId: cards[0]?.id ?? "",
      name: "",
      email: "",
      phone: "",
      company: "",
      subject: "",
      message: "",
      preferredContactMethod: "phone",
      source: "manual",
      priority: "medium",
    },
  });

  const watchedCardId = watch("cardId");

  const cardName = (id: string, fallback?: string) =>
    cards.find((c) => c.id === id)?.name ?? fallback ?? "Business Card";

  const metrics = useMemo(() => {
    const total = leads.length;
    const newCount = leads.filter((l) => l.status === "new").length;
    const contactedCount = leads.filter((l) => l.status === "contacted").length;
    const qualifiedCount = leads.filter(
      (l) => l.status === "qualified" || l.status === "proposal_sent",
    ).length;
    const convertedCount = leads.filter((l) => l.status === "converted").length;
    const lostCount = leads.filter((l) => l.status === "lost").length;
    const pendingFollowups = leads.filter(
      (l) =>
        Boolean(l.nextFollowUpAt) ||
        (l.followups?.some((f) => f.status === "pending") ?? false),
    ).length;
    return {
      total,
      newCount,
      contactedCount,
      qualifiedCount,
      convertedCount,
      lostCount,
      pendingFollowups,
    };
  }, [leads]);

  const dateFromIso = useMemo(() => {
    if (dateWindow === "all") return undefined;
    const days = dateWindow === "7d" ? 7 : dateWindow === "30d" ? 30 : 90;
    return new Date(Date.now() - days * 86_400_000).toISOString();
  }, [dateWindow]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = leads
      .filter((l) => status === "all" || l.status === status)
      .filter((l) => priority === "all" || (l.priority ?? "medium") === priority)
      .filter((l) => source === "all" || l.source === source)
      .filter((l) => cardFilter === "all" || l.cardId === cardFilter)
      .filter((l) => !dateFromIso || l.createdAt >= dateFromIso)
      .filter(
        (l) =>
          !onlyPendingFollowups ||
          Boolean(l.nextFollowUpAt) ||
          (l.followups?.some((f) => f.status === "pending") ?? false),
      )
      .filter(
        (l) =>
          !q ||
          l.name.toLowerCase().includes(q) ||
          (l.email?.toLowerCase().includes(q) ?? false) ||
          (l.phone?.toLowerCase().includes(q) ?? false) ||
          (l.company?.toLowerCase().includes(q) ?? false) ||
          (l.subject?.toLowerCase().includes(q) ?? false) ||
          l.message.toLowerCase().includes(q),
      );

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === "priority") {
        return (
          (PRIORITY_WEIGHT[b.priority ?? "medium"] ?? 2) -
          (PRIORITY_WEIGHT[a.priority ?? "medium"] ?? 2)
        );
      }
      if (sortBy === "next_followup") {
        if (!a.nextFollowUpAt && !b.nextFollowUpAt) return b.createdAt.localeCompare(a.createdAt);
        if (!a.nextFollowUpAt) return 1;
        if (!b.nextFollowUpAt) return -1;
        return a.nextFollowUpAt.localeCompare(b.nextFollowUpAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [leads, search, status, priority, source, cardFilter, dateFromIso, onlyPendingFollowups, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );

  async function applyStatusChange(id: string, nextStatus: LeadStatus, lostReason?: string) {
    const res = await services.leads.updateStatus(id, nextStatus, lostReason ? { lostReason } : undefined);
    if (res.ok && res.data) {
      setLeads((prev) => prev.map((l) => (l.id === id ? res.data! : l)));
      if (selected?.id === id) setSelected(res.data);
      toast.success(`Lead status updated to ${nextStatus.replace("_", " ")}`);
    } else {
      toast.error(res.error ?? "Unable to update lead status");
    }
  }

  async function handleStatusSelect(lead: Lead, nextStatus: LeadStatus) {
    if (nextStatus === "lost") {
      setLostReasonInput(lead.lostReason ?? "");
      setLostPrompt({ leadId: lead.id, name: lead.name });
      return;
    }
    await applyStatusChange(lead.id, nextStatus);
  }

  async function confirmLostReason() {
    if (!lostPrompt) return;
    await applyStatusChange(lostPrompt.leadId, "lost", lostReasonInput.trim() || undefined);
    setLostPrompt(null);
    setLostReasonInput("");
  }

  async function changePriority(id: string, nextPriority: LeadPriority) {
    const res = await services.leads.updatePriority(id, nextPriority);
    if (res.ok && res.data) {
      setLeads((prev) => prev.map((l) => (l.id === id ? res.data! : l)));
      if (selected?.id === id) setSelected(res.data);
      toast.success(`Priority set to ${nextPriority}`);
    } else {
      toast.error(res.error ?? "Unable to update priority");
    }
  }

  async function addNote() {
    if (!selected || !noteInput.trim()) return;
    const res = await services.leads.addNote(selected.id, { body: noteInput });
    if (res.ok && res.data) {
      setLeads((prev) => prev.map((l) => (l.id === selected.id ? res.data! : l)));
      setSelected(res.data);
      setNoteInput("");
      toast.success(isSupabase ? "Note saved" : "Note added (demo)");
    } else {
      toast.error(res.error ?? "Unable to add note");
    }
  }

  async function confirmDeleteLead() {
    if (!deleteTarget) return;
    const res = await services.leads.delete(deleteTarget.id);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to remove lead");
      return;
    }
    setLeads((prev) => prev.filter((l) => l.id !== deleteTarget.id));
    if (selected?.id === deleteTarget.id) setSelected(null);
    setDeleteTarget(null);
    toast.success(isSupabase ? "Lead deleted" : "Lead removed (demo)");
  }

  async function onCreateManualLead(values: ManualLeadValues) {
    const res = await services.leads.createManual(values);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to add lead");
      return;
    }
    setLeads((prev) => [res.data!, ...prev]);
    setAddOpen(false);
    reset({
      cardId: cards[0]?.id ?? "",
      name: "",
      email: "",
      phone: "",
      company: "",
      subject: "",
      message: "",
      preferredContactMethod: "phone",
      source: "manual",
      priority: "medium",
    });
    toast.success(isSupabase ? "Manual lead added" : "Manual lead added (demo)");
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await services.leads.exportCsv({
        search: search.trim() || undefined,
        status,
        priority,
        source,
        cardId: cardFilter,
        dateFrom: dateFromIso,
        sortBy,
        onlyPendingFollowups,
      });
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to export leads CSV");
        return;
      }
      const blob = new Blob([res.data.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.data.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported ${res.data.count} authorized lead(s) to CSV`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lead Inbox & CRM"
        title="Enquiries & Leads"
        description="Capture public card enquiries, manage follow-ups, assign team members, and convert qualified prospects into contacts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0 || exporting}>
              <Download /> {exporting ? "Exporting…" : "Export CSV"}
            </Button>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button disabled={cards.length === 0}>
                  <UserPlus /> Add Lead
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Log Manual Lead</DialogTitle>
                  <DialogDescription>
                    Record an offline, referral, or WhatsApp prospect directly against one of your cards.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(onCreateManualLead)} className="space-y-3" noValidate>
                  <div>
                    <Label htmlFor="manual-lead-card">Associated Card *</Label>
                    <Select
                      value={watchedCardId}
                      onValueChange={(v) => setValue("cardId", v, { shouldValidate: true })}
                    >
                      <SelectTrigger id="manual-lead-card" className="mt-1">
                        <SelectValue placeholder="Select a card" />
                      </SelectTrigger>
                      <SelectContent>
                        {cards.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} (/{c.slug})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.cardId && <p className="mt-1 text-xs text-destructive">{errors.cardId.message}</p>}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="manual-lead-name">Lead Name *</Label>
                      <Input id="manual-lead-name" className="mt-1" {...register("name")} placeholder="e.g. Rohan Kapoor" />
                      {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
                    </div>
                    <div>
                      <Label htmlFor="manual-lead-company">Company</Label>
                      <Input id="manual-lead-company" className="mt-1" {...register("company")} placeholder="Company name" />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="manual-lead-email">Email</Label>
                      <Input id="manual-lead-email" type="email" className="mt-1" {...register("email")} placeholder="rohan@company.in" />
                    </div>
                    <div>
                      <Label htmlFor="manual-lead-phone">Phone / WhatsApp</Label>
                      <Input id="manual-lead-phone" className="mt-1" {...register("phone")} placeholder="+91 98765 43210" />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <Label>Source</Label>
                      <Select defaultValue="manual" onValueChange={(v) => setValue("source", v as LeadSource)}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_SOURCES.map((s) => (
                            <SelectItem key={s} value={s} className="capitalize">
                              {s.replace("_", " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Priority</Label>
                      <Select defaultValue="medium" onValueChange={(v) => setValue("priority", v as LeadPriority)}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p} className="capitalize">
                              {p}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="manual-lead-subject">Subject</Label>
                      <Input id="manual-lead-subject" className="mt-1" {...register("subject")} placeholder="Topic" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="manual-lead-msg">Enquiry Notes *</Label>
                    <Textarea id="manual-lead-msg" rows={3} className="mt-1" {...register("message")} placeholder="Context, requirements, next step…" />
                    {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message.message}</p>}
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? "Saving…" : "Save Lead"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Pipeline KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <StatCard label="Total Leads" value={metrics.total} icon={Inbox} index={0} />
        <StatCard label="New" value={metrics.newCount} icon={Inbox} index={1} />
        <StatCard label="Contacted" value={metrics.contactedCount} icon={Phone} index={2} />
        <StatCard label="Qualified / Proposal" value={metrics.qualifiedCount} icon={CalendarClock} index={3} />
        <StatCard label="Converted" value={metrics.convertedCount} icon={CheckCircle2} index={4} />
        <StatCard label="Lost / Follow-ups" value={`${metrics.lostCount} / ${metrics.pendingFollowups}`} icon={XCircle} index={5} />
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search leads by name, company, email, phone or message…"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v as LeadStatus | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-40" aria-label="Filter by status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {LEAD_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={priority}
              onValueChange={(v) => {
                setPriority(v as LeadPriority | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-36" aria-label="Filter by priority">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                {LEAD_PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={source}
              onValueChange={(v) => {
                setSource(v as LeadSource | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-36" aria-label="Filter by source">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                {LEAD_SOURCES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={cardFilter}
              onValueChange={(v) => {
                setCardFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48" aria-label="Filter by card">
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={dateWindow}
              onValueChange={(v) => {
                setDateWindow(v as "all" | "7d" | "30d" | "90d");
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs" aria-label="Filter by date range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as "newest" | "oldest" | "priority" | "next_followup")}
            >
              <SelectTrigger className="h-8 w-44 text-xs" aria-label="Sort leads">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Sort: Newest first</SelectItem>
                <SelectItem value="oldest">Sort: Oldest first</SelectItem>
                <SelectItem value="priority">Sort: Highest priority</SelectItem>
                <SelectItem value="next_followup">Sort: Next follow-up</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              size="xs"
              variant={onlyPendingFollowups ? "default" : "outline"}
              onClick={() => {
                setOnlyPendingFollowups((v) => !v);
                setPage(1);
              }}
            >
              <CalendarClock className="size-3" /> Pending Follow-ups ({metrics.pendingFollowups})
            </Button>
          </div>

          <span className="text-muted-foreground">
            Showing {paginated.length} of {filtered.length} matching lead(s)
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No leads match your filters"
          description="Share your digital business card URL or QR code to capture customer enquiries directly into this CRM."
        />
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Lead</th>
                  <th className="px-4 py-3 font-medium">Card</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Follow-up / Owner</th>
                  <th className="px-4 py-3 font-medium">Received</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {paginated.map((lead) => {
                  const assigneeName =
                    lead.assignedMemberName ??
                    (lead.assignedMemberId
                      ? teamMembers.find((m) => m.id === lead.assignedMemberId)?.name
                      : undefined);
                  return (
                    <tr key={lead.id} className="hover:bg-subtle/60">
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/leads/${lead.id}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {lead.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {[lead.company, lead.email || lead.phone].filter(Boolean).join(" · ")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">{cardName(lead.cardId, lead.cardName)}</td>
                      <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                        {lead.source.replace(/_/g, " ")}
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          value={lead.priority ?? "medium"}
                          onValueChange={(v) => changePriority(lead.id, v as LeadPriority)}
                        >
                          <SelectTrigger className="h-8 w-28 text-xs">
                            <StatusBadge status={lead.priority ?? "medium"} />
                          </SelectTrigger>
                          <SelectContent>
                            {LEAD_PRIORITIES.map((p) => (
                              <SelectItem key={p} value={p} className="capitalize">
                                {p}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          value={lead.status}
                          onValueChange={(v) => handleStatusSelect(lead, v as LeadStatus)}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <StatusBadge status={lead.status} />
                          </SelectTrigger>
                          <SelectContent>
                            {LEAD_STATUSES.map((s) => (
                              <SelectItem key={s} value={s} className="capitalize">
                                {s.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {lead.nextFollowUpAt && (
                          <p className="font-medium text-foreground">{formatDateTime(lead.nextFollowUpAt)}</p>
                        )}
                        <p>{assigneeName ? `Assigned: ${assigneeName}` : "Unassigned"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(lead.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="xs" variant="outline" onClick={() => setSelected(lead)}>
                            Quick View
                          </Button>
                          <Button size="xs" variant="ghost" asChild>
                            <Link href={`/dashboard/leads/${lead.id}`} aria-label={`Open ${lead.name} detail`}>
                              Detail <ArrowUpRight className="size-3" />
                            </Link>
                          </Button>
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            aria-label={`Delete ${lead.name}`}
                            onClick={() => setDeleteTarget(lead)}
                          >
                            <Trash2 className="text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Lead Sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <div className="space-y-5 p-1">
              <SheetHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <SheetTitle>{selected.name}</SheetTitle>
                  <StatusBadge status={selected.status} />
                </div>
                <SheetDescription>
                  {selected.company ? `${selected.company} · ` : ""}
                  {cardName(selected.cardId, selected.cardName)} · {formatDateTime(selected.createdAt)}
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
                      <WhatsAppIcon className="text-emerald-600" /> WhatsApp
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
                <Button size="sm" asChild>
                  <Link href={`/dashboard/leads/${selected.id}`}>Open CRM Detail</Link>
                </Button>
              </div>

              <div className="rounded-xl border bg-subtle p-4 text-sm">
                {selected.subject && <p className="mb-1 text-xs font-semibold">Subject: {selected.subject}</p>}
                <p className="type-overline text-muted-foreground">Enquiry Message</p>
                <p className="mt-1.5 leading-relaxed">{selected.message}</p>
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

      {/* Lost Reason Modal */}
      <Dialog open={!!lostPrompt} onOpenChange={(o) => !o && setLostPrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Lead as Lost</DialogTitle>
            <DialogDescription>
              Optionally record why {lostPrompt?.name ?? "this lead"} did not convert so your team can review pipeline losses.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="lost-reason-input">Lost Reason</Label>
            <Textarea
              id="lost-reason-input"
              rows={3}
              value={lostReasonInput}
              onChange={(e) => setLostReasonInput(e.target.value)}
              placeholder="e.g. Budget constraints, timing mismatch, selected competitor…"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostPrompt(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmLostReason}>
              Mark as Lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Lead Deletion */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete lead "${deleteTarget?.name ?? ""}"?`}
        description="This permanently removes the lead, its notes, follow-ups, and activity timeline. Any previously converted contact remains preserved."
        confirmLabel="Delete Lead"
        destructive
        onConfirm={confirmDeleteLead}
      />
    </div>
  );
}
