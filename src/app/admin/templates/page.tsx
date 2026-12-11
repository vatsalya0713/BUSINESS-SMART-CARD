"use client";

import { LuPencil as Edit3, LuPlus as Plus } from "react-icons/lu";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_SECTION_TYPES } from "@/config/card-defaults";
import { TEMPLATE_CATEGORIES, categoryLabel } from "@/config/template-categories";
import { DEFAULT_TEMPLATE_TOKENS } from "@/features/templates/tokens";
import { slugify } from "@/lib/format";
import { services } from "@/services";
import type { TemplateCategory, TemplateDefinition, TemplateTier } from "@/types";

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TemplateDefinition | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<TemplateCategory>("minimal");
  const [tier, setTier] = useState<TemplateTier>("free");
  const [version, setVersion] = useState("1.0.0");
  const [description, setDescription] = useState("");

  useEffect(() => {
    services.admin.listTemplates().then(setTemplates);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => !q || t.name.toLowerCase().includes(q) || t.category.includes(q));
  }, [templates, search]);

  function openCreate() {
    setEditing(null);
    setName("");
    setCategory("minimal");
    setTier("free");
    setVersion("1.0.0");
    setDescription("");
    setDialogOpen(true);
  }

  function openEdit(tpl: TemplateDefinition) {
    setEditing(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setTier(tpl.tier);
    setVersion(tpl.version);
    setDescription(tpl.preview.description);
    setDialogOpen(true);
  }

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      const res = await services.admin.updateTemplate(editing.id, {
        name,
        category,
        tier,
        version,
        preview: { ...editing.preview, description: description || editing.preview.description },
      });
      if (res.ok && res.data) {
        setTemplates((prev) => prev.map((t) => (t.id === editing.id ? res.data! : t)));
        toast.success(`Updated "${name}" (demo)`);
      }
    } else {
      const slug = slugify(name) || `tpl-${Date.now()}`;
      const base = templates[0];
      const res = await services.admin.createTemplate({
        id: slug,
        slug,
        name,
        category,
        tier,
        version,
        baseRendererKey: base?.baseRendererKey ?? "aurora",
        layout: base?.layout ?? "cover-centered",
        recommendedFor: base?.recommendedFor ?? ["consultant"],
        supportedSections: base?.supportedSections ?? ALL_SECTION_TYPES,
        tokens: base?.tokens ?? DEFAULT_TEMPLATE_TOKENS,
        status: "draft",
        preview: {
          sampleCardId: base?.preview.sampleCardId ?? "card_demo_1",
          thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
          tags: [categoryLabel(category)],
          description: description || "Custom admin template definition.",
        },
      });
      if (res.ok && res.data) {
        setTemplates((prev) => [res.data!, ...prev]);
        toast.success(`Created "${name}" as draft (demo)`);
      }
    }
    setDialogOpen(false);
  }

  async function togglePublish(tpl: TemplateDefinition) {
    const next = tpl.status === "published" ? "draft" : "published";
    const res = await services.admin.updateTemplate(tpl.id, { status: next });
    if (res.ok && res.data) {
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? res.data! : t)));
      toast.success(`Template "${tpl.name}" is now ${next}`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Template Management"
        description="Create, edit and publish business card templates in the marketplace registry."
        actions={
          <Button onClick={openCreate}>
            <Plus /> Create Template
          </Button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search templates…" />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Template</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Tier</th>
              <th className="px-4 py-3 font-medium">Version</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((tpl) => (
              <tr key={tpl.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{tpl.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{tpl.id}</p>
                </td>
                <td className="px-4 py-3 text-xs">{categoryLabel(tpl.category)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={tpl.tier} dot={false} />
                </td>
                <td className="px-4 py-3 font-mono text-xs">v{tpl.version}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={tpl.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <Button size="xs" variant="outline" onClick={() => openEdit(tpl)}>
                      <Edit3 /> Edit
                    </Button>
                    <Button size="xs" variant="outline" onClick={() => togglePublish(tpl)}>
                      {tpl.status === "published" ? "Unpublish" : "Publish"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Create Template"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveTemplate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Template Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Executive Gold" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as TemplateCategory)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tier</Label>
                <Select value={tier} onValueChange={(v) => setTier(v as TemplateTier)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Version</Label>
              <Input value={version} onChange={(e) => setVersion(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">
              {editing ? "Save Template" : "Create Template"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
