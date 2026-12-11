"use client";

import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LuCircleAlert as AlertCircle, LuArrowDown as ArrowDown, LuArrowLeft as ArrowLeft, LuArrowUp as ArrowUp, LuBox as Box, LuCheck as Check, LuClock as Clock, LuEye as Eye, LuEyeOff as EyeOff, LuGripVertical as GripVertical, LuLoaderCircle as Loader2, LuMonitor as Monitor, LuPlus as Plus, LuRedo2 as Redo2, LuRefreshCw as RefreshCw, LuRotateCcw as RotateCcw, LuSave as Save, LuSmartphone as Smartphone, LuUndo2 as Undo2 } from "react-icons/lu";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ColorPicker } from "@/components/shared/color-picker";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ALL_SECTION_TYPES } from "@/config/card-defaults";
import { PHYSICAL_FINISH_OPTIONS, PHYSICAL_MATERIAL_OPTIONS } from "@/features/card-3d/materials";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { slugify } from "@/lib/format";
import { TEMPLATE_FONTS, type TemplateFontKey } from "@/lib/fonts";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type {
  BusinessCard,
  CardSectionConfig,
  CardSectionType,
  CardThemeOverrides,
  CardVisibility,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  TemplateDefinition,
} from "@/types";

import { useDraftAutosave } from "./use-draft-autosave";

const LazyPhysicalCard3D = dynamic(
  () => import("@/features/card-3d/physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto aspect-[1.75/1] w-full max-w-[440px] animate-pulse rounded-[18px] border bg-muted/60" />
    ),
  },
);

function buildDraftPayload(c: BusinessCard) {
  return {
    name: c.name,
    slug: c.slug,
    templateId: c.templateId,
    templateVersion: c.templateVersion,
    visibility: c.visibility,
    profile: c.profile,
    business: c.business,
    contact: c.contact,
    socials: c.socials,
    sections: c.sections,
    services: c.services,
    products: c.products,
    gallery: c.gallery,
    portfolio: c.portfolio,
    testimonials: c.testimonials,
    hours: c.hours,
    theme: c.theme,
  };
}

