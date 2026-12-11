"use client";

import { LuBox as Box, LuEye as Eye, LuLayoutGrid as LayoutGrid, LuMonitor as Monitor, LuSmartphone as Smartphone } from "react-icons/lu";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TEMPLATE_CATEGORIES, categoryLabel } from "@/config/template-categories";
import { services } from "@/services";
import type {
  CardPublicView,
  TemplateCategory,
  TemplateCategoryOption,
  TemplateDefinition,
  TemplateTier,
} from "@/types";

import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { cn } from "@/lib/utils";
import { BusinessCardRenderer } from "./card-renderer";

const LazyPhysicalCard3D = dynamic(
  () => import("@/features/card-3d/physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex aspect-[1.75/1] w-full max-w-[440px] items-center justify-center rounded-2xl border bg-muted/40 text-xs text-muted-foreground">
        Loading 3D physical card preview…
      </div>
    ),
  },
);

export function TemplateMarketplace({
  context,
  initialTemplates,
  initialCategories,
  initialSampleCards,
}: {
  context: "public" | "dashboard";
  initialTemplates?: TemplateDefinition[];
  initialCategories?: TemplateCategoryOption[];
  initialSampleCards?: CardPublicView[];
}) {
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [categories, setCategories] = useState<TemplateCategoryOption[]>(
    initialCategories ?? TEMPLATE_CATEGORIES,
  );
  const [sampleCards, setSampleCards] = useState<CardPublicView[]>(initialSampleCards ?? []);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<TemplateCategory | "all">("all");
  const [tier, setTier] = useState<TemplateTier | "all">("all");
  const [sort, setSort] = useState<"popular" | "newest" | "name">("popular");
  const [previewTemplate, setPreviewTemplate] = useState<TemplateDefinition | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"3d" | "mobile" | "desktop">("3d");

  useEffect(() => {
    let active = true;
    if (!initialTemplates) {
      services.templates.list({ includeDrafts: false }).then((items) => {
        if (active) setTemplates(items);
      });
    }
    if (!initialCategories) {
      services.templates.getCategories().then((cats) => {
        if (active) setCategories(cats);
      });
    }
    if (!initialSampleCards) {
      services.cards.listSamplePreviewCards().then((cards) => {
        if (active) setSampleCards(cards);
      });
    }
    return () => {
      active = false;
    };
  }, [initialTemplates, initialCategories, initialSampleCards]);

  const publishedTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates
      .filter((t) => t.status === "published")
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => tier === "all" || t.tier === tier)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          categoryLabel(t.category).toLowerCase().includes(q) ||
          t.preview.tags.some((tag) => tag.toLowerCase().includes(q)),
      )
      .sort((a, b) =>
        sort === "name" ? a.name.localeCompare(b.name) : sort === "newest" ? b.createdAt.localeCompare(a.createdAt) : b.popularity - a.popularity,
      );
  }, [templates, search, category, tier, sort]);

  const sampleCardForPreview = useMemo(() => {
    if (!previewTemplate) return null;
    return getMarketplaceSampleCard(previewTemplate, sampleCards);
  }, [previewTemplate, sampleCards]);

  const getCreateHref = (tpl: TemplateDefinition) =>
    `/dashboard/cards/create?template=${encodeURIComponent(tpl.id)}`;

  const getDetailHref = (tpl: TemplateDefinition) => `/templates/${tpl.slug}`;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search templates, styles or industries…" className="lg:w-80" />
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Filter by tier">
            {(["all", "free", "premium"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  tier === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "all" ? "All tiers" : t}
              </button>
            ))}
          </div>

          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger className="w-40" aria-label="Sort templates">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="name">Name (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Template categories">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
            category === "all" ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          All ({templates.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.value}
            type="button"
            onClick={() => setCategory(cat.value)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat.value
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results grid */}
      {publishedTemplates.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="No templates match your filters"
          description="Try clearing your search query or selecting another category."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setTier("all");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {publishedTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="relative">
                <Interactive3DTemplatePreview template={tpl} sampleCards={sampleCards} />
                <div className="pointer-events-none absolute top-2.5 right-2.5 z-20">
                  <StatusBadge status={tpl.tier} dot={false} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="type-h4">{tpl.name}</h3>
                    <p className="type-caption text-muted-foreground">{categoryLabel(tpl.category)}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-normal">
                    v{tpl.version}
                  </Badge>
                </div>

                <p className="type-body-sm mt-2 line-clamp-2 flex-1 text-muted-foreground">{tpl.preview.description}</p>

                <div className="mt-3 flex flex-wrap gap-1">
                  {tpl.preview.tags.map((tag) => (
                    <span key={tag} className="rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 pt-3 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setPreviewDevice("3d");
                      setPreviewTemplate(tpl);
                    }}
                  >
                    <Eye /> Preview
                  </Button>
                  <Button asChild size="sm" className="flex-1">
                    <Link href={getCreateHref(tpl)}>Use Template</Link>
                  </Button>
                </div>

                {context === "public" && (
                  <Link href={getDetailHref(tpl)} className="mt-2 text-center text-xs text-muted-foreground hover:text-primary hover:underline">
                    View template specs →
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full-Screen Live Preview Modal */}
      <Dialog open={!!previewTemplate} onOpenChange={(o) => !o && setPreviewTemplate(null)}>
        <DialogContent className="max-w-4xl">
          {previewTemplate && sampleCardForPreview && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
                  <div>
                    <DialogTitle className="flex items-center gap-2">
                      {previewTemplate.name}
                      <StatusBadge status={previewTemplate.tier} dot={false} />
                    </DialogTitle>
                    <DialogDescription>
                      {categoryLabel(previewTemplate.category)} · {previewTemplate.preview.description}
                    </DialogDescription>
                  </div>
                  <div className="inline-flex rounded-lg border bg-subtle p-1" role="group" aria-label="Preview viewport">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("3d")}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                        previewDevice === "3d" ? "bg-card shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      <Box className="size-3.5" /> 3D Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                        previewDevice === "mobile" ? "bg-card shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      <Smartphone className="size-3.5" /> Mobile
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                        previewDevice === "desktop" ? "bg-card shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      <Monitor className="size-3.5" /> Desktop
                    </button>
                  </div>
                </div>
              </DialogHeader>

              {previewDevice === "3d" ? (
                <div
                  className={cn(
                    "flex max-h-[68vh] flex-col items-center justify-center overflow-y-auto rounded-xl border px-4 py-6",
                    previewTemplate.id === "atelier"
                      ? "border-[#C6A46A]/55 bg-[radial-gradient(circle_at_50%_30%,#FAF7F0_0%,#F2E7D4_75%,#E6D5B8_100%)]"
                      : previewTemplate.id === "aurora"
                        ? "border-[#9F793D]/45 bg-[radial-gradient(circle_at_50%_30%,#191A1E_0%,#101114_70%,#08090C_100%)] text-[#F7F4EC]"
                        : "bg-subtle",
                  )}
                >
                  <p
                    className={cn(
                      "mb-3 text-xs font-medium tracking-wide",
                      previewTemplate.id === "atelier"
                        ? "text-[#827464]"
                        : previewTemplate.id === "aurora"
                          ? "text-[#B9B4AA]"
                          : "text-muted-foreground",
                    )}
                  >
                    Drag to rotate • Click to flip
                  </p>
                  <div className="w-full max-w-[460px]">
                    <LazyPhysicalCard3D
                      card={sampleCardForPreview}
                      template={previewTemplate}
                      variant={
                        previewTemplate.id === "atelier" || previewTemplate.id === "aurora"
                          ? "luxury"
                          : "default"
                      }
                      interactive={false}
                      showControls
                      compact={false}
                    />
                  </div>
                </div>
              ) : (
                <div className="max-h-[65vh] overflow-y-auto rounded-xl border bg-subtle p-4">
                  <div
                    className={`mx-auto overflow-hidden rounded-2xl border shadow-md transition-all ${
                      previewDevice === "mobile" ? "max-w-[380px]" : "max-w-2xl"
                    }`}
                  >
                    <BusinessCardRenderer
                      card={sampleCardForPreview}
                      template={previewTemplate}
                      interactive={false}
                      compact={previewDevice === "mobile"}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button variant="outline" asChild>
                  <Link href={getDetailHref(previewTemplate)}>Full Details</Link>
                </Button>
                <Button asChild>
                  <Link href={getCreateHref(previewTemplate)}>Use This Template</Link>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
