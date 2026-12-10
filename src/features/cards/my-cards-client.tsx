"use client";

import {
  Archive,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  IdCard,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  QrCode,
  Share2,
  Sliders,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { CardShareDialog } from "@/features/templates/components/card-share-dialog";
import { TemplateThumbnail } from "@/features/templates/components/template-thumbnail";
import { formatRelative } from "@/lib/format";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { services } from "@/services";
import type { BusinessCard, CardStatus, TemplateDefinition } from "@/types";

const PAGE_SIZE = 12;

const STATUS_FILTERS: { value: CardStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "unpublished", label: "Unpublished" },
  { value: "archived", label: "Archived" },
];

export function MyCardsClient({
  initialCards,
  templates = [],
}: {
  initialCards: BusinessCard[];
  templates?: TemplateDefinition[];
}) {
  const isSupabaseMode = isSupabaseProviderEnabled();
  const resolveTpl = (templateId: string) =>
    templates.find((t) => t.id === templateId) ?? templates[0];
  const [cards, setCards] = useState<BusinessCard[]>(initialCards);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CardStatus | "all">("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [shareCard, setShareCard] = useState<BusinessCard | null>(null);
  const [previewCard, setPreviewCard] = useState<BusinessCard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessCard | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards
      .filter((c) => status === "all" || c.status === status)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.profile.fullName.toLowerCase().includes(q) ||
          c.business.companyName.toLowerCase().includes(q),
      );
  }, [cards, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );

  async function handleDuplicate(card: BusinessCard) {
    const res = await services.cards.duplicate(card.id);
    if (res.ok && res.data) {
      setCards((prev) => [res.data!, ...prev]);
      toast.success(`Duplicated "${card.name}"`);
    } else {
      toast.error(res.error ?? "Unable to duplicate card.");
    }
  }

  async function handleStatus(card: BusinessCard, nextStatus: CardStatus) {
    const res = await services.cards.setStatus(card.id, nextStatus);
    if (res.ok && res.data) {
      setCards((prev) => prev.map((c) => (c.id === card.id ? res.data! : c)));
      toast.success(`Card marked as ${nextStatus}`);
    } else {
      toast.error(res.error ?? `Unable to mark card as ${nextStatus}.`);
    }
  }

  async function handleDelete(card: BusinessCard) {
    const res = await services.cards.remove(card.id);
    if (res.ok) {
      setCards((prev) => prev.filter((c) => c.id !== card.id));
      setDeleteTarget(null);
      toast.success(isSupabaseMode ? `Deleted "${card.name}"` : `Deleted "${card.name}" (demo)`);
    } else {
      toast.error(res.error ?? "Unable to delete card.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cards Workspace"
        title="My Business Cards"
        description="Manage your digital business cards, switch between Simple and Advanced editors, and publish updates."
        actions={
          <Button asChild>
            <Link href="/dashboard/cards/create">
              <Plus /> Create New Card
            </Link>
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search cards by name, slug or company…"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  status === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Layout view">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className={`rounded-md p-1.5 ${view === "grid" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="List view"
              className={`rounded-md p-1.5 ${view === "list" ? "bg-muted text-foreground" : "text-muted-foreground"}`}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Cards view */}
      {paginated.length === 0 ? (
        <EmptyState
          icon={IdCard}
          title="No cards found"
          description="Try clearing your search/status filters or create a brand-new digital business card."
          action={
            <Button asChild>
              <Link href="/dashboard/cards/create">
                <Plus /> Create New Card
              </Link>
            </Button>
          }
        />
      ) : view === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((card) => {
            const tpl = resolveTpl(card.templateId);
            const isPublicLive = card.status === "published" && card.visibility !== "private";
            return (
              <article key={card.id} className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
                <div className="relative">
                  {tpl && <TemplateThumbnail template={tpl} />}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <StatusBadge status={card.status} />
                    <Badge variant="outline" className="bg-background/90 capitalize text-[10px]">
                      {card.visibility}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="type-h4 truncate">{card.name}</h2>
                      <p className="type-caption truncate text-muted-foreground">
                        /{card.slug} · {tpl?.name ?? card.templateId}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${card.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/cards/${card.id}/edit`}>
                            <Edit3 /> Simple Editor
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>
                            <Sliders /> Advanced Editor
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPreviewCard(card)}>
                          <Eye /> Preview Draft
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDuplicate(card)}>
                          <Copy /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/qr?card=${card.id}`}>
                            <QrCode /> Manage QR
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {card.status !== "published" ? (
                          <DropdownMenuItem onClick={() => handleStatus(card, "published")}>Publish Card</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => handleStatus(card, "unpublished")}>Unpublish</DropdownMenuItem>
                        )}
                        {card.status !== "archived" && (
                          <DropdownMenuItem onClick={() => handleStatus(card, "archived")}>
                            <Archive /> Archive
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(card)}>
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {!isSupabaseMode ? (
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-subtle p-2.5 text-center text-xs">
                      <div>
                        <p className="font-semibold tabular-nums">{card.stats.views}</p>
                        <p className="text-[11px] text-muted-foreground">Views</p>
                      </div>
                      <div>
                        <p className="font-semibold tabular-nums">{card.stats.scans}</p>
                        <p className="text-[11px] text-muted-foreground">Scans</p>
                      </div>
                      <div>
                        <p className="font-semibold tabular-nums">{card.stats.leads}</p>
                        <p className="text-[11px] text-muted-foreground">Leads</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded-lg bg-subtle px-3 py-2 text-xs text-muted-foreground">
                      <span className="capitalize">{card.ownershipType ?? "individual"} card</span>
                      <span>v{card.revision ?? 1}</span>
                    </div>
                  )}

                  <p className="mt-2.5 text-[11px] text-muted-foreground">Updated {formatRelative(card.updatedAt)}</p>

                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                    <Button size="sm" variant="outline" className="flex-1" asChild>
                      <Link href={`/dashboard/cards/${card.id}/edit`}>Edit</Link>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShareCard(card)} aria-label={`Share ${card.name}`}>
                      <Share2 />
                    </Button>
                    <Button size="sm" variant="outline" asChild aria-label={`QR code for ${card.name}`}>
                      <Link href={`/dashboard/qr?card=${card.id}`}>
                        <QrCode />
                      </Link>
                    </Button>
                    {isPublicLive ? (
                      <Button size="sm" asChild>
                        <Link href={`/v/${card.slug}`}>
                          Preview <ExternalLink />
                        </Link>
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setPreviewCard(card)}>
                        Preview
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Card</th>
                <th className="px-4 py-3 font-medium">Template</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {!isSupabaseMode && <th className="px-4 py-3 font-medium">Views</th>}
                {!isSupabaseMode && <th className="px-4 py-3 font-medium">Leads</th>}
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {paginated.map((card) => {
                const tpl = resolveTpl(card.templateId);
                return (
                  <tr key={card.id} className="hover:bg-subtle/60">
                    <td className="px-4 py-3">
                      <p className="font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">
                        /{card.slug} · {card.visibility}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">{tpl?.name ?? card.templateId}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={card.status} />
                    </td>
                    {!isSupabaseMode && <td className="px-4 py-3 tabular-nums">{card.stats.views}</td>}
                    {!isSupabaseMode && <td className="px-4 py-3 tabular-nums">{card.stats.leads}</td>}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="xs" variant="outline" asChild>
                          <Link href={`/dashboard/cards/${card.id}/edit`}>Edit</Link>
                        </Button>
                        <Button size="xs" variant="outline" asChild>
                          <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>Studio</Link>
                        </Button>
                        <Button size="xs" variant="outline" onClick={() => setPreviewCard(card)}>
                          Preview
                        </Button>
                        <Button size="xs" variant="outline" onClick={() => setShareCard(card)}>
                          Share
                        </Button>
                        <Button size="xs" variant="ghost" className="text-destructive" onClick={() => setDeleteTarget(card)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length} cards
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {shareCard && (
        <CardShareDialog open={!!shareCard} onOpenChange={(o) => !o && setShareCard(null)} slug={shareCard.slug} cardTitle={shareCard.name} />
      )}

      <Dialog open={!!previewCard} onOpenChange={(o) => !o && setPreviewCard(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Draft Preview · {previewCard?.name}</DialogTitle>
          </DialogHeader>
          {previewCard && (
            <div className="max-h-[70vh] overflow-y-auto rounded-xl border bg-subtle p-4">
              <div className="mx-auto max-w-[390px] overflow-hidden rounded-2xl border shadow-md">
                <BusinessCardRenderer card={previewCard} template={resolveTpl(previewCard.templateId)} interactive={false} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete business card?"
        description={
          deleteTarget
            ? isSupabaseMode
              ? `Permanently delete "${deleteTarget.name}" and its published snapshots? This cannot be undone.`
              : `This will remove "${deleteTarget.name}" from your current demo session. This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete card"
        destructive
        onConfirm={() => (deleteTarget ? handleDelete(deleteTarget) : undefined)}
      />
    </div>
  );
}
