"use client";

import { useState } from "react";
import { LuBookmarkPlus as BookmarkPlus, LuBuilding2 as Building2, LuLoaderCircle as Loader2, LuUser as UserIcon } from "react-icons/lu";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { APPROVED_STUDIO_CATEGORIES } from "@/lib/validations/custom-studio.schema";
import { services } from "@/services";
import type {
  CardDesignDocument,
  CustomCardTemplate,
  CustomTemplateOwnerType,
  OrganizationMembership,
  StudioCategory,
} from "@/types";

export function SaveCustomTemplateDialog({
  open,
  onOpenChange,
  design,
  sourcePrompt,
  writableOrganizations,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  design: CardDesignDocument;
  sourcePrompt?: string;
  writableOrganizations: OrganizationMembership[];
  onSaved?: (template: CustomCardTemplate) => void;
}) {
  const [name, setName] = useState(design.designName || "My Custom Template");
  const [description, setDescription] = useState(design.description || "");
  const [category, setCategory] = useState<StudioCategory>(design.category);
  const [ownerType, setOwnerType] = useState<CustomTemplateOwnerType>("individual");
  const [organizationId, setOrganizationId] = useState(writableOrganizations[0]?.organizationId ?? "");
  const [includeSampleContent, setIncludeSampleContent] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Template name is required.");
      return;
    }
    if (ownerType === "organization" && !organizationId) {
      toast.error("Select an organization with template permissions.");
      return;
    }

    setSaving(true);
    try {
      const res = await services.customStudio.saveCustomTemplate({
        name: name.trim(),
        description: description.trim(),
        category,
        ownerType,
        organizationId: ownerType === "organization" ? organizationId : undefined,
        visibility: ownerType === "organization" ? "organization" : "private",
        includeSampleContent,
        sourcePrompt,
        designConfig: {
          ...design,
          designName: name.trim(),
          category,
          description: description.trim() || design.description,
        },
      });

      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Could not save custom template.");
        return;
      }

      toast.success(`Saved "${res.data.name}" to My Custom Templates.`);
      onSaved?.(res.data);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#101F3C]">
            <BookmarkPlus className="size-4 text-[#C69A43]" />
            Save as My Template
          </DialogTitle>
          <DialogDescription>
            Store this front, reverse, typography, and 3D material blueprint in your reusable library.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ctpl-save-name">Template Name</Label>
            <Input
              id="ctpl-save-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Executive Black Gold Agency"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ctpl-save-category">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as StudioCategory)}>
                <SelectTrigger id="ctpl-save-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPROVED_STUDIO_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat.replace("-", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Ownership Scope</Label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOwnerType("individual")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                    ownerType === "individual"
                      ? "border-[#101F3C] bg-[#101F3C] text-white"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <UserIcon className="size-3.5" /> Personal
                </button>
                <button
                  type="button"
                  disabled={writableOrganizations.length === 0}
                  onClick={() => setOwnerType("organization")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium disabled:opacity-45 ${
                    ownerType === "organization"
                      ? "border-[#101F3C] bg-[#101F3C] text-white"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <Building2 className="size-3.5" /> Organization
                </button>
              </div>
            </div>
          </div>

          {ownerType === "organization" && writableOrganizations.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="ctpl-save-org">Target Organization</Label>
              <Select value={organizationId} onValueChange={setOrganizationId}>
                <SelectTrigger id="ctpl-save-org">
                  <SelectValue placeholder="Choose organization" />
                </SelectTrigger>
                <SelectContent>
                  {writableOrganizations.map((m) => (
                    <SelectItem key={m.organizationId} value={m.organizationId}>
                      {m.organizationName} ({m.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ctpl-save-desc">Description</Label>
            <Textarea
              id="ctpl-save-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize typography, material, and ideal profession..."
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border bg-[#FAF7F0] p-3">
            <Checkbox
              id="ctpl-include-sample"
              checked={includeSampleContent}
              onCheckedChange={(v) => setIncludeSampleContent(Boolean(v))}
            />
            <div className="space-y-0.5 text-xs">
              <Label htmlFor="ctpl-include-sample" className="font-medium">
                Keep sample placeholder text labels
              </Label>
              <p className="text-muted-foreground">
                Off by default so reusable templates store clean layout & style without baking personal contact numbers.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#101F3C] text-white hover:bg-[#192F59]"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Save Template
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
