"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Contact as ContactIcon, Download, Mail, Phone, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { TextField } from "@/components/forms/fields";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, PageHeader } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/format";
import { mailtoHref, telHref } from "@/lib/safe-url";
import { optionalEmailSchema, optionalPhoneSchema } from "@/lib/validation";
import { services } from "@/services";
import type { SavedContact } from "@/types";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  designation: z.string().trim().optional(),
  company: z.string().trim().optional(),
  email: optionalEmailSchema,
  phone: optionalPhoneSchema,
  city: z.string().trim().optional(),
});

export function ContactsClient({ initialContacts }: { initialContacts: SavedContact[] }) {
  const [contacts, setContacts] = useState<SavedContact[]>(initialContacts);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<SavedContact["source"] | "all">("all");
  const [addOpen, setAddOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", designation: "", company: "", email: "", phone: "", city: "" },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts
      .filter((c) => source === "all" || c.source === source)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.company?.toLowerCase().includes(q) ?? false) ||
          (c.email?.toLowerCase().includes(q) ?? false),
      );
  }, [contacts, search, source]);

  async function onAdd(values: z.infer<typeof contactSchema>) {
    const res = await services.contacts.create({
      ...values,
      tags: ["New"],
      source: "imported",
    });
    if (res.ok && res.data) {
      setContacts((prev) => [res.data!, ...prev]);
      reset();
      setAddOpen(false);
      toast.success("Contact saved (demo)");
    }
  }

  async function removeContact(id: string) {
    await services.contacts.remove(id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    toast.success("Contact deleted (demo)");
  }

  function exportCsv() {
    const rows = [
      ["Name", "Designation", "Company", "Email", "Phone", "City", "Source"],
      ...filtered.map((c) => [c.name, c.designation ?? "", c.company ?? "", c.email ?? "", c.phone ?? "", c.city ?? "", c.source]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contacts-demo.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Exported ${filtered.length} contacts`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Address Book"
        title="Saved Contacts"
        description="Contacts exchanged, scanned via QR or converted from enquiries."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download /> Export CSV
            </Button>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus /> Add Contact
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Contact</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onAdd)} className="space-y-3" noValidate>
                  <TextField control={control} name="name" label="Full Name" required />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField control={control} name="designation" label="Designation" />
                    <TextField control={control} name="company" label="Company" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField control={control} name="email" type="email" label="Email" />
                    <TextField control={control} name="phone" label="Phone" />
                  </div>
                  <TextField control={control} name="city" label="City" />
                  <Button type="submit" className="w-full">
                    Save Contact
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search contacts…" />
        <Select value={source} onValueChange={(v) => setSource(v as SavedContact["source"] | "all")}>
          <SelectTrigger className="w-44" aria-label="Filter by source">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            <SelectItem value="exchanged">Exchanged</SelectItem>
            <SelectItem value="scanned">Scanned</SelectItem>
            <SelectItem value="lead">Converted Lead</SelectItem>
            <SelectItem value="imported">Imported</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ContactIcon} title="No saved contacts" description="Add contacts manually or exchange cards via QR." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Tags</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Saved</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-subtle/60">
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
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
                  <td className="px-4 py-3 text-xs capitalize text-muted-foreground">{c.source}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(c.savedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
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
                      <Button size="icon-xs" variant="ghost" aria-label={`Remove ${c.name}`} onClick={() => removeContact(c.id)}>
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
    </div>
  );
}
