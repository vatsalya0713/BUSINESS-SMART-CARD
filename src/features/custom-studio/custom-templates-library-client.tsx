"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  LuArchive as Archive,
  LuBuilding2 as Building2,
  LuCopy as Copy,
  LuEllipsis as MoreHorizontal,
  LuEye as Eye,
  LuPencil as Pencil,
  LuPlus as Plus,
  LuSparkles as Sparkles,
  LuTrash2 as Trash2,
  LuUser as UserIcon,
} from "react-icons/lu";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { designDocumentToThemeOverrides } from "@/lib/custom-studio/defaults";
import { APPROVED_STUDIO_CATEGORIES } from "@/lib/validations/custom-studio.schema";
import { formatRelative } from "@/lib/format";
import { IS_MOCK_DATA, services } from "@/services";
import type {
  BusinessCard,
  CustomCardTemplate,
  CustomTemplateOwnerType,
  OrganizationMembership,
  StudioCategory,
} from "@/types";

import { ApplyTemplateDialog } from "./apply-template-dialog";
import { CustomDesignFaceRenderer } from "./custom-design-face-renderer";

const LazyPhysicalCard3D = dynamic(
  () => import("@/features/card-3d/physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto aspect-[1.75/1] w-full max-w-[440px] animate-pulse rounded-[18px] border bg-muted/60" />
    ),
  },
);

