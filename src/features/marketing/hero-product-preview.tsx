"use client";

import { ArrowUpRight, QrCode, Smartphone, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Sparkline } from "@/components/charts";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { services } from "@/services";
import type { CardPublicView, TemplateDefinition } from "@/types";

const HERO_PRESETS = [
  { id: "card_doctor", label: "Doctor · Clinic Care", views: 3420, scans: 890, saves: 612, leads: 48 },
  { id: "card_realestate", label: "Real Estate · Estate Prime", views: 2180, scans: 540, saves: 390, leads: 34 },
  { id: "card_freelancer", label: "Designer · Studio Folio", views: 1640, scans: 412, saves: 285, leads: 22 },
];

export function HeroProductPreview({
  sampleCards: initialSampleCards,
  templates: initialTemplates,
}: {
  sampleCards?: CardPublicView[];
  templates?: TemplateDefinition[];
}) {
  const [cards, setCards] = useState<CardPublicView[]>(initialSampleCards ?? []);
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [selectedId, setSelectedId] = useState(HERO_PRESETS[0].id);

  useEffect(() => {
    let active = true;
    if (!initialSampleCards || initialSampleCards.length === 0) {
      services.cards.listSamplePreviewCards().then((c) => {
        if (active) setCards(c);
      });
    }
    if (!initialTemplates || initialTemplates.length === 0) {
      services.templates.list().then((t) => {
        if (active) setTemplates(t);
      });
    }
    return () => {
      active = false;
    };
  }, [initialSampleCards, initialTemplates]);

  const card = cards.find((c) => c.id === selectedId) ?? cards[0];
  const preset = HERO_PRESETS.find((p) => p.id === selectedId) ?? HERO_PRESETS[0];
  const tpl = card ? templates.find((t) => t.id === card.templateId) : undefined;

  if (!card) {
    return null;
  }

  return (
    <div className="relative mx-auto max-w-5xl">
      {/* Switcher bar */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        {HERO_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedId === p.id
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="relative grid items-center gap-6 rounded-2xl border bg-card p-4 shadow-xl sm:p-6 lg:grid-cols-[1fr_320px]">
        {/* Left: Dashboard + QR summary mockup */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <p className="type-overline text-muted-foreground">Live Workspace Preview</p>
              <p className="type-h4 mt-0.5">{card.name}</p>
            </div>
            <Link
              href={`/v/${card.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border bg-subtle px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              Open /{card.slug} <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-subtle p-3.5">
              <p className="type-caption text-muted-foreground">Profile Views</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{preset.views.toLocaleString("en-IN")}</p>
              <Sparkline values={[120, 145, 138, 172, 195, 224, 260]} className="mt-2 h-6 w-full" />
            </div>
            <div className="rounded-xl border bg-subtle p-3.5">
              <p className="type-caption text-muted-foreground">QR &amp; NFC Scans</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{preset.scans.toLocaleString("en-IN")}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-success">
                <TrendingUp className="size-3" /> +18.4% demo trend
              </p>
            </div>
            <div className="rounded-xl border bg-subtle p-3.5">
              <p className="type-caption text-muted-foreground">Saved Contacts</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{preset.saves.toLocaleString("en-IN")}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">{preset.leads} captured leads</p>
            </div>
          </div>

          {/* Physical NFC + QR card preview */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl bg-midnight p-4 text-white">
              <div className="flex items-center justify-between text-[11px] text-white/60">
                <span>NFC SMART CARD</span>
                <span>MATTE BLACK</span>
              </div>
              <div className="my-4">
                <p className="text-sm font-semibold">{card.profile.fullName}</p>
                <p className="text-xs text-white/70">{card.business.companyName}</p>
              </div>
              <p className="font-mono text-[11px] text-blue-300">businesssmartcard.in/v/{card.slug}</p>
            </div>

            <div className="flex items-center gap-4 rounded-xl border bg-subtle p-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border bg-white p-2 text-navy">
                <QrCode className="size-11" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Smart Dynamic QR</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Permanently linked to <span className="font-mono">/v/{card.slug}</span>. Switch templates anytime.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Smartphone mockup */}
        <div className="mx-auto w-full max-w-[300px]">
          <div className="overflow-hidden rounded-[2rem] border-4 border-foreground/85 bg-background shadow-xl">
            <div className="flex items-center justify-center gap-1.5 border-b bg-card py-2 text-[10px] text-muted-foreground">
              <Smartphone className="size-3" /> Mobile Card Preview
            </div>
            <div className="h-[430px] overflow-y-auto scrollbar-none">
              <BusinessCardRenderer card={card} template={tpl} interactive={false} compact />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
