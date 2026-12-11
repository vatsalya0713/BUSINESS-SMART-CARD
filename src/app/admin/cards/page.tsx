"use client";

import { LuExternalLink as ExternalLink, LuFlag as Flag } from "react-icons/lu";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { services } from "@/services";
import type { AdminCard } from "@/types";

export default function AdminCardsPage() {
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    services.admin.listCards().then(setCards);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => !q || c.name.toLowerCase().includes(q) || c.ownerName.toLowerCase().includes(q) || c.slug.includes(q));
  }, [cards, search]);

  async function toggleFlag(card: AdminCard) {
    const res = await services.admin.updateCard(card.id, { flagged: !card.flagged });
    if (res.ok && res.data) {
      setCards((prev) => prev.map((c) => (c.id === card.id ? res.data! : c)));
      toast.success(res.data.flagged ? "Card flagged for review" : "Flag cleared");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Moderation" title="Platform Cards" description="Review published business cards and moderate flagged profiles." />
      <SearchInput value={search} onChange={setSearch} placeholder="Search cards, slugs or owners…" />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Card</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Template</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{c.name}</span>
                    {c.flagged && <Badge variant="destructive">Flagged</Badge>}
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">/{c.slug}</p>
                </td>
                <td className="px-4 py-3 text-xs">{c.ownerName}</td>
                <td className="px-4 py-3 text-xs">{c.templateId}</td>
                <td className="px-4 py-3 tabular-nums">{c.views}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <Button size="xs" variant="outline" onClick={() => toggleFlag(c)}>
                      <Flag className="size-3" /> {c.flagged ? "Unflag" : "Flag"}
                    </Button>
                    {c.status === "published" && (
                      <Button size="xs" variant="ghost" asChild>
                        <Link href={`/v/${c.slug}`}>
                          View <ExternalLink className="size-3" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
