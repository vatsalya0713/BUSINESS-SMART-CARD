"use client";

import { LuArrowRight as ArrowRight, LuCheck as Check, LuLayers as Layers, LuPalette as Palette, LuSlidersHorizontal as SlidersHorizontal, LuType as Type } from "react-icons/lu";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { PhysicalCardFrontFace } from "@/features/card-3d/card-front-face";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { resolveTokens } from "@/features/templates/tokens";
import { cn } from "@/lib/utils";
import type { CardPublicView, PhysicalCardFinish, TemplateDefinition } from "@/types";

type BuilderTab = "content" | "design" | "sections" | "typography";

const COLOR_SWATCHES = [
  { id: "navy", label: "Midnight Navy", hex: "#101F3C" },
  { id: "gold", label: "Champagne Gold", hex: "#C69A43" },
  { id: "forest", label: "Forest Emerald", hex: "#245B48" },
  { id: "obsidian", label: "Obsidian Matte", hex: "#111827" },
] as const;

const FINISH_CHOICES: { id: PhysicalCardFinish; label: string }[] = [
  { id: "matte", label: "Matte" },
  { id: "glossy", label: "Glossy" },
  { id: "metallic", label: "Metallic" },
  { id: "gold-foil", label: "24K Gold Foil" },
];

const DEFAULT_SECTIONS = [
  { id: "about", label: "About & Bio", enabled: true },
  { id: "contact", label: "Direct Contact Actions", enabled: true },
  { id: "services", label: "Services & Catalogue", enabled: true },
  { id: "enquiry", label: "Lead Capture Form", enabled: true },
];

