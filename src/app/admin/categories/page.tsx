"use client";

import { LuPlus as Plus } from "react-icons/lu";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/format";
import { services } from "@/services";
import type { TemplateCategoryRecord } from "@/types";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<TemplateCategoryRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TemplateCategoryRecord | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    services.admin.listCategories().then(setCategories);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await services.admin.saveCategory({
      id: editing?.id,
      name,
      slug: editing?.slug ?? slugify(name),
      description,
    });
    if (res.ok && res.data) {
      setCategories((prev) =>
        editing ? prev.map((c) => (c.id === editing.id ? res.data! : c)) : [...prev, res.data!],
      );
      setOpen(false);
      toast.success("Category saved (demo)");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Template Categories"
        description="Manage the 13 profession & aesthetic categories displayed in the marketplace."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setName("");
              setDescription("");
              setOpen(true);
            }}
          >
            <Plus /> Add Category
          </Button>
        }
      />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Templates</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.description}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{cat.slug}</td>
                <td className="px-4 py-3 tabular-nums">{cat.templateCount}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={cat.active ? "active" : "disabled"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setEditing(cat);
                      setName(cat.name);
                      setDescription(cat.description);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "New Category"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">
              Save Category
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
