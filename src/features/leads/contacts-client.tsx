"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuContact as ContactIcon, LuDownload as Download, LuEye as Eye, LuMail as Mail, LuPencil as Pencil, LuPhone as Phone, LuPlus as Plus, LuTrash2 as Trash2 } from "react-icons/lu";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { TextField } from "@/components/forms/fields";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, PageHeader } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { mailtoHref, telHref } from "@/lib/safe-url";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { createContactSchema } from "@/lib/validations/contact.schema";
import { services } from "@/services";
import type { BusinessCard, OrganizationMembership, SavedContact } from "@/types";

const PAGE_SIZE = 12;

type ContactFormValues = z.input<typeof createContactSchema>;

export function ContactsClient({
  initialContacts,
  cards = [],
  writableOrganizations = [],
}: {
  initialContacts: SavedContact[];
  cards?: BusinessCard[];
  writableOrganizations?: OrganizationMembership[];
}) {
  const isSupabase = isSupabaseProviderEnabled();
  const [contacts, setContacts] = useState<SavedContact[]>(initialContacts);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<SavedContact["source"] | "all">("all");
  const [cardFilter, setCardFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<SavedContact | null>(null);
  const [viewing, setViewing] = useState<SavedContact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedContact | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<SavedContact[]>([]);
  const [pendingValues, setPendingValues] = useState<ContactFormValues | null>(null);
  const [exporting, setExporting] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    register,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      name: "",
      designation: "",
      company: "",
      email: "",
      phone: "",
      city: "",
      notes: "",
      source: "manual",
      tags: ["New"],
    },
  });

  const watchedOrgId = watch("organizationId");
  const watchedCardId = watch("cardId");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts
      .filter((c) => source === "all" || c.source === source)
      .filter((c) => cardFilter === "all" || c.cardId === cardFilter)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.company?.toLowerCase().includes(q) ?? false) ||
          (c.email?.toLowerCase().includes(q) ?? false) ||
          (c.phone?.toLowerCase().includes(q) ?? false) ||
          (c.city?.toLowerCase().includes(q) ?? false),
      );
  }, [contacts, search, source, cardFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );

  function openCreateModal() {
    setEditing(null);
    setDuplicateWarning([]);
    setPendingValues(null);
    reset({
      name: "",
      designation: "",
      company: "",
      email: "",
      phone: "",
      city: "",
      notes: "",
      source: "manual",
      tags: ["New"],
    });
    setAddOpen(true);
  }

  function openEditModal(contact: SavedContact) {
    setEditing(contact);
    setDuplicateWarning([]);
    setPendingValues(null);
    reset({
      name: contact.name,
      designation: contact.designation ?? "",
      company: contact.company ?? "",
      email: contact.email ?? "",
      phone: contact.phone ?? "",
      city: contact.city ?? "",
      notes: contact.notes ?? "",
      source: contact.source,
      tags: contact.tags,
      cardId: contact.cardId,
      organizationId: contact.organizationId,
    });
    setAddOpen(true);
  }

  async function saveContact(values: ContactFormValues, skipDuplicateCheck = false) {
    if (editing) {
      const res = await services.contacts.update(editing.id, values);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to update contact");
        return;
      }
      setContacts((prev) => prev.map((c) => (c.id === editing.id ? res.data! : c)));
      if (viewing?.id === editing.id) setViewing(res.data);
      setAddOpen(false);
      setEditing(null);
      toast.success(isSupabase ? "Contact updated" : "Contact updated (demo)");
      return;
    }

    if (!skipDuplicateCheck && (values.email || values.phone)) {
      const dupes = await services.contacts.findDuplicates({
        email: values.email,
        phone: values.phone,
        organizationId: values.organizationId,
      });
      if (dupes.length > 0) {
        setDuplicateWarning(dupes);
        setPendingValues(values);
        return;
      }
    }

    const res = await services.contacts.create({
      name: values.name,
      designation: values.designation,
      company: values.company,
      email: values.email,
      phone: values.phone,
      city: values.city,
      notes: values.notes,
      cardId: values.cardId,
      organizationId: values.organizationId,
      tags: values.tags ?? ["New"],
      source: values.source ?? "manual",
    });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to save contact");
      return;
    }
    setContacts((prev) => [res.data!, ...prev]);
    setDuplicateWarning([]);
    setPendingValues(null);
    reset();
    setAddOpen(false);
    toast.success(isSupabase ? "Contact saved" : "Contact saved (demo)");
  }

  async function confirmRemoveContact() {
    if (!deleteTarget) return;
    const res = await services.contacts.remove(deleteTarget.id);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to delete contact");
      return;
    }
    setContacts((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    if (viewing?.id === deleteTarget.id) setViewing(null);
    setDeleteTarget(null);
    toast.success(isSupabase ? "Contact deleted" : "Contact deleted (demo)");
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await services.contacts.exportCsv({
        search: search.trim() || undefined,
        source,
        cardId: cardFilter !== "all" ? cardFilter : undefined,
      });
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to export contacts CSV");
        return;
      }
      const blob = new Blob([res.data.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.data.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported ${res.data.count} authorized contact(s)`);
    } finally {
      setExporting(false);
    }
  }

  const cardLabel = (cardId?: string) => cards.find((c) => c.id === cardId)?.name;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Address Book"
        title="Saved Contacts"
        description="Manage saved contacts, business connections, and leads converted into permanent CRM records."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0 || exporting}>
              <Download /> {exporting ? "Exporting…" : "Export CSV"}
            </Button>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreateModal}>
                  <Plus /> Add Contact
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>{editing ? "Edit Contact" : "Add Contact"}</DialogTitle>
                  <DialogDescription>
                    {editing
                      ? "Update details for this saved contact."
                      : "Save a contact manually. Normalized email and phone are checked to avoid accidental duplicates."}
                  </DialogDescription>
                </DialogHeader>
                {duplicateWarning.length > 0 && pendingValues ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                      Matching contact(s) already exist with this email or phone. Review before creating a separate record:
                    </div>
                    <div className="space-y-2">
                      {duplicateWarning.map((d) => (
                        <div key={d.id} className="rounded-lg border p-2.5 text-xs">
                          <p className="font-semibold">{d.name}</p>
                          <p className="text-muted-foreground">{[d.email, d.phone, d.company].filter(Boolean).join(" · ")}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setDuplicateWarning([]);
                          setPendingValues(null);
                        }}
                      >
                        Go Back
                      </Button>
                      <Button type="button" onClick={() => saveContact(pendingValues, true)}>
                        Save Separate Contact
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit((v) => saveContact(v))} className="space-y-3" noValidate>
                    <TextField control={control} name="name" label="Full Name" required />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField control={control} name="designation" label="Designation" />
                      <TextField control={control} name="company" label="Company" />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField control={control} name="email" type="email" label="Email" />
                      <TextField control={control} name="phone" label="Phone" />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField control={control} name="city" label="City" />
                      {cards.length > 0 && (
                        <div>
                          <Label className="text-xs">Associated Card</Label>
                          <Select
                            value={watchedCardId ?? "none"}
                            onValueChange={(v) => setValue("cardId", v === "none" ? undefined : v)}
                          >
                            <SelectTrigger className="mt-1.5">
                              <SelectValue placeholder="Optional card" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              {cards.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                    {!editing && writableOrganizations.length > 0 && (
                      <div>
                        <Label className="text-xs">Workspace Ownership</Label>
                        <Select
                          value={watchedOrgId ?? "personal"}
                          onValueChange={(v) => setValue("organizationId", v === "personal" ? undefined : v)}
                        >
                          <SelectTrigger className="mt-1.5">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="personal">Personal Address Book</SelectItem>
                            {writableOrganizations.map((m) => (
                              <SelectItem key={m.organizationId} value={m.organizationId}>
                                {m.organizationName} ({m.role})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="contact-notes" className="text-xs">
                        Notes
                      </Label>
                      <Textarea
                        id="contact-notes"
                        rows={2}
                        className="mt-1"
                        {...register("notes")}
                        placeholder="Context or follow-up details…"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? "Saving…" : editing ? "Save Changes" : "Save Contact"}
                    </Button>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search contacts by name, company, email, phone or city…"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={source}
            onValueChange={(v) => {
              setSource(v as SavedContact["source"] | "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44" aria-label="Filter by source">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="exchanged">Exchanged</SelectItem>
              <SelectItem value="scanned">Scanned</SelectItem>
              <SelectItem value="lead">Converted Lead</SelectItem>
              <SelectItem value="imported">Imported</SelectItem>
            </SelectContent>
          </Select>

          {cards.length > 0 && (
            <Select
              value={cardFilter}
              onValueChange={(v) => {
                setCardFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48" aria-label="Filter contacts by card">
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
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ContactIcon}
          title="No saved contacts"
          description="Add contacts manually or convert qualified leads into permanent address book contacts."
        />
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Tags</th>
                  <th className="px-4 py-3 font-medium">Source / Card</th>
                  <th className="px-4 py-3 font-medium">Saved</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-subtle/60">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setViewing(c)}
                        className="text-left font-medium hover:text-primary hover:underline"
                      >
                        {c.name}
                      </button>
                      <p className="text-xs text-muted-foreground">
                        {[c.designation, c.company, c.city].filter(Boolean).join(" · ")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.map((t) => (
                          <Badge key={t} variant="secondary" className="text-[11px]">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                      <p>{c.source}</p>
                      {cardLabel(c.cardId) && <p className="text-[11px]">{cardLabel(c.cardId)}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(c.savedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`View ${c.name}`}
                          onClick={() => setViewing(c)}
                        >
                          <Eye />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Edit ${c.name}`}
                          onClick={() => openEditModal(c)}
                        >
                          <Pencil />
                        </Button>
                        {telHref(c.phone) && (
                          <Button size="icon-xs" variant="ghost" asChild aria-label={`Call ${c.name}`}>
                            <a href={telHref(c.phone)!}>
                              <Phone />
                            </a>
                          </Button>
                        )}
                        {mailtoHref(c.email) && (
                          <Button size="icon-xs" variant="ghost" asChild aria-label={`Email ${c.name}`}>
                            <a href={mailtoHref(c.email)!}>
                              <Mail />
                            </a>
                          </Button>
                        )}
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Remove ${c.name}`}
                          onClick={() => setDeleteTarget(c)}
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

      {/* Contact Detail Sheet */}
      <Sheet open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {viewing && (
            <div className="space-y-5 p-1">
              <SheetHeader>
                <SheetTitle>{viewing.name}</SheetTitle>
                <SheetDescription>
                  {[viewing.designation, viewing.company, viewing.city].filter(Boolean).join(" · ")}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap gap-2">
                {telHref(viewing.phone) && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={telHref(viewing.phone)!}>
                      <Phone /> Call
                    </a>
                  </Button>
                )}
                {mailtoHref(viewing.email) && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={mailtoHref(viewing.email)!}>
                      <Mail /> Email
                    </a>
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => {
                    const target = viewing;
                    setViewing(null);
                    openEditModal(target);
                  }}
                >
                  <Pencil /> Edit Contact
                </Button>
              </div>

              <div className="space-y-2 rounded-xl border bg-subtle p-4 text-xs">
                <p>
                  <span className="text-muted-foreground">Email:</span> {viewing.email || "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Phone:</span> {viewing.phone || "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Source:</span> <span className="capitalize">{viewing.source}</span>
                </p>
                {viewing.cardId && cardLabel(viewing.cardId) && (
                  <p>
                    <span className="text-muted-foreground">Linked Card:</span> {cardLabel(viewing.cardId)}
                  </p>
                )}
                {viewing.notes && (
                  <div className="border-t pt-2">
                    <p className="text-muted-foreground">Notes</p>
                    <p className="mt-1 text-foreground">{viewing.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete contact "${deleteTarget?.name ?? ""}"?`}
        description="This permanently removes this contact from your address book."
        confirmLabel="Delete Contact"
        destructive
        onConfirm={confirmRemoveContact}
      />
    </div>
  );
}