export function CardBuilderShowcase({
  templates,
  sampleCards,
}: {
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}) {
  const studioTemplates = useMemo(() => {
    const preferredIds = ["noir-luxe", "aurora", "meridian", "clinic-care", "estate-prime"];
    const found = preferredIds
      .map((id) => templates.find((t) => t.id === id))
      .filter((t): t is TemplateDefinition => Boolean(t));
    return found.length > 0 ? found : templates.slice(0, 5);
  }, [templates]);

  const [tab, setTab] = useState<BuilderTab>("design");
  const [selectedTplId, setSelectedTplId] = useState<string>(studioTemplates[0]?.id ?? "noir-luxe");
  const [accentHex, setAccentHex] = useState<string>(COLOR_SWATCHES[1].hex);
  const [finish, setFinish] = useState<PhysicalCardFinish>("gold-foil");
  const [headingFont, setHeadingFont] = useState<"playfair" | "inter" | "manrope">("playfair");
  const [sectionState, setSectionState] = useState<Record<string, boolean>>(
    Object.fromEntries(DEFAULT_SECTIONS.map((s) => [s.id, s.enabled])),
  );

  const activeTemplate = useMemo(
    () => studioTemplates.find((t) => t.id === selectedTplId) ?? studioTemplates[0],
    [studioTemplates, selectedTplId],
  );

  const previewCard = useMemo<CardPublicView | null>(() => {
    if (!activeTemplate) return null;
    const base = getMarketplaceSampleCard(activeTemplate, sampleCards);
    return {
      ...base,
      theme: {
        ...base.theme,
        primaryColor: accentHex,
        cardFinish: finish,
        headingFont,
      },
    };
  }, [activeTemplate, sampleCards, accentHex, finish, headingFont]);

  const resolvedAppearance = useMemo(() => {
    if (!activeTemplate || !previewCard) return null;
    const tokens = resolveTokens(activeTemplate, previewCard.theme);
    return {
      tokens,
      appearance: resolvePhysicalCardAppearance(activeTemplate.id, tokens, previewCard.theme),
    };
  }, [activeTemplate, previewCard]);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_0.9fr]">
      {/* Left: Realistic Desktop Studio Monitor Mockup */}
      <div className="min-w-0 rounded-2xl border border-navy/15 bg-[#151E30] p-2.5 shadow-2xl sm:p-3.5">
        {/* Browser / Studio Window Chrome */}
        <div className="flex items-center justify-between rounded-t-xl border-b border-white/10 bg-[#0D1525] px-4 py-2.5 text-xs text-white/80">
          <div className="flex items-center gap-2">
            <span className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-white/25" />
              <span className="size-2.5 rounded-full bg-white/25" />
              <span className="size-2.5 rounded-full bg-white/25" />
            </span>
            <span className="ml-2 font-medium text-white/90">Card Studio Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-gold-light">
              Live 3D Sync
            </span>
          </div>
        </div>

        {/* Studio Interior */}
        <div className="grid min-w-0 gap-4 rounded-b-xl bg-ivory p-4 text-foreground sm:grid-cols-[150px_1fr] sm:p-5 dark:bg-card">
          {/* Builder Left Tabs */}
          <div className="flex min-w-0 gap-1.5 overflow-x-auto sm:flex-col sm:overflow-visible" role="tablist" aria-label="Editor showcase tabs">
            {(
              [
                { id: "content", label: "Content", icon: SlidersHorizontal },
                { id: "design", label: "Design & 3D", icon: Palette },
                { id: "sections", label: "Sections", icon: Layers },
                { id: "typography", label: "Typography", icon: Type },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors",
                    tab === item.id
                      ? "bg-navy text-white shadow-xs dark:bg-gold dark:text-navy"
                      : "bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Controls + Live 3D Card Canvas */}
          <div className="grid min-w-0 items-center gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            {/* Live 3D Card Frame */}
            <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-border bg-subtle/70 p-4">
              {previewCard && resolvedAppearance && (
                <div
                  className="aspect-[1.75/1] w-full max-w-[290px] overflow-hidden rounded-[16px] shadow-xl transition-transform duration-300"
                  style={{
                    transform: "perspective(950px) rotateX(4deg) rotateY(-8deg)",
                  }}
                >
                  <PhysicalCardFrontFace
                    card={previewCard}
                    tokens={resolvedAppearance.tokens}
                    appearance={resolvedAppearance.appearance}
                    compactPreview
                  />
                </div>
              )}
              <p className="mt-3 text-[11px] font-medium text-muted-foreground">
                {activeTemplate?.name ?? "Noir Luxe"} · {FINISH_CHOICES.find((f) => f.id === finish)?.label} Finish
              </p>
            </div>

            {/* Active Studio Panel */}
            <div className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-3.5 text-xs">
              {tab === "design" && (
                <>
                  <div>
                    <p className="font-semibold text-foreground">Template Preset</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {studioTemplates.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTplId(t.id)}
                          className={cn(
                            "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                            selectedTplId === t.id
                              ? "border-navy bg-navy text-white dark:border-gold dark:bg-gold dark:text-navy"
                              : "bg-subtle text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Brand Accent</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      {COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => setAccentHex(swatch.hex)}
                          aria-label={`Select ${swatch.label} color`}
                          className={cn(
                            "size-6 rounded-full border-2 transition-transform",
                            accentHex === swatch.hex ? "scale-110 border-gold ring-2 ring-gold/30" : "border-white",
                          )}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Physical Card Finish</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {FINISH_CHOICES.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFinish(f.id)}
                          className={cn(
                            "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                            finish === f.id
                              ? "border-gold bg-gold/15 text-foreground"
                              : "bg-subtle text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {tab === "content" && previewCard && (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">Profile Identity</p>
                  <div className="rounded-lg border bg-subtle px-2.5 py-2">
                    <p className="text-[10px] text-muted-foreground">Display Name</p>
                    <p className="font-medium text-foreground">{previewCard.profile.fullName}</p>
                  </div>
                  <div className="rounded-lg border bg-subtle px-2.5 py-2">
                    <p className="text-[10px] text-muted-foreground">Role &amp; Organization</p>
                    <p className="font-medium text-foreground">
                      {previewCard.profile.designation} · {previewCard.business.companyName}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-subtle px-2.5 py-2">
                    <p className="text-[10px] text-muted-foreground">Permanent Card URL</p>
                    <p className="font-mono text-[11px] text-foreground">/v/{previewCard.slug}</p>
                  </div>
                </div>
              )}

              {tab === "sections" && (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">Modular Profile Sections</p>
                  {DEFAULT_SECTIONS.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() =>
                        setSectionState((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                      }
                      className="flex w-full items-center justify-between rounded-lg border bg-subtle px-2.5 py-2 text-left"
                    >
                      <span className="font-medium text-foreground">{sec.label}</span>
                      <span
                        className={cn(
                          "inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors",
                          sectionState[sec.id] ? "justify-end bg-forest" : "justify-start bg-border",
                        )}
                      >
                        <span className="size-3 rounded-full bg-white" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {tab === "typography" && (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">Heading Font Pairing</p>
                  {(
                    [
                      { id: "playfair", label: "Playfair Editorial Serif" },
                      { id: "inter", label: "Inter Swiss Sans" },
                      { id: "manrope", label: "Manrope Geometric" },
                    ] as const
                  ).map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => setHeadingFont(font.id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left font-medium",
                        headingFont === font.id
                          ? "border-navy bg-navy/5 text-foreground dark:border-gold"
                          : "bg-subtle text-muted-foreground",
                      )}
                    >
                      <span>{font.label}</span>
                      {headingFont === font.id && <Check className="size-3.5 text-gold" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Feature Copy & CTA */}
      <div className="min-w-0 space-y-5">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-semibold tracking-[0.1em] text-[#8c6821] uppercase dark:text-gold-light">
          <Layers className="size-3.5 text-gold" /> Simple &amp; Advanced Studio
        </p>
        <h2 className="type-h1 text-foreground">Design Your Card, Your Way</h2>
        <p className="type-body text-muted-foreground">
          Switch effortlessly between our Simple guided editor and our Advanced visual studio. Tune templates, brand colors, typography pairings, modular sections, and physical 3D finishes with instant live preview.
        </p>

        <ul className="grid gap-3 pt-1 sm:grid-cols-2">
          {[
            "Content & contact editor",
            "16 curated templates",
            "Custom brand colors & fonts",
            "Live 3D & mobile preview",
          ].map((point) => (
            <li key={point} className="flex items-center gap-2 text-sm text-card-foreground">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#8c6821] dark:text-gold-light">
                <Check className="size-3" />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button size="lg" variant="gold" asChild>
            <Link href={`/dashboard/cards/create?template=${encodeURIComponent(selectedTplId)}`}>
              Try the Card Editor <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="bg-card">
            <Link href="/features">Inspect Studio Features</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
