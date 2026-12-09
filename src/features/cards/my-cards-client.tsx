"use client";

import {
  Archive,
  Copy,
  Edit3,
  ExternalLink,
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
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CardShareDialog } from "@/features/templates/components/card-share-dialog";
import { TemplateThumbnail } from "@/features/templates/components/template-thumbnail";
import { formatRelative } from "@/lib/format";
import { services } from "@/services";
import type { BusinessCard, CardStatus, TemplateDefinition } from "@/types";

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
  const resolveTpl = (templateId: string) =>
    templates.find((t) => t.id === templateId) ?? templates[0];
  const [cards, setCards] = useState<BusinessCard[]>(initialCards);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CardStatus | "all">("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [shareCard, setShareCard] = useState<BusinessCard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessCard | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards
      .filter((c) => status === "all" || c.status === status)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.profile.fullName.toLowerCase().includes(q) ||
          c.business.companyName.toLowerCase().includes(q),
      );
  }, [cards, search, status]);

  async function handleDuplicate(card: BusinessCard) {
    const res = await services.cards.duplicate(card.id);
    if (res.ok && res.data) {
      setCards((prev) => [res.data!, ...prev]);
      toast.success(`Duplicated "${card.name}"`);
    }
  }

  async function handleStatus(card: BusinessCard, nextStatus: CardStatus) {
    const res = await services.cards.setStatus(card.id, nextStatus);
    if (res.ok && res.data) {
      setCards((prev) => prev.map((c) => (c.id === card.id ? res.data! : c)));
      toast.success(`Card marked as ${nextStatus}`);
    }
  }

  async function handleDelete(card: BusinessCard) {
    await services.cards.remove(card.id);
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    setDeleteTarget(null);
    toast.success(`Deleted "${card.name}" (demo)`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cards Workspace"
        title="My Business Cards"
        description="Manage your digital business cards, switch between Simple and Advanced editors, and share QR links."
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
        <SearchInput value={search} onChange={setSearch} placeholder="Search cards by name or company…" />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatus(f.value)}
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
      {filtered.length === 0 ? (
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
          {filtered.map((card) => {
            const tpl = resolveTpl(card.templateId);
            return (
              <article key={card.id} className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
                <div className="relative">
                  {tpl && <TemplateThumbnail template={tpl} />}
                  <div className="absolute top-2.5 left-2.5">
                    <StatusBadge status={card.status} />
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
                    {card.status === "published" && (
                      <Button size="sm" asChild>
                        <Link href={`/v/${card.slug}`}>
                          Preview <ExternalLink />
                        </Link>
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
                <th className="px-4 py-3 font-medium">Views</th>
                <th className="px-4 py-3 font-medium">Leads</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((card) => {
                const tpl = resolveTpl(card.templateId);
                return (
                  <tr key={card.id} className="hover:bg-subtle/60">
                    <td className="px-4 py-3">
                      <p className="font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">/{card.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{tpl?.name ?? card.templateId}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={card.status} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">{card.stats.views}</td>
                    <td className="px-4 py-3 tabular-nums">{card.stats.leads}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="xs" variant="outline" asChild>
                          <Link href={`/dashboard/cards/${card.id}/edit`}>Edit</Link>
                        </Button>
                        <Button size="xs" variant="outline" asChild>
                          <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>Studio</Link>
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

      {shareCard && (
        <CardShareDialog open={!!shareCard} onOpenChange={(o) => !o && setShareCard(null)} slug={shareCard.slug} cardTitle={shareCard.name} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete business card?"
        description={
          deleteTarget
            ? `This will remove "${deleteTarget.name}" from your current Phase 1 session. This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete card"
        destructive
        onConfirm={() => (deleteTarget ? handleDelete(deleteTarget) : undefined)}
      />
    </div>
  );
}