export function CustomTemplatesLibraryClient({
  initialTemplates,
  writableOrganizations,
  onEditTemplate,
  embedded = false,
}: {
  initialTemplates: CustomCardTemplate[];
  writableOrganizations: OrganizationMembership[];
  onEditTemplate?: (tpl: CustomCardTemplate) => void;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState<CustomCardTemplate[]>(initialTemplates);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState<"all" | CustomTemplateOwnerType>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | StudioCategory>("all");

  const [previewTpl, setPreviewTpl] = useState<CustomCardTemplate | null>(null);
  const [applyTpl, setApplyTpl] = useState<CustomCardTemplate | null>(null);
  const [renameTpl, setRenameTpl] = useState<CustomCardTemplate | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CustomCardTemplate | null>(null);

  useEffect(() => {
    if (!IS_MOCK_DATA) return;
    let active = true;
    services.customStudio
      .listMyTemplates({ status: "all" })
      .then((rows) => {
        if (active && rows.length > 0) setTemplates(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const visibleTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates
      .filter((t) => ownerFilter === "all" || t.ownerType === ownerFilter)
      .filter((t) => categoryFilter === "all" || t.category === categoryFilter)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q),
      );
  }, [templates, ownerFilter, categoryFilter, search]);

  async function handleDuplicate(tpl: CustomCardTemplate) {
    const res = await services.customStudio.duplicateCustomTemplate(tpl.id);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to duplicate template.");
      return;
    }
    setTemplates((prev) => [res.data!, ...prev]);
    toast.success(`Duplicated "${tpl.name}".`);
  }

  async function handleArchive(tpl: CustomCardTemplate) {
    const nextStatus = tpl.status === "archived" ? "active" : "archived";
    const res =
      nextStatus === "archived"
        ? await services.customStudio.archiveCustomTemplate(tpl.id)
        : await services.customStudio.updateCustomTemplate(tpl.id, { status: "active" });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update template status.");
      return;
    }
    setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? res.data! : t)));
    toast.success(nextStatus === "archived" ? `Archived "${tpl.name}".` : `Restored "${tpl.name}".`);
  }

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renameTpl || renameValue.trim().length < 2) return;
    const res = await services.customStudio.updateCustomTemplate(renameTpl.id, {
      name: renameValue.trim(),
    });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to rename template.");
      return;
    }
    setTemplates((prev) => prev.map((t) => (t.id === renameTpl.id ? res.data! : t)));
    toast.success(`Renamed to "${res.data.name}".`);
    setRenameTpl(null);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    const res = await services.customStudio.deleteCustomTemplate(deleteTarget.id);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to delete template.");
      return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    toast.success(`Deleted "${deleteTarget.name}".`);
    setDeleteTarget(null);
  }

  function toPreviewCard(tpl: CustomCardTemplate): BusinessCard {
    return {
      id: `preview-${tpl.id}`,
      slug: "preview-card",
      ownerId: tpl.ownerUserId ?? "org-preview",
      name: tpl.name,
      templateId: tpl.baseRendererKey || tpl.designConfig.baseTemplateId,
      templateVersion: "1.0.0",
      status: "draft",
      visibility: "private",
      accountType: tpl.ownerType,
      profile: {
        fullName: "Aarav Mehta",
        designation: "Creative Director",
        bio: tpl.description,
      },
      business: {
        companyName: tpl.name,
        category: "agency",
        tagline: tpl.description,
      },
      contact: {
        phone: "+91 98200 11223",
        whatsapp: "+91 98200 11223",
        email: "studio@businesssmartcard.in",
        website: "https://businesssmartcard.in",
        address: "Mumbai, India",
      },
      socials: [{ platform: "linkedin", url: "https://linkedin.com" }],
      sections: [{ id: "s1", type: "about", visible: true }],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: designDocumentToThemeOverrides(tpl.designConfig, tpl.id),
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: tpl.createdAt,
      updatedAt: tpl.updatedAt,
    };
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E2D6C3] bg-[#FAF7F0] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B18A4A]">
              AI Custom Card Studio
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#101F3C] sm:text-3xl">
              My Custom Templates
            </h1>
            <p className="mt-0.5 text-xs text-[#827464]">
              Reusable personal and organization visiting card blueprints ready to apply onto new cards.
            </p>
          </div>
          <Button asChild className="bg-[#101F3C] text-white hover:bg-[#192F59]">
            <Link href="/dashboard/custom-studio">
              <Plus className="size-4 text-[#E5CB91]" /> New Studio Design
            </Link>
          </Button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search saved templates by name, description, or category..."
          className="lg:w-96"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2D6C3] bg-white p-0.5">
            {(
              [
                { id: "all", label: "All Scopes" },
                { id: "individual", label: "Personal" },
                { id: "organization", label: "Organization" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOwnerFilter(opt.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  ownerFilter === opt.id ? "bg-[#101F3C] text-white" : "text-muted-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | StudioCategory)}
            className="h-9 rounded-lg border border-[#E2D6C3] bg-white px-2.5 text-xs text-[#101F3C]"
          >
            <option value="all">All Categories</option>
            {APPROVED_STUDIO_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace("-", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Templates Grid */}
      {visibleTemplates.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No saved custom templates yet"
          description="Generate a custom business card with AI or design from blank, then click Save as My Template."
          action={
            <Button asChild className="bg-[#101F3C] text-white hover:bg-[#192F59]">
              <Link href="/dashboard/custom-studio">Open AI Custom Studio</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleTemplates.map((tpl) => (
            <article
              key={tpl.id}
              data-testid={`custom-template-card-${tpl.id}`}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E2D6C3] bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              {/* Dual Front & Back visual preview strip */}
              <div className="grid grid-cols-2 gap-2.5 border-b border-[#EAE2D5] bg-[#FAF7F0] p-3">
                <div className="space-y-1">
                  <span className="text-[9px] font-semibold uppercase tracking-widest text-[#827464]">
                    Front
                  </span>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-lg border border-[#C6A46A]/50 shadow-xs">
                    <CustomDesignFaceRenderer design={tpl.designConfig} side="front" compactPreview />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-semibold uppercase tracking-widest text-[#827464]">
                    Reverse
                  </span>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-lg border border-[#C6A46A]/50 shadow-xs">
                    <CustomDesignFaceRenderer design={tpl.designConfig} side="back" compactPreview />
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-serif text-lg font-semibold text-[#101F3C]">
                      {tpl.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {tpl.category.replace("-", " ")}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="inline-flex items-center gap-1 text-[10px]"
                      >
                        {tpl.ownerType === "organization" ? (
                          <Building2 className="size-2.5" />
                        ) : (
                          <UserIcon className="size-2.5" />
                        )}
                        {tpl.ownerType === "organization" ? "Organization" : "Personal"}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        v{tpl.version}
                      </Badge>
                      {tpl.status === "archived" && (
                        <Badge variant="destructive" className="text-[10px]">
                          Archived
                        </Badge>
                      )}
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" size="icon-xs" variant="ghost" aria-label={`Actions for ${tpl.name}`}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPreviewTpl(tpl)}>
                        <Eye className="size-3.5" /> Preview 3D
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (onEditTemplate) {
                            onEditTemplate(tpl);
                          } else {
                            router.push(`/dashboard/custom-studio?templateId=${encodeURIComponent(tpl.id)}`);
                          }
                        }}
                      >
                        <Pencil className="size-3.5" /> Edit Design
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDuplicate(tpl)}>
                        <Copy className="size-3.5" /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setRenameTpl(tpl);
                          setRenameValue(tpl.name);
                        }}
                      >
                        <Pencil className="size-3.5" /> Rename
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleArchive(tpl)}>
                        <Archive className="size-3.5" />
                        {tpl.status === "archived" ? "Restore Template" : "Archive"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setDeleteTarget(tpl)}
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {tpl.description && (
                  <p className="mt-2 line-clamp-2 flex-1 text-xs text-muted-foreground">
                    {tpl.description}
                  </p>
                )}

                <p className="mt-3 text-[11px] text-muted-foreground">
                  Updated {formatRelative(tpl.updatedAt)} · {tpl.designConfig.material.surface} ·{" "}
                  {tpl.designConfig.material.finish}
                </p>

                <div className="mt-3 flex items-center gap-2 border-t pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewTpl(tpl)}
                  >
                    <Eye className="size-3.5" /> Preview
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 bg-[#101F3C] text-white hover:bg-[#192F59]"
                    onClick={() => setApplyTpl(tpl)}
                  >
                    <Sparkles className="size-3.5 text-[#E5CB91]" /> Apply to New Card
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full 3D Preview Dialog */}
      <Dialog open={Boolean(previewTpl)} onOpenChange={(o) => !o && setPreviewTpl(null)}>
        <DialogContent className="sm:max-w-2xl">
          {previewTpl && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-xl text-[#101F3C]">
                  {previewTpl.name}
                </DialogTitle>
                <DialogDescription>{previewTpl.description}</DialogDescription>
              </DialogHeader>
              <div className="rounded-xl border border-[#E2D6C3] bg-[#FAF7F0] p-4">
                <LazyPhysicalCard3D
                  card={toPreviewCard(previewTpl)}
                  variant="luxury"
                  interactive
                  showControls
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewTpl(null)}>
                  Close
                </Button>
                <Button
                  className="bg-[#101F3C] text-white"
                  onClick={() => {
                    const target = previewTpl;
                    setPreviewTpl(null);
                    setApplyTpl(target);
                  }}
                >
                  Apply to New Card
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={Boolean(renameTpl)} onOpenChange={(o) => !o && setRenameTpl(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Custom Template</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rename-ctpl-input">New Template Name</Label>
              <Input
                id="rename-ctpl-input"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenameTpl(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Apply to New Card Dialog */}
      <ApplyTemplateDialog
        open={Boolean(applyTpl)}
        onOpenChange={(o) => !o && setApplyTpl(null)}
        template={applyTpl}
        writableOrganizations={writableOrganizations}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name ?? ""}"?`}
        description="Existing cards created earlier from this template keep their own copied design snapshot, while this saved template will be permanently removed."
        confirmLabel="Delete Template"
        destructive
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
