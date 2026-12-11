"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  LuArrowRight as ArrowRight,
  LuBookmarkCheck as BookmarkCheck,
  LuPenTool as PenTool,
  LuSparkles as Sparkles,
} from "react-icons/lu";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createBlankDesignDocument } from "@/lib/custom-studio/defaults";
import { IS_MOCK_DATA, services } from "@/services";
import type {
  AIGenerationStatus,
  CardDesignDocument,
  CustomCardTemplate,
  OrganizationMembership,
} from "@/types";

import { AIGeneratorPanel } from "./ai-generator-panel";
import { CustomTemplatesLibraryClient } from "./custom-templates-library-client";
import { SaveCustomTemplateDialog } from "./save-custom-template-dialog";
import { VisualStudioEditor } from "./visual-studio-editor";

type StudioMode = "ai" | "blank" | "library" | "editor";

export function CustomStudioHubClient({
  initialAIStatus,
  initialTemplates,
  writableOrganizations,
  initialEditingTemplate,
}: {
  initialAIStatus: AIGenerationStatus;
  initialTemplates: CustomCardTemplate[];
  writableOrganizations: OrganizationMembership[];
  initialEditingTemplate?: CustomCardTemplate | null;
}) {
  const [mode, setMode] = useState<StudioMode>(initialEditingTemplate ? "editor" : "ai");
  const [templates, setTemplates] = useState<CustomCardTemplate[]>(initialTemplates);
  const [activeDesign, setActiveDesign] = useState<CardDesignDocument>(
    initialEditingTemplate?.designConfig ??
      createBlankDesignDocument({ designName: "Atelier Luxury Studio", surfaceMode: "ivory" }),
  );
  const [activePrompt, setActivePrompt] = useState<string | undefined>(
    initialEditingTemplate?.sourcePrompt,
  );
  const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>(
    initialEditingTemplate?.id,
  );
  const [savedBaseline, setSavedBaseline] = useState<CardDesignDocument | undefined>(
    initialEditingTemplate?.designConfig,
  );

  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [pendingSaveDesign, setPendingSaveDesign] = useState<CardDesignDocument | null>(null);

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

  function launchBlankPreset(surfaceMode: "ivory" | "obsidian" | "navy" | "porcelain", title: string) {
    const starter = createBlankDesignDocument({
      designName: title,
      surfaceMode,
    });
    setActiveDesign(starter);
    setEditingTemplateId(undefined);
    setSavedBaseline(undefined);
    setActivePrompt(undefined);
    setMode("editor");
  }

  function handleOpenInEditor(design: CardDesignDocument, prompt?: string) {
    setActiveDesign(design);
    setActivePrompt(prompt);
    setEditingTemplateId(undefined);
    setSavedBaseline(undefined);
    setMode("editor");
  }

  function handleEditExistingTemplate(tpl: CustomCardTemplate) {
    setActiveDesign(structuredClone(tpl.designConfig));
    setEditingTemplateId(tpl.id);
    setSavedBaseline(structuredClone(tpl.designConfig));
    setActivePrompt(tpl.sourcePrompt);
    setMode("editor");
  }

  async function handleSaveExisting(nextDesign: CardDesignDocument) {
    if (!editingTemplateId) return;
    const res = await services.customStudio.updateCustomTemplate(editingTemplateId, {
      designConfig: nextDesign,
    });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to save template updates.");
      return;
    }
    setTemplates((prev) => prev.map((t) => (t.id === res.data!.id ? res.data! : t)));
    setSavedBaseline(structuredClone(res.data.designConfig));
    toast.success(`Saved v${res.data.version} of "${res.data.name}".`);
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Studio Workspace Header */}
      <div className="rounded-2xl border border-[#E2D6C3] bg-gradient-to-br from-[#F7F4ED] via-[#FAF7F0] to-[#EFE4D0] p-5 shadow-xs sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B18A4A]">
              Business Smart Card Studio
            </p>
            <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#101F3C] sm:text-3xl">
              AI Custom Card Studio
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#737373] sm:text-sm">
              Generate custom front &amp; reverse card architecture from natural language, refine every element visually with live 3D materials, and save reusable templates for yourself or your organization.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" className="border-[#C69A43] bg-white text-[#101F3C]">
              <Link href="/dashboard/custom-studio/templates">
                <BookmarkCheck className="size-4 text-[#C69A43]" />
                My Templates ({templates.length})
              </Link>
            </Button>
          </div>
        </div>

        {/* Three Primary Creation Mode Cards */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setMode("ai")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
              mode === "ai"
                ? "border-[#101F3C] bg-[#101F3C] text-white shadow-md"
                : "border-[#E2D6C3] bg-white text-[#101F3C] hover:border-[#C69A43]"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <Sparkles className={`size-5 ${mode === "ai" ? "text-[#E5CB91]" : "text-[#C69A43]"}`} />
              <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
                Option A
              </span>
            </div>
            <p className="mt-2.5 font-serif text-base font-semibold">Generate with AI</p>
            <p className={`mt-0.5 text-xs ${mode === "ai" ? "text-slate-300" : "text-muted-foreground"}`}>
              Describe colors, material, foil &amp; profession in plain language.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("blank")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
              mode === "blank" || mode === "editor"
                ? "border-[#101F3C] bg-[#101F3C] text-white shadow-md"
                : "border-[#E2D6C3] bg-white text-[#101F3C] hover:border-[#C69A43]"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <PenTool className={`size-5 ${mode === "blank" || mode === "editor" ? "text-[#E5CB91]" : "text-[#C69A43]"}`} />
              <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
                Option B
              </span>
            </div>
            <p className="mt-2.5 font-serif text-base font-semibold">Start from Blank</p>
            <p className={`mt-0.5 text-xs ${mode === "blank" || mode === "editor" ? "text-slate-300" : "text-muted-foreground"}`}>
              Visual front/back canvas editor with drag, layers &amp; 3D inspection.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("library")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
              mode === "library"
                ? "border-[#101F3C] bg-[#101F3C] text-white shadow-md"
                : "border-[#E2D6C3] bg-white text-[#101F3C] hover:border-[#C69A43]"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <BookmarkCheck className={`size-5 ${mode === "library" ? "text-[#E5CB91]" : "text-[#C69A43]"}`} />
              <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
                Option C
              </span>
            </div>
            <p className="mt-2.5 font-serif text-base font-semibold">My Custom Templates</p>
            <p className={`mt-0.5 text-xs ${mode === "library" ? "text-slate-300" : "text-muted-foreground"}`}>
              Edit, duplicate, or apply saved templates to new cards ({templates.length}).
            </p>
          </button>
        </div>
      </div>

      {/* Mode Content */}
      <motion.div
        key={mode}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {mode === "ai" && (
          <AIGeneratorPanel
            aiStatus={initialAIStatus}
            onStartFromBlank={() => setMode("blank")}
            onOpenEditor={handleOpenInEditor}
            onOpenSaveTemplate={(design, prompt) => {
              setPendingSaveDesign(design);
              setActivePrompt(prompt);
              setSaveDialogOpen(true);
            }}
          />
        )}

        {mode === "blank" && (
          <div className="rounded-2xl border border-[#E2D6C3] bg-white p-6 shadow-xs">
            <h2 className="font-serif text-xl font-semibold text-[#101F3C]">
              Choose a Physical Card Stock Starter
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Every starter creates a clean declarative front and reverse blueprint you can customize pixel-by-pixel.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  {
                    mode: "obsidian" as const,
                    title: "Matte Black & 24K Gold",
                    desc: "Obsidian #101114 soft-touch with metallic champagne gold edge.",
                    swatch: "linear-gradient(135deg, #191A1E, #08090C)",
                    border: "#C6A15A",
                  },
                  {
                    mode: "ivory" as const,
                    title: "Champagne Silk Cotton",
                    desc: "Warm ivory #F2E7D4 cotton stock with antique bronze gilt border.",
                    swatch: "linear-gradient(135deg, #FAF7F0, #F2E7D4)",
                    border: "#C6A46A",
                  },
                  {
                    mode: "navy" as const,
                    title: "Midnight Corporate Navy",
                    desc: "Deep navy brushed alloy stock with silver bevel perimeter.",
                    swatch: "linear-gradient(135deg, #182B4E, #0F1C36)",
                    border: "#3B5998",
                  },
                  {
                    mode: "porcelain" as const,
                    title: "Archival Pearl Minimal",
                    desc: "Crisp porcelain #FAF8F4 paper with midnight navy typography.",
                    swatch: "linear-gradient(135deg, #FFFFFF, #EAE2D5)",
                    border: "#101F3C",
                  },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.mode}
                  type="button"
                  onClick={() => launchBlankPreset(preset.mode, preset.title)}
                  className="flex flex-col rounded-xl border border-[#E2D6C3] bg-[#FAF7F0] p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#C69A43] hover:shadow-sm"
                >
                  <div
                    className="mb-3 h-20 w-full rounded-lg border"
                    style={{ background: preset.swatch, borderColor: preset.border }}
                  />
                  <p className="font-serif text-base font-semibold text-[#101F3C]">{preset.title}</p>
                  <p className="mt-1 flex-1 text-xs text-muted-foreground">{preset.desc}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#101F3C]">
                    Open Visual Editor <ArrowRight className="size-3.5 text-[#C69A43]" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "editor" && (
          <VisualStudioEditor
            key={`${editingTemplateId ?? "draft"}-${activeDesign.designName}`}
            initialDesign={activeDesign}
            savedBaseline={savedBaseline}
            editingTemplateId={editingTemplateId}
            onSaveExistingTemplate={handleSaveExisting}
            onOpenSaveAsTemplate={(design) => {
              setPendingSaveDesign(design);
              setSaveDialogOpen(true);
            }}
          />
        )}

        {mode === "library" && (
          <CustomTemplatesLibraryClient
            initialTemplates={templates}
            writableOrganizations={writableOrganizations}
            onEditTemplate={handleEditExistingTemplate}
            embedded
          />
        )}
      </motion.div>

      <SaveCustomTemplateDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        design={pendingSaveDesign ?? activeDesign}
        sourcePrompt={activePrompt}
        writableOrganizations={writableOrganizations}
        onSaved={(saved) => {
          setTemplates((prev) => [saved, ...prev]);
          setEditingTemplateId(saved.id);
          setSavedBaseline(structuredClone(saved.designConfig));
        }}
      />
    </div>
  );
}
