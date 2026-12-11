"use client";

import { LuArrowLeft as ArrowLeft, LuCalendarClock as CalendarClock, LuCheck as Check, LuCircleCheck as CheckCircle2, LuClock as Clock, LuHistory as History, LuInfo as Info, LuMail as Mail, LuPhone as Phone, LuPlus as Plus, LuUserCheck as UserCheck, LuCircleX as XCircle } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { WhatsAppIcon } from "@/components/shared/social-icon";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import { mailtoHref, telHref, whatsappHref } from "@/lib/safe-url";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { services } from "@/services";
import type {
  BusinessCard,
  Lead,
  LeadFollowupStatus,
  LeadPriority,
  LeadStatus,
  SavedContact,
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

export function LeadDetailClient({
  initialLead,
  card,
  orgMembers,
  canAssign,
}: {
  initialLead: Lead;
  card: BusinessCard | null;
  orgMembers: TeamMember[];
  canAssign: boolean;
}) {
  const isSupabase = isSupabaseProviderEnabled();
  const [lead, setLead] = useState<Lead>(initialLead);
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [followupAt, setFollowupAt] = useState("");
  const [followupNotes, setFollowupNotes] = useState("");
  const [savingFollowup, setSavingFollowup] = useState(false);

  const [lostDialogOpen, setLostDialogOpen] = useState(false);
  const [lostReason, setLostReason] = useState(initialLead.lostReason ?? "");

  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [duplicateMatches, setDuplicateMatches] = useState<SavedContact[]>([]);
  const [checkingDupes, setCheckingDupes] = useState(false);
  const [converting, setConverting] = useState(false);

  const tel = telHref(lead.phone);
  const wa = whatsappHref(
    lead.phone,
    `Hi ${lead.name}, following up on your Business Smart Card enquiry.`,
  );
  const mail = mailtoHref(lead.email, lead.subject ? `Re: ${lead.subject}` : undefined);

  async function updateStatus(nextStatus: LeadStatus, reason?: string) {
    const res = await services.leads.updateStatus(
      lead.id,
      nextStatus,
      reason ? { lostReason: reason } : undefined,
    );
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update lead status");
      return;
    }
    setLead(res.data);
    toast.success(`Lead moved to ${nextStatus.replace("_", " ")}`);
  }

  async function handleStatusSelect(nextStatus: LeadStatus) {
    if (nextStatus === "lost") {
      setLostReason(lead.lostReason ?? "");
      setLostDialogOpen(true);
      return;
    }
    await updateStatus(nextStatus);
  }

  async function updatePriority(nextPriority: LeadPriority) {
    const res = await services.leads.updatePriority(lead.id, nextPriority);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update priority");
      return;
    }
    setLead(res.data);
    toast.success(`Priority updated to ${nextPriority}`);
  }

  async function handleAssign(memberId: string) {
    const targetId = memberId === "unassigned" ? null : memberId;
    const res = await services.leads.assign(lead.id, targetId);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to assign lead");
      return;
    }
    setLead(res.data);
    toast.success(targetId ? "Lead assigned and member notified" : "Lead unassigned");
  }

  async function handleAddNote() {
    if (!noteInput.trim()) return;
    setSavingNote(true);
    try {
      const res = await services.leads.addNote(lead.id, { body: noteInput });
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to add note");
        return;
      }
      setLead(res.data);
      setNoteInput("");
      toast.success(isSupabase ? "Note saved" : "Note added (demo)");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleScheduleFollowup() {
    if (!followupAt) {
      toast.error("Select a follow-up date and time");
      return;
    }
    setSavingFollowup(true);
    try {
      const res = await services.leads.scheduleFollowup(lead.id, {
        scheduledAt: new Date(followupAt).toISOString(),
        notes: followupNotes.trim() || undefined,
      });
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to schedule follow-up");
        return;
      }
      setLead(res.data);
      setFollowupAt("");
      setFollowupNotes("");
      toast.success("Follow-up scheduled");
    } finally {
      setSavingFollowup(false);
    }
  }

  async function handleFollowupStatus(followupId: string, nextStatus: LeadFollowupStatus) {
    const res = await services.leads.updateFollowupStatus(lead.id, followupId, nextStatus);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update follow-up");
      return;
    }
    setLead(res.data);
    toast.success(`Follow-up marked ${nextStatus}`);
  }

  async function openConvertDialog() {
    setConvertDialogOpen(true);
    setCheckingDupes(true);
    try {
      const matches = await services.contacts.findDuplicates({
        email: lead.email,
        phone: lead.phone,
        organizationId: lead.organizationId,
      });
      setDuplicateMatches(matches);
    } finally {
      setCheckingDupes(false);
    }
  }

  async function executeConversion(opts?: { existingContactId?: string; forceCreateNew?: boolean }) {
    setConverting(true);
    try {
      const res = await services.leads.convertToContact(lead.id, opts);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to convert lead to contact");
        return;
      }
      setLead(res.data.lead);
      setConvertDialogOpen(false);
      toast.success(
        opts?.existingContactId
          ? `Linked lead to existing contact (${res.data.contact.name})`
          : `Converted lead to new contact (${res.data.contact.name})`,
      );
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Button size="xs" variant="ghost" asChild>
          <Link href="/dashboard/leads">
            <ArrowLeft className="size-3.5" /> Back to Leads
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`Source: ${lead.source.replace(/_/g, " ")}`}
        title={lead.name}
        description={[lead.company, card?.name ?? lead.cardName, `Received ${formatDateTime(lead.createdAt)}`]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {tel && (
              <Button size="sm" variant="outline" asChild>
                <a href={tel}>
                  <Phone /> Call
                </a>
              </Button>
            )}
            {wa && (
              <Button size="sm" variant="outline" asChild>
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon className="text-emerald-600" /> WhatsApp
                </a>
              </Button>
            )}
            {mail && (
              <Button size="sm" variant="outline" asChild>
                <a href={mail}>
                  <Mail /> Email
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant={lead.contactId ? "outline" : "default"}
              onClick={openConvertDialog}
              disabled={Boolean(lead.contactId)}
            >
              <UserCheck />
              {lead.contactId ? "Converted to Contact" : "Convert to Contact"}
            </Button>
            {lead.status !== "lost" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setLostReason(lead.lostReason ?? "");
                  setLostDialogOpen(true);
                }}
              >
                <XCircle className="text-destructive" /> Mark Lost
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Left Main Column */}
        <div className="space-y-6">
          <SectionCard title="Enquiry & Contact Details" description="Captured lead information and customer message">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1 text-sm">
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium">{lead.email || "Not provided"}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-xs text-muted-foreground">Phone / WhatsApp</p>
                <p className="font-medium">{lead.phone || "Not provided"}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-xs text-muted-foreground">Preferred Contact Method</p>
                <p className="font-medium capitalize">{lead.preferredContactMethod || "Any"}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-xs text-muted-foreground">Source Business Card</p>
                <p className="font-medium">
                  {card ? (
                    <Link href={`/dashboard/cards/${card.id}/edit`} className="text-primary hover:underline">
                      {card.name} (/{card.slug})
                    </Link>
                  ) : (
                    lead.cardName || "Business Card"
                  )}
                </p>
              </div>
            </div>

            {lead.subject && (
              <div className="mt-4 border-t pt-3 text-sm">
                <p className="text-xs text-muted-foreground">Subject</p>
                <p className="font-medium">{lead.subject}</p>
              </div>
            )}

            <div className="mt-4 rounded-xl border bg-subtle p-4 text-sm">
              <p className="type-overline text-muted-foreground">Enquiry Message</p>
              <p className="mt-1.5 leading-relaxed">{lead.message}</p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">
                {lead.consentGiven === false ? "Consent unrecorded" : "Enquiry consent recorded"}
              </Badge>
              {lead.convertedAt && (
                <Badge variant="secondary">Converted {formatDateTime(lead.convertedAt)}</Badge>
              )}
              {lead.lostReason && (
                <Badge variant="destructive">Lost reason: {lead.lostReason}</Badge>
              )}
            </div>
          </SectionCard>

          <SectionCard title={`Internal Notes (${lead.notes.length})`} description="Team-only notes authored by authenticated workspace members">
            <div className="flex gap-2">
              <Input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Write a call summary or next step…"
                onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
              />
              <Button type="button" onClick={handleAddNote} disabled={savingNote || !noteInput.trim()}>
                <Plus /> {savingNote ? "Saving…" : "Add Note"}
              </Button>
            </div>
            <div className="mt-4 space-y-2.5">
              {lead.notes.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">No internal notes recorded yet.</p>
              ) : (
                lead.notes.map((n) => (
                  <div key={n.id} className="rounded-lg border bg-subtle p-3 text-sm">
                    <p>{n.body}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {n.author} · {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </SectionCard>

          <SectionCard title="Activity Timeline" description="Audit trail of pipeline transitions, assignments, notes, and follow-ups">
            {(lead.activities ?? []).length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No recorded activity events yet.</p>
            ) : (
              <ol className="space-y-3">
                {(lead.activities ?? []).map((act) => (
                  <li key={act.id} className="flex items-start gap-3 text-xs">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <History className="size-3" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{act.description}</p>
                      <p className="text-muted-foreground">
                        {act.performedByName ? `${act.performedByName} · ` : ""}
                        {formatDateTime(act.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>

        {/* Right CRM Controls Column */}
        <div className="space-y-6">
          <SectionCard title="Pipeline Stage & Ownership">
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Current Status</Label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Select value={lead.status} onValueChange={(v) => handleStatusSelect(v as LeadStatus)}>
                    <SelectTrigger className="w-full" aria-label="Lead pipeline status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s.replace("_", " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <StatusBadge status={lead.status} />
                </div>
              </div>

              <div>
                <Label className="text-xs">Priority</Label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Select
                    value={lead.priority ?? "medium"}
                    onValueChange={(v) => updatePriority(v as LeadPriority)}
                  >
                    <SelectTrigger className="w-full" aria-label="Lead priority">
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
                  <StatusBadge status={lead.priority ?? "medium"} />
                </div>
              </div>

              {lead.ownershipType === "organization" && (
                <div>
                  <Label className="text-xs">Assigned Member</Label>
                  <Select
                    value={lead.assignedMemberId ?? "unassigned"}
                    onValueChange={handleAssign}
                    disabled={!canAssign}
                  >
                    <SelectTrigger className="mt-1.5 w-full" aria-label="Assigned member">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {orgMembers.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name} ({m.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!canAssign && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Only organization owners, admins, or managers can reassign leads.
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-lg border bg-subtle p-3 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <Info className="size-3.5 text-primary" /> In-App Notifications Active
                </p>
                <p className="mt-1">
                  New leads, assignments, and follow-ups notify workspace members inside the dashboard bell.
                  External Email/WhatsApp alert delivery is currently <span className="font-mono">NOT_IMPLEMENTED</span>.
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Follow-ups Schedule" description="Persist upcoming calls, meetings, or tasks">
            <div className="space-y-3">
              <div>
                <Label htmlFor="followup-dt" className="text-xs">
                  Follow-up Date & Time
                </Label>
                <Input
                  id="followup-dt"
                  type="datetime-local"
                  value={followupAt}
                  onChange={(e) => setFollowupAt(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="followup-notes" className="text-xs">
                  Notes
                </Label>
                <Input
                  id="followup-notes"
                  value={followupNotes}
                  onChange={(e) => setFollowupNotes(e.target.value)}
                  placeholder="Agenda or preparation…"
                  className="mt-1"
                />
              </div>
              <Button
                type="button"
                className="w-full"
                size="sm"
                onClick={handleScheduleFollowup}
                disabled={savingFollowup || !followupAt}
              >
                <CalendarClock /> {savingFollowup ? "Scheduling…" : "Schedule Follow-up"}
              </Button>
            </div>

            <div className="mt-4 space-y-2 border-t pt-3">
              {(lead.followups ?? []).length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">No follow-ups scheduled.</p>
              ) : (
                (lead.followups ?? []).map((fu) => (
                  <div key={fu.id} className="rounded-lg border bg-subtle p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock className="size-3" /> {formatDateTime(fu.scheduledAt)}
                      </span>
                      <StatusBadge status={fu.status} />
                    </div>
                    {fu.notes && <p className="mt-1 text-muted-foreground">{fu.notes}</p>}
                    {fu.status === "pending" && (
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => handleFollowupStatus(fu.id, "completed")}
                        >
                          <Check className="size-3" /> Complete
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => handleFollowupStatus(fu.id, "cancelled")}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Lost Reason Dialog */}
      <Dialog open={lostDialogOpen} onOpenChange={setLostDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Lead as Lost</DialogTitle>
            <DialogDescription>Record why this enquiry was closed as lost.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="detail-lost-reason">Lost Reason</Label>
            <Textarea
              id="detail-lost-reason"
              rows={3}
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="Budget mismatch, no response, competitor chosen…"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await updateStatus("lost", lostReason.trim() || undefined);
                setLostDialogOpen(false);
              }}
            >
              Confirm Lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Safe Convert-to-Contact Modal (Zero Silent Merges) */}
      <Dialog open={convertDialogOpen} onOpenChange={setConvertDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert Lead to Saved Contact</DialogTitle>
            <DialogDescription>
              Duplicate contacts are checked strictly by normalized email or phone before creating a new address book record.
            </DialogDescription>
          </DialogHeader>
          {checkingDupes ? (
            <p className="py-4 text-sm text-muted-foreground">Checking for matching contacts…</p>
          ) : duplicateMatches.length > 0 ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                Found {duplicateMatches.length} existing contact(s) with matching email or phone. Link an existing record or explicitly create a separate contact.
              </div>
              <div className="space-y-2">
                {duplicateMatches.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-muted-foreground">{[c.email, c.phone, c.company].filter(Boolean).join(" · ")}</p>
                    </div>
                    <Button
                      size="xs"
                      disabled={converting}
                      onClick={() => executeConversion({ existingContactId: c.id })}
                    >
                      Link Contact
                    </Button>
                  </div>
                ))}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConvertDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="secondary"
                  disabled={converting}
                  onClick={() => executeConversion({ forceCreateNew: true })}
                >
                  Create Separate Contact Anyway
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border bg-subtle p-3 text-xs">
                <p className="font-semibold">{lead.name}</p>
                <p className="text-muted-foreground">{[lead.company, lead.email, lead.phone].filter(Boolean).join(" · ")}</p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConvertDialogOpen(false)}>
                  Cancel
                </Button>
                <Button disabled={converting} onClick={() => executeConversion()}>
                  <CheckCircle2 /> {converting ? "Converting…" : "Create Contact & Convert"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