function SortableSectionRow({
  section,
  selected,
  onSelect,
  onToggle,
  onMoveUp,
  onMoveDown,
  canUp,
  canDown,
}: {
  section: CardSectionConfig;
  selected: boolean;
  onSelect: () => void;
  onToggle: (visible: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canUp: boolean;
  canDown: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2 text-xs transition-colors",
        selected && "border-primary bg-primary/5",
        isDragging && "z-20 opacity-80 shadow-md",
      )}
    >
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
        aria-label={`Drag to reorder ${section.type}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left font-medium capitalize">
        {section.title?.trim() || section.type}
      </button>
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={!canUp}
          aria-label={`Move ${section.type} up`}
          className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
        >
          <ArrowUp className="size-3" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={!canDown}
          aria-label={`Move ${section.type} down`}
          className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
        >
          <ArrowDown className="size-3" />
        </button>
        <button
          type="button"
          onClick={() => onToggle(!section.visible)}
          aria-label={section.visible ? `Hide ${section.type}` : `Show ${section.type}`}
          className="rounded p-1 text-muted-foreground hover:bg-muted"
        >
          {section.visible ? <Eye className="size-3.5 text-primary" /> : <EyeOff className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function AdvancedCardEditor({
  initialCard,
  initialTemplates,
}: {
  initialCard: BusinessCard;
  initialTemplates?: TemplateDefinition[];
}) {
  const router = useRouter();
  const isSupabaseMode = isSupabaseProviderEnabled();
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [history, setHistory] = useState<{ past: BusinessCard[]; present: BusinessCard; future: BusinessCard[] }>({
    past: [],
    present: initialCard,
    future: [],
  });
  const card = history.present;

  useEffect(() => {
    if (initialTemplates && initialTemplates.length > 0) return;
    let active = true;
    services.templates.list().then((items) => {
      if (active) setTemplates(items);
    });
    return () => {
      active = false;
    };
  }, [initialTemplates]);

  const initialDraftKey = useMemo(() => JSON.stringify(buildDraftPayload(initialCard)), [initialCard]);
  const currentPayload = useMemo(() => buildDraftPayload(card), [card]);

  const [device, setDevice] = useState<"mobile" | "desktop" | "3d">("mobile");
  const [mobilePanel, setMobilePanel] = useState<"sections" | "preview" | "style">("preview");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(initialCard.sections[0]?.id ?? null);
  const [publishing, setPublishing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const persistDraft = useCallback(
    async (latestPayload: ReturnType<typeof buildDraftPayload>) => {
      const draftRes = await services.cards.saveDraft(card.id, latestPayload, card.revision);
      if (draftRes.ok && draftRes.data) {
        setHistory((h) => ({
          ...h,
          present: {
            ...h.present,
            revision: draftRes.data!.revision,
            updatedAt: draftRes.data!.updatedAt,
          },
        }));
        return { ok: true };
      }
      return {
        ok: false,
        error: draftRes.error ?? "Unable to save draft",
        errorCode: draftRes.errorCode,
      };
    },
    [card.id, card.revision],
  );

  const autosave = useDraftAutosave({
    value: currentPayload,
    savedKey: initialDraftKey,
    enabled: true,
    debounceMs: 1500,
    onSave: persistDraft,
  });

  const isDirty = autosave.isDirty;
  const saving = autosave.status === "saving";

  const commit = useCallback((updater: (prev: BusinessCard) => BusinessCard) => {
    setHistory((h) => {
      const next = updater(h.present);
      if (next === h.present) return h;
      return {
        past: [...h.past.slice(-24), h.present],
        present: next,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      return {
        past: h.past.slice(0, -1),
        present: previous,
        future: [h.present, ...h.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      return {
        past: [...h.past, h.present],
        present: next,
        future: h.future.slice(1),
      };
    });
  }, []);

  // Keyboard Undo / Redo
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // Browser leave warning when dirty
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    commit((c) => {
      const oldIndex = c.sections.findIndex((s) => s.id === active.id);
      const newIndex = c.sections.findIndex((s) => s.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return c;
      return { ...c, sections: arrayMove(c.sections, oldIndex, newIndex) };
    });
  }

  async function save(publish = false) {
    if (publish) setPublishing(true);
    const saveRes = await autosave.saveNow();
    if (!saveRes.ok) {
      setPublishing(false);
      toast.error(saveRes.error ?? "Unable to save draft");
      return;
    }

    if (publish) {
      const pubRes = await services.cards.publish(card.id);
      if (!pubRes.ok) {
        setPublishing(false);
        toast.error(pubRes.error ?? "Draft saved, but publishing failed");
        return;
      }
      const refreshed = await services.cards.getById(card.id);
      const nextCard = refreshed ?? { ...card, status: "published" as const };
      setHistory((h) => ({ ...h, present: nextCard }));
      autosave.markSynced(JSON.stringify(buildDraftPayload(nextCard)));
      toast.success(isSupabaseMode ? "Card published live" : "Card published (demo)");
      setPublishing(false);
      return;
    }

    toast.success(isSupabaseMode ? "Design draft saved" : "Design draft saved (demo)");
  }

  async function reloadLatest() {
    const latest = await services.cards.getById(card.id);
    if (latest) {
      setHistory({ past: [], present: latest, future: [] });
      autosave.markSynced(JSON.stringify(buildDraftPayload(latest)));
      toast.success("Reloaded latest saved version.");
    } else {
      toast.error("Unable to reload latest draft.");
    }
  }

  const fallbackTemplate: TemplateDefinition = {
    id: card.templateId || "aurora",
    slug: card.templateId || "aurora",
    name: card.templateId || "Aurora",
    category: "minimal",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "aurora",
    tier: "free",
    layout: "cover-centered",
    recommendedFor: ["consultant"],
    supportedSections: ALL_SECTION_TYPES,
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
      description: "Fallback template tokens",
      tags: ["Fallback"],
    },
    popularity: 80,
    createdAt: "2026-01-01",
    status: "published",
  };
  const template = templates.find((t) => t.id === card.templateId) ?? templates[0] ?? fallbackTemplate;
  const resolved = resolveTokens(template, card.theme);
  const selectedSection = card.sections.find((s) => s.id === selectedSectionId) ?? null;

  const updateTheme = (patch: Partial<CardThemeOverrides>) =>
    commit((c) => ({ ...c, theme: { ...c.theme, ...patch } }));

  const addSection = (type: CardSectionType) => {
    const existing = card.sections.find((s) => s.type === type);
    if (existing) {
      commit((c) => ({
        ...c,
        sections: c.sections.map((s) => (s.id === existing.id ? { ...s, visible: true } : s)),
      }));
      setSelectedSectionId(existing.id);
      return;
    }
    const created: CardSectionConfig = { id: `sec_${type}_${Date.now()}`, type, visible: true };
    commit((c) => ({ ...c, sections: [...c.sections, created] }));
    setSelectedSectionId(created.id);
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2.5 shadow-xs sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => (isDirty ? setLeaveConfirmOpen(true) : router.push("/dashboard/cards"))}
          >
            <ArrowLeft /> Back
          </Button>
          <Input
            aria-label="Card name"
            value={card.name}
            onChange={(e) => commit((c) => ({ ...c, name: e.target.value }))}
            className="h-8 w-44 text-xs font-semibold sm:w-56"
          />
          <StatusBadge status={card.status} />
          <span
            role="status"
            className="hidden items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex"
          >
            {autosave.status === "saving" && (
              <>
                <Loader2 className="size-3 animate-spin" /> Saving…
              </>
            )}
            {autosave.status === "saved" && (
              <>
                <Check className="size-3 text-success" /> Saved
              </>
            )}
            {autosave.status === "dirty" && (
              <>
                <Clock className="size-3 text-warning" /> Unsaved changes
              </>
            )}
            {autosave.status === "error" && (
              <>
                <AlertCircle className="size-3 text-destructive" /> Save error
              </>
            )}
            {autosave.status === "conflict" && (
              <>
                <AlertCircle className="size-3 text-destructive" /> Conflict
              </>
            )}
            {autosave.status === "idle" && <>v{card.revision ?? 1}</>}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="icon-sm" variant="outline" onClick={undo} disabled={history.past.length === 0} aria-label="Undo">
            <Undo2 />
          </Button>
          <Button type="button" size="icon-sm" variant="outline" onClick={redo} disabled={history.future.length === 0} aria-label="Redo">
            <Redo2 />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye /> Preview
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={saving || publishing} onClick={() => save(false)}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} Save
          </Button>
          <Button type="button" size="sm" disabled={saving || publishing} onClick={() => save(true)}>
            {publishing ? <Loader2 className="animate-spin" /> : <Check />}
            {card.status === "published" ? "Republish" : "Publish"}
          </Button>
        </div>
      </div>

      {(autosave.status === "error" || autosave.status === "conflict") && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{autosave.errorMessage ?? "Unable to sync draft changes. Unsaved edits are preserved locally."}</span>
            <div className="flex gap-2">
              {autosave.status === "conflict" && (
                <Button type="button" size="sm" variant="outline" onClick={reloadLatest}>
                  <RefreshCw /> Reload Latest
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => save(false)}>
                Retry
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Mobile Studio Panel Switcher */}
      <div className="grid grid-cols-3 rounded-lg border bg-card p-1 lg:hidden">
        {(["sections", "preview", "style"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePanel(tab)}
            className={`rounded-md py-1.5 text-xs font-medium capitalize ${
              mobilePanel === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3-Pane Studio Workspace */}
      <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)_310px]">
        {/* LEFT PANEL — Sections */}
        <aside className={cn("space-y-4 rounded-xl border bg-card p-4 shadow-xs", mobilePanel !== "sections" && "hidden lg:block")}>
          <div className="flex items-center justify-between">
            <h2 className="type-h4">Sections</h2>
            <Select onValueChange={(v) => addSection(v as CardSectionType)}>
              <SelectTrigger className="h-8 w-32 text-xs" aria-label="Add section">
                <Plus className="size-3.5" />
                <SelectValue placeholder="Add" />
              </SelectTrigger>
              <SelectContent>
                {ALL_SECTION_TYPES.map((t) => (
                  <SelectItem key={t} value={t} className="capitalize">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={card.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-1.5">
                {card.sections.map((sec, idx) => (
                  <SortableSectionRow
                    key={sec.id}
                    section={sec}
                    selected={sec.id === selectedSectionId}
                    onSelect={() => setSelectedSectionId(sec.id)}
                    onToggle={(v) =>
                      commit((c) => ({
                        ...c,
                        sections: c.sections.map((s) => (s.id === sec.id ? { ...s, visible: v } : s)),
                      }))
                    }
                    onMoveUp={() =>
                      commit((c) => ({ ...c, sections: arrayMove(c.sections, idx, Math.max(0, idx - 1)) }))
                    }
                    onMoveDown={() =>
                      commit((c) => ({ ...c, sections: arrayMove(c.sections, idx, Math.min(c.sections.length - 1, idx + 1)) }))
                    }
                    canUp={idx > 0}
                    canDown={idx < card.sections.length - 1}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {selectedSection && (
            <div className="space-y-3 border-t pt-4">
              <p className="type-overline text-muted-foreground">Section Settings · {selectedSection.type}</p>
              <div className="space-y-1.5">
                <Label htmlFor="adv-sec-title" className="text-xs">
                  Custom Heading
                </Label>
                <Input
                  id="adv-sec-title"
                  placeholder={`Default (${selectedSection.type})`}
                  value={selectedSection.title ?? ""}
                  onChange={(e) =>
                    commit((c) => ({
                      ...c,
                      sections: c.sections.map((s) => (s.id === selectedSection.id ? { ...s, title: e.target.value } : s)),
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="adv-sec-vis" className="text-xs">
                  Visible on card
                </Label>
                <Switch
                  id="adv-sec-vis"
                  checked={selectedSection.visible}
                  onCheckedChange={(v) =>
                    commit((c) => ({
                      ...c,
                      sections: c.sections.map((s) => (s.id === selectedSection.id ? { ...s, visible: v } : s)),
                    }))
                  }
                />
              </div>
            </div>
          )}
        </aside>

        {/* CENTER — Live Canvas */}
        <section
          aria-label="Live card preview canvas"
          className={cn("flex flex-col rounded-xl border bg-subtle p-4 shadow-xs", mobilePanel !== "preview" && "hidden lg:flex")}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Template: {template.name}</span>
            <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Canvas device mode">
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium",
                  device === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <Smartphone className="size-3.5" /> Mobile
              </button>
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium",
                  device === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <Monitor className="size-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setDevice("3d")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium",
                  device === "3d" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <Box className="size-3.5" /> 3D Card
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {device === "3d" ? (
              <div className="mx-auto max-w-lg rounded-2xl border bg-card/85 p-4 shadow-md">
                <LazyPhysicalCard3D card={card} template={template} interactive={false} showControls />
              </div>
            ) : (
              <div
                className={cn(
                  "mx-auto overflow-hidden rounded-2xl border shadow-lg transition-all",
                  device === "mobile" ? "max-w-[375px]" : "max-w-2xl",
                )}
              >
                <BusinessCardRenderer card={card} template={template} interactive={false} compact={device === "mobile"} />
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL — Styling Controls */}
        <aside className={cn("rounded-xl border bg-card p-4 shadow-xs", mobilePanel !== "style" && "hidden lg:block")}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="type-h4">Design Controls</h2>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => commit((c) => ({ ...c, theme: {} }))}
              title="Reset overrides to template defaults"
            >
              <RotateCcw /> Reset
            </Button>
          </div>

          <Tabs defaultValue="colors">
            <TabsList className="mb-4 grid w-full grid-cols-3">
              <TabsTrigger value="colors">Colors</TabsTrigger>
              <TabsTrigger value="type">Type</TabsTrigger>
              <TabsTrigger value="layout">Layout</TabsTrigger>
            </TabsList>

            <TabsContent value="colors" className="space-y-4">
              <div className="space-y-1.5">
                <Label className="type-label">Template Base</Label>
                <Select value={card.templateId} onValueChange={(v) => commit((c) => ({ ...c, templateId: v }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <ColorPicker label="Primary" value={resolved.primaryColor} onChange={(v) => updateTheme({ primaryColor: v })} />
              <ColorPicker label="Accent" value={resolved.accentColor} onChange={(v) => updateTheme({ accentColor: v })} />
              <ColorPicker label="Background" value={resolved.backgroundColor} onChange={(v) => updateTheme({ backgroundColor: v })} />
              <ColorPicker label="Surface" value={resolved.surfaceColor} onChange={(v) => updateTheme({ surfaceColor: v })} />
              <ColorPicker label="Text" value={resolved.textColor} onChange={(v) => updateTheme({ textColor: v })} />

              <div className="space-y-1.5 border-t pt-3">
                <Label className="type-label">Physical Finish</Label>
                <Select
                  value={card.theme.cardFinish ?? "auto"}
                  onValueChange={(v) =>
                    updateTheme({ cardFinish: v === "auto" ? undefined : (v as PhysicalCardFinish) })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Physical finish">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Template Default</SelectItem>
                    {PHYSICAL_FINISH_OPTIONS.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="type-label">Card Material</Label>
                <Select
                  value={card.theme.cardMaterialPreset ?? "auto"}
                  onValueChange={(v) =>
                    updateTheme({
                      cardMaterialPreset:
                        v === "auto" ? undefined : (v as PhysicalCardMaterialPreset),
                    })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Card material">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Template Default</SelectItem>
                    {PHYSICAL_MATERIAL_OPTIONS.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="type" className="space-y-4">
              <div className="space-y-1.5">
                <Label className="type-label">Heading Font</Label>
                <Select value={resolved.headingFont} onValueChange={(v) => updateTheme({ headingFont: v as TemplateFontKey })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_FONTS).map(([k, f]) => (
                      <SelectItem key={k} value={k}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="type-label">Body Font</Label>
                <Select value={resolved.bodyFont} onValueChange={(v) => updateTheme({ bodyFont: v as TemplateFontKey })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_FONTS).map(([k, f]) => (
                      <SelectItem key={k} value={k}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="layout" className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="adv-slug" className="type-label">Public Slug</Label>
                <Input
                  id="adv-slug"
                  className="font-mono text-xs"
                  value={card.slug}
                  onChange={(e) => commit((c) => ({ ...c, slug: slugify(e.target.value) }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adv-vis" className="type-label">Visibility</Label>
                <Select value={card.visibility} onValueChange={(v) => commit((c) => ({ ...c, visibility: v as CardVisibility }))}>
                  <SelectTrigger id="adv-vis" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public (indexed)</SelectItem>
                    <SelectItem value="unlisted">Unlisted (noindex)</SelectItem>
                    <SelectItem value="private">Private (hidden)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 border-t pt-3">
                <Label className="type-label">Background Style</Label>
                <Select
                  value={resolved.backgroundStyle}
                  onValueChange={(v) => updateTheme({ backgroundStyle: v as CardThemeOverrides["backgroundStyle"] })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="plain">Plain</SelectItem>
                    <SelectItem value="gradient">Subtle Gradient</SelectItem>
                    <SelectItem value="pattern">Dotted Pattern</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="type-label">Button Style</Label>
                <Select
                  value={resolved.buttonStyle}
                  onValueChange={(v) => updateTheme({ buttonStyle: v as CardThemeOverrides["buttonStyle"] })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="solid">Solid</SelectItem>
                    <SelectItem value="outline">Outline</SelectItem>
                    <SelectItem value="soft">Soft Tint</SelectItem>
                    <SelectItem value="pill">Pill</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="type-label">Spacing</Label>
                <Select value={resolved.spacing} onValueChange={(v) => updateTheme({ spacing: v as CardThemeOverrides["spacing"] })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">Compact</SelectItem>
                    <SelectItem value="comfortable">Comfortable</SelectItem>
                    <SelectItem value="spacious">Spacious</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="type-label">Corner Radius</Label>
                <Select value={resolved.radius} onValueChange={(v) => updateTheme({ radius: v as CardThemeOverrides["radius"] })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sharp (0px)</SelectItem>
                    <SelectItem value="sm">Small</SelectItem>
                    <SelectItem value="md">Medium</SelectItem>
                    <SelectItem value="lg">Large</SelectItem>
                    <SelectItem value="full">Extra Rounded</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="type-label">Card Borders &amp; Shadows</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={resolved.borderStyle}
                    onValueChange={(v) => updateTheme({ borderStyle: v as CardThemeOverrides["borderStyle"] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Border</SelectItem>
                      <SelectItem value="hairline">Hairline</SelectItem>
                      <SelectItem value="bold">Bold 2px</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={resolved.shadow} onValueChange={(v) => updateTheme({ shadow: v as CardThemeOverrides["shadow"] })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Flat</SelectItem>
                      <SelectItem value="soft">Soft Shadow</SelectItem>
                      <SelectItem value="elevated">Elevated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      {/* Full Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Interactive Card Preview</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto rounded-xl border bg-subtle p-4">
            <div className="mx-auto max-w-[390px] overflow-hidden rounded-2xl border shadow-md">
              <BusinessCardRenderer card={card} template={template} interactive />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unsaved changes confirm */}
      <ConfirmDialog
        open={leaveConfirmOpen}
        onOpenChange={setLeaveConfirmOpen}
        title="Discard unsaved changes?"
        description="You have unsaved edits in the Advanced Card Editor. Leaving now will discard them."
        confirmLabel="Discard & leave"
        destructive
        onConfirm={() => router.push("/dashboard/cards")}
      />
    </div>
  );
}
