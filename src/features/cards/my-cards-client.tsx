"use client";

import { LuArchive as Archive, LuBox as Box, LuCopy as Copy, LuPencil as Edit3, LuExternalLink as ExternalLink, LuEye as Eye, LuEyeOff as EyeOff, LuFileText as FileText, LuGlobe as Globe, LuIdCard as IdCard, LuLayoutGrid as LayoutGrid, LuList as List, LuEllipsis as MoreHorizontal, LuPlus as Plus, LuQrCode as QrCode, LuShare2 as Share2, LuSlidersVertical as Sliders, LuSmartphone as Smartphone, LuTrash2 as Trash2 } from "react-icons/lu";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { PhysicalBusinessCard3D } from "@/features/card-3d/physical-business-card-3d";
import { CardPdfExportDialog } from "@/features/cards/card-pdf-export-dialog";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { CardShareDialog } from "@/features/templates/components/card-share-dialog";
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
  const [pdfCard, setPdfCard] = useState<BusinessCard | null>(null);
  const [previewCard, setPreviewCard] = useState<BusinessCard | null>(null);
  const [previewMode, setPreviewMode] = useState<"3d" | "mobile">("3d");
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((card) => {
            const tpl = resolveTpl(card.templateId);
            const isPublicLive = card.status === "published" && card.visibility !== "private";
            return (
              <article
                key={card.id}
                data-testid={`my-card-item-${card.id}`}
                className="group flex flex-col overflow-hidden rounded-[22px] border border-[#E9DDCC] bg-white shadow-[0_14px_38px_-24px_rgba(16,31,60,0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C69A43]/65 hover:shadow-[0_24px_52px_-24px_rgba(16,31,60,0.24)] dark:border-border dark:bg-card"
              >
                {/* Studio 3D Card Showcase Stage */}
                <div className="relative border-b border-[#E9DDCC]/80 bg-gradient-to-br from-[#F8F3EA] via-[#FFFDF9] to-[#EDE2D0] pt-8 dark:border-border dark:from-secondary/60 dark:to-background">
                  {/* Top non-overlapping status & visibility bar */}
                  <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge
                        status={card.status}
                        className="border border-[#E9DDCC] bg-white/95 shadow-2xs backdrop-blur-xs dark:border-border dark:bg-card"
                      />
                      <Badge
                        variant="outline"
                        className="border-[#E9DDCC] bg-white/95 capitalize text-[10px] font-medium text-[#101F3C] shadow-2xs dark:border-border dark:bg-card dark:text-foreground"
                      >
                        {card.visibility}
                      </Badge>
                    </div>
                    <span className="rounded-full border border-[#C69A43]/35 bg-[#FFF9F1]/95 px-2 py-0.5 text-[10px] font-medium text-[#8A5A1A] dark:border-border dark:bg-card dark:text-gold-light">
                      {tpl?.name ?? card.templateId}
                    </span>
                  </div>

                  {tpl && (
                    <Interactive3DTemplatePreview
                      template={tpl}
                      card={card}
                      showFinishBadge={false}
                      className="rounded-none bg-transparent"
                    />
                  )}
                </div>

                {/* Luxury Card Metadata & Controls */}
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-heading truncate text-lg font-medium tracking-tight text-[#101F3C] dark:text-foreground">
                        {card.name}
                      </h2>
                      <p className="truncate text-xs text-[#81786D] dark:text-muted-foreground">
                        /{card.slug} · {card.profile.designation || tpl?.name || card.templateId}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${card.name}`}
                          className="rounded-lg border border-transparent text-[#81786D] hover:border-[#E9DDCC] hover:bg-[#F7F4ED] hover:text-[#101F3C] dark:hover:border-border dark:hover:bg-secondary dark:hover:text-foreground"
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={6} className="w-60 p-1.5">
                        <DropdownMenuLabel className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#81786D]">
                            Card Actions
                          </span>
                          <span className="max-w-[115px] truncate font-mono text-[10px] font-normal text-[#A97936]">
                            /{card.slug}
                          </span>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="my-1 bg-[#E9DDCC]/70 dark:bg-border" />
                        <DropdownMenuItem asChild className="justify-between py-2">
                          <Link href={`/dashboard/cards/${card.id}/edit`}>
                            <span className="flex items-center gap-2.5">
                              <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                                <Edit3 className="size-3.5 text-[#C69A43]" />
                              </span>
                              <span>Simple Editor</span>
                            </span>
                            <span className="text-[10px] font-medium text-[#81786D]">Form</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="justify-between py-2">
                          <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>
                            <span className="flex items-center gap-2.5">
                              <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                                <Sliders className="size-3.5 text-[#C69A43]" />
                              </span>
                              <span>Advanced Editor</span>
                            </span>
                            <span className="text-[10px] font-medium text-[#81786D]">Studio</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          onClick={() => {
                            setPreviewMode("3d");
                            setPreviewCard(card);
                          }}
                        >
                          <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                            <Eye className="size-3.5 text-[#C69A43]" />
                          </span>
                          <span>Preview Draft</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="py-2" onClick={() => handleDuplicate(card)}>
                          <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                            <Copy className="size-3.5 text-[#101F3C] dark:text-foreground" />
                          </span>
                          <span>Duplicate</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="py-2">
                          <Link href={`/dashboard/qr?card=${card.id}`}>
                            <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                              <QrCode className="size-3.5 text-[#101F3C] dark:text-foreground" />
                            </span>
                            <span>Manage QR</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="py-2" onClick={() => setPdfCard(card)}>
                          <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#101F3C] dark:border-border dark:bg-secondary dark:text-foreground">
                            <FileText className="size-3.5 text-[#C69A43]" />
                          </span>
                          <span>Download Luxury PDF</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-[#E9DDCC]/70 dark:bg-border" />
                        {card.status !== "published" ? (
                          <DropdownMenuItem className="py-2" onClick={() => handleStatus(card, "published")}>
                            <span className="flex size-7 items-center justify-center rounded-lg border border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
                              <Globe className="size-3.5" />
                            </span>
                            <span>Publish Card</span>
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem className="py-2" onClick={() => handleStatus(card, "unpublished")}>
                            <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#81786D] dark:border-border dark:bg-secondary">
                              <EyeOff className="size-3.5" />
                            </span>
                            <span>Unpublish</span>
                          </DropdownMenuItem>
                        )}
                        {card.status !== "archived" && (
                          <DropdownMenuItem className="py-2" onClick={() => handleStatus(card, "archived")}>
                            <span className="flex size-7 items-center justify-center rounded-lg border border-[#E9DDCC]/80 bg-[#F7F4ED] text-[#81786D] dark:border-border dark:bg-secondary">
                              <Archive className="size-3.5" />
                            </span>
                            <span>Archive</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator className="my-1 bg-[#E9DDCC]/70 dark:bg-border" />
                        <DropdownMenuItem
                          variant="destructive"
                          className="py-2"
                          onClick={() => setDeleteTarget(card)}
                        >
                          <span className="flex size-7 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                            <Trash2 className="size-3.5" />
                          </span>
                          <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {!isSupabaseMode ? (
                    <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/80 p-2.5 text-center text-xs dark:border-border dark:bg-subtle">
                      <div>
                        <p className="font-semibold tabular-nums text-[#101F3C] dark:text-foreground">
                          {card.stats.views}
                        </p>
                        <p className="text-[11px] text-[#81786D]">Views</p>
                      </div>
                      <div>
                        <p className="font-semibold tabular-nums text-[#101F3C] dark:text-foreground">
                          {card.stats.scans}
                        </p>
                        <p className="text-[11px] text-[#81786D]">Scans</p>
                      </div>
                      <div>
                        <p className="font-semibold tabular-nums text-[#101F3C] dark:text-foreground">
                          {card.stats.leads}
                        </p>
                        <p className="text-[11px] text-[#81786D]">Leads</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3.5 flex items-center justify-between rounded-xl border border-[#E9DDCC]/80 bg-[#F7F4ED]/80 px-3 py-2 text-xs text-[#252525]/85 dark:border-border dark:bg-subtle dark:text-muted-foreground">
                      <span className="font-medium capitalize">{card.ownershipType ?? "individual"} card</span>
                      <span className="font-mono text-[11px] font-semibold text-[#8A5A1A] dark:text-gold-light">
                        v{card.revision ?? 1}
                      </span>
                    </div>
                  )}

                  <p className="mt-2.5 text-[11px] text-[#81786D] dark:text-muted-foreground">
                    Updated {formatRelative(card.updatedAt)}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E9DDCC]/80 pt-3 dark:border-border">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-card dark:text-foreground"
                      asChild
                    >
                      <Link href={`/dashboard/cards/${card.id}/edit`}>Edit</Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
                      onClick={() => setShareCard(card)}
                      aria-label={`Share ${card.name}`}
                    >
                      <Share2 />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
                      asChild
                      aria-label={`QR code for ${card.name}`}
                    >
                      <Link href={`/dashboard/qr?card=${card.id}`}>
                        <QrCode />
                      </Link>
                    </Button>
                    {isPublicLive ? (
                      <Button
                        size="sm"
                        className="bg-[#101F3C] text-white hover:bg-[#19305C] dark:bg-[#C69A43] dark:text-[#101F3C]"
                        asChild
                      >
                        <Link href={`/v/${card.slug}`}>
                          Preview <ExternalLink />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
                        onClick={() => {
                          setPreviewMode("3d");
                          setPreviewCard(card);
                        }}
                      >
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
                        <Button size="xs" variant="outline" onClick={() => setPdfCard(card)}>
                          PDF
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
        <CardShareDialog
          open={!!shareCard}
          onOpenChange={(o) => !o && setShareCard(null)}
          slug={shareCard.slug}
          cardTitle={shareCard.name}
          ownerName={shareCard.profile.fullName || shareCard.name}
          status={shareCard.status}
          visibility={shareCard.visibility}
        />
      )}

      {pdfCard && (
        <CardPdfExportDialog
          open={!!pdfCard}
          onOpenChange={(o) => !o && setPdfCard(null)}
          card={pdfCard}
          template={resolveTpl(pdfCard.templateId)}
        />
      )}

      <Dialog open={!!previewCard} onOpenChange={(o) => !o && setPreviewCard(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 pr-6">
            <DialogTitle>Draft Preview · {previewCard?.name}</DialogTitle>
            <div className="inline-flex rounded-full border border-[#E9DDCC] bg-[#F7F4ED] p-0.5 text-xs dark:border-border dark:bg-secondary">
              <button
                type="button"
                onClick={() => setPreviewMode("3d")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition ${
                  previewMode === "3d"
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-[#81786D] hover:text-[#101F3C]"
                }`}
              >
                <Box className="size-3.5" /> 3D Card
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("mobile")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition ${
                  previewMode === "mobile"
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-[#81786D] hover:text-[#101F3C]"
                }`}
              >
                <Smartphone className="size-3.5" /> Profile
              </button>
            </div>
          </DialogHeader>
          {previewCard && (
            <div className="max-h-[72vh] overflow-y-auto rounded-2xl border border-[#E9DDCC] bg-[#F7F4ED] p-4 sm:p-6 dark:border-border dark:bg-subtle">
              {previewMode === "3d" ? (
                <PhysicalBusinessCard3D
                  card={previewCard}
                  template={resolveTpl(previewCard.templateId)}
                  interactive
                />
              ) : (
                <div className="mx-auto max-w-[390px] overflow-hidden rounded-2xl border shadow-md">
                  <BusinessCardRenderer card={previewCard} template={resolveTpl(previewCard.templateId)} interactive={false} />
                </div>
              )}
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
