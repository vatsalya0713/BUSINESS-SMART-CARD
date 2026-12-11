"use client";

import { useState } from "react";
import {
  LuCircleCheck as CheckCircle2,
  LuLoaderCircle as Loader2,
  LuPalette as Palette,
  LuRefreshCw as RefreshCw,
  LuSlidersHorizontal as Sliders,
  LuSparkles as Sparkles,
  LuTriangleAlert as AlertTriangle,
  LuWandSparkles as WandSparkles,
} from "react-icons/lu";
import { toast } from "sonner";

import { uploadCardAssetAction } from "@/app/actions/media.actions";
import {
  createAIVariationAction,
  generateAIDesignAction,
} from "@/app/actions/custom-studio.actions";
import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PHYSICAL_FINISH_OPTIONS, PHYSICAL_MATERIAL_OPTIONS } from "@/features/card-3d/materials";
import type {
  AIDesignPreferencesInput,
  AIGeneratedDesignPayload,
  AIGenerationStatus,
  CardDesignDocument,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  StudioBackLayoutPreset,
  StudioFrontLayoutPreset,
} from "@/types";

import { CustomDesignFaceRenderer } from "./custom-design-face-renderer";

const PROMPT_TEMPLATES = [
  {
    label: "Luxury Agency Black & Gold",
    prompt:
      "Create an ultra-premium black matte business card with 24K gold foil, elegant geometric logo, rounded corners, embossed typography and a minimal contact layout for a luxury digital marketing agency.",
  },
  {
    label: "Champagne Ivory Couture",
    prompt:
      "Design a warm champagne ivory silk-cotton business card with antique bronze borders, Cormorant serif typography, silk wave accent and refined monogram for a bespoke couture atelier.",
  },
  {
    label: "Corporate Midnight Executive",
    prompt:
      "Design a midnight navy brushed alloy corporate executive card with crisp white serif typography, champagne-gold hairline divider, and balanced QR reverse contact matrix.",
  },
  {
    label: "Clinical Cardiology Practice",
    prompt:
      "Create an archival pearl white healthcare specialist card with emerald teal accents, refined medical emblem, clean readable sans-serif details, and appointment QR reverse.",
  },
];

export function AIGeneratorPanel({
  aiStatus,
  onStartFromBlank,
  onOpenEditor,
  onOpenSaveTemplate,
}: {
  aiStatus: AIGenerationStatus;
  onStartFromBlank: () => void;
  onOpenEditor: (design: CardDesignDocument, prompt?: string) => void;
  onOpenSaveTemplate: (design: CardDesignDocument, prompt?: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [industry, setIndustry] = useState("");
  const [style, setStyle] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#C6A15A");
  const [useCustomColor, setUseCustomColor] = useState(false);
  const [material, setMaterial] = useState<PhysicalCardMaterialPreset | "auto">("auto");
  const [finish, setFinish] = useState<PhysicalCardFinish | "auto">("auto");
  const [frontLayout, setFrontLayout] = useState<StudioFrontLayoutPreset | "auto">("auto");
  const [backLayout, setBackLayout] = useState<StudioBackLayoutPreset | "auto">("auto");
  const [logoUrl, setLogoUrl] = useState("");
  const [referenceImageUrl, setReferenceImageUrl] = useState("");

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<AIGeneratedDesignPayload | null>(null);
  const [variationHistory, setVariationHistory] = useState<AIGeneratedDesignPayload[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function buildPreferences(): AIDesignPreferencesInput {
    return {
      ...(industry.trim() ? { industry: industry.trim() } : {}),
      ...(style.trim() ? { style: style.trim() } : {}),
      ...(useCustomColor ? { primaryColor } : {}),
      ...(material !== "auto" ? { material } : {}),
      ...(finish !== "auto" ? { finish } : {}),
      ...(frontLayout !== "auto" ? { frontLayout } : {}),
      ...(backLayout !== "auto" ? { backLayout } : {}),
      ...(logoUrl.trim() ? { logoUrl: logoUrl.trim() } : {}),
      ...(referenceImageUrl.trim() ? { referenceImageUrl: referenceImageUrl.trim() } : {}),
    };
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (prompt.trim().length < 8) {
      toast.error("Describe your desired card style (at least 8 characters).");
      return;
    }
    setErrorMsg(null);
    setGenerating(true);
    try {
      const res = await generateAIDesignAction({
        prompt: prompt.trim(),
        preferences: buildPreferences(),
      });
      if (!res.ok || !res.data) {
        const message = res.error ?? "AI generation could not be completed.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }
      setResult(res.data);
      setVariationHistory((prev) => [res.data!, ...prev]);
      toast.success(`Generated "${res.data.design.designName}".`);
    } finally {
      setGenerating(false);
    }
  }

  async function handleCreateVariation() {
    if (!result) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      const res = await createAIVariationAction({
        baseDesign: result.design,
      });
      if (!res.ok || !res.data) {
        const message = res.error ?? "Could not create variation.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }
      // Keep previous design in variationHistory without overwriting
      setResult(res.data);
      setVariationHistory((prev) => [res.data!, ...prev]);
      toast.success(`Created variation: "${res.data.design.designName}".`);
    } finally {
      setGenerating(false);
    }
  }

  async function uploadAsset(
    file: File,
    target: "logo" | "reference",
  ): Promise<{ url?: string; error?: string }> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", target === "logo" ? "logo" : "cover");
    const res = await uploadCardAssetAction(fd);
    if (!res.ok || !res.data) {
      return { error: res.error ?? "Asset upload failed." };
    }
    if (target === "logo") {
      setLogoUrl(res.data.signedUrl);
    } else {
      setReferenceImageUrl(res.data.signedUrl);
    }
    return { url: res.data.signedUrl };
  }

  return (
    <div className="space-y-6">
      {/* Server AI Provider Status Banner — Honest availability check */}
      {aiStatus.configured ? (
        <Alert className="border-emerald-600/35 bg-emerald-50/70 text-emerald-950">
          <CheckCircle2 className="size-4 text-emerald-700" />
          <AlertTitle className="text-xs font-semibold uppercase tracking-wider">
            AI Engine Connected
          </AlertTitle>
          <AlertDescription className="text-xs">{aiStatus.message}</AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-[#C69A43]/60 bg-[#FFF9EC] text-[#382719]">
          <AlertTriangle className="size-4 text-[#B18A4A]" />
          <AlertTitle className="text-xs font-semibold uppercase tracking-wider">
            Server AI Key Required For Prompt Generation
          </AlertTitle>
          <AlertDescription className="mt-1 flex flex-col gap-2 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span>{aiStatus.message}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onStartFromBlank}
              className="shrink-0 border-[#C69A43] bg-white text-[#101F3C] hover:bg-[#FAF7F0]"
            >
              Open Visual Editor
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Step 1 & Step 2: Prompt + Preferences */}
        <form
          onSubmit={handleGenerate}
          className="space-y-5 rounded-2xl border border-[#E2D6C3] bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="studio-ai-prompt" className="text-sm font-semibold text-[#101F3C]">
                1. Design Prompt
              </Label>
              <span className="text-[11px] text-muted-foreground">{prompt.length} / 1500</span>
            </div>
            <Textarea
              id="studio-ai-prompt"
              rows={4}
              maxLength={1500}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your dream business card... e.g. Create an ultra-premium black matte business card with 24K gold foil, geometric logo, rounded corners, and a minimal contact layout."
              className="resize-y border-[#E2D6C3] bg-[#FFFCF7] text-sm focus-visible:ring-[#C69A43]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PROMPT_TEMPLATES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPrompt(sample.prompt)}
                  className="rounded-full border border-[#E2D6C3] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-medium text-[#382719] transition-colors hover:border-[#C69A43] hover:bg-[#F2E7D4]"
                >
                  + {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-[#EAE2D5] pt-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#101F3C]">
              <Sliders className="size-4 text-[#C69A43]" />
              <span>2. Design Preferences (Optional)</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pref-industry" className="text-xs">Industry</Label>
                <Input
                  id="pref-industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="Luxury Agency, Real Estate, Medical..."
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pref-style" className="text-xs">Visual Style</Label>
                <Input
                  id="pref-style"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  placeholder="Editorial, Minimalist, Executive..."
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Card Material</Label>
                <Select
                  value={material}
                  onValueChange={(v) => setMaterial(v as PhysicalCardMaterialPreset | "auto")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">AI Chooses Best Material</SelectItem>
                    {PHYSICAL_MATERIAL_OPTIONS.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Physical Finish</Label>
                <Select
                  value={finish}
                  onValueChange={(v) => setFinish(v as PhysicalCardFinish | "auto")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">AI Chooses Best Finish</SelectItem>
                    {PHYSICAL_FINISH_OPTIONS.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Front Layout Hint</Label>
                <Select
                  value={frontLayout}
                  onValueChange={(v) => setFrontLayout(v as StudioFrontLayoutPreset | "auto")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto Layout</SelectItem>
                    <SelectItem value="executive-minimal">Executive Minimal</SelectItem>
                    <SelectItem value="editorial-split">Editorial Split</SelectItem>
                    <SelectItem value="centered-monogram">Centered Monogram</SelectItem>
                    <SelectItem value="signature-stripe">Signature Stripe</SelectItem>
                    <SelectItem value="modern-diagonal">Modern Diagonal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Reverse Layout Hint</Label>
                <Select
                  value={backLayout}
                  onValueChange={(v) => setBackLayout(v as StudioBackLayoutPreset | "auto")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto Reverse</SelectItem>
                    <SelectItem value="contact-qr">Contact + QR</SelectItem>
                    <SelectItem value="minimal-qr">Minimal QR Plate</SelectItem>
                    <SelectItem value="split-luxury">Split Luxury</SelectItem>
                    <SelectItem value="centered-seal">Centered Crest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Primary Foil / Accent Color</Label>
                <button
                  type="button"
                  onClick={() => setUseCustomColor((v) => !v)}
                  className="text-[11px] font-medium text-[#101F3C] underline"
                >
                  {useCustomColor ? "Let AI choose" : "Specify hex"}
                </button>
              </div>
              {useCustomColor && (
                <ColorPicker
                  label="Custom Color"
                  value={primaryColor}
                  onChange={setPrimaryColor}
                />
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FileUploader
                label="Brand Logo (optional)"
                accept="image/png,image/jpeg,image/webp"
                value={logoUrl}
                onChange={(url) => setLogoUrl(url ?? "")}
                onUploadFile={(file) => uploadAsset(file, "logo")}
                description="PNG, JPG, or WebP"
              />
              <FileUploader
                label="Reference Image (optional)"
                accept="image/png,image/jpeg,image/webp"
                value={referenceImageUrl}
                onChange={(url) => setReferenceImageUrl(url ?? "")}
                onUploadFile={(file) => uploadAsset(file, "reference")}
                description="Visual input only"
              />
            </div>
          </div>

          {errorMsg && (
            <Alert variant="destructive">
              <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="submit"
              disabled={generating || !aiStatus.configured}
              className="flex-1 bg-[#101F3C] text-white hover:bg-[#192F59]"
            >
              {generating ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Generating Structured Card Design...
                </>
              ) : (
                <>
                  <WandSparkles className="size-4 text-[#E5CB91]" /> Generate with AI
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onStartFromBlank}>
              Start from Blank
            </Button>
          </div>
        </form>

        {/* Step 4: Live Generated Result Stage */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2D6C3] bg-[#FAF7F0] p-5 shadow-xs sm:p-6">
          {!result ? (
            <div className="my-auto flex flex-col items-center py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-[#C6A46A]/55 bg-white shadow-xs">
                <Sparkles className="size-5 text-[#C69A43]" />
              </div>
              <h3 className="mt-4 font-serif text-xl font-semibold text-[#101F3C]">
                AI Design Studio Preview
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#737373]">
                Your generated front and reverse physical card blueprints will appear here with typography, material finishes, and direct 3D editor handoff.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2D6C3] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-lg font-semibold text-[#101F3C]">
                      {result.design.designName}
                    </h3>
                    <Badge variant="outline" className="capitalize">
                      {result.design.category}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{result.design.description}</p>
                </div>
                <span className="rounded-full bg-[#101F3C] px-2.5 py-0.5 text-[10px] font-medium text-[#E5CB91]">
                  {result.provider} · {result.model}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Front Design
                  </span>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-xl border border-[#C6A46A]/55 shadow-md">
                    <CustomDesignFaceRenderer design={result.design} side="front" compactPreview />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Reverse Design
                  </span>
                  <div className="aspect-[1.75/1] w-full overflow-hidden rounded-xl border border-[#C6A46A]/55 shadow-md">
                    <CustomDesignFaceRenderer design={result.design} side="back" compactPreview />
                  </div>
                </div>
              </div>

              <div className="grid gap-2 rounded-xl border border-[#E2D6C3] bg-white p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground">Palette</span>
                  <div className="mt-1 flex items-center gap-1.5">
                    {[
                      result.design.front.background,
                      result.design.theme.primary,
                      result.design.theme.accent,
                      result.design.theme.text,
                    ].map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        title={hex}
                        className="size-4 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground">Typography</span>
                  <p className="mt-0.5 font-medium capitalize text-[#101F3C]">
                    {result.design.typography.heading} / {result.design.typography.body}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground">3D Stock</span>
                  <p className="mt-0.5 font-medium capitalize text-[#101F3C]">
                    {result.design.material.surface} · {result.design.material.finish}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="bg-[#101F3C] text-white hover:bg-[#192F59]"
                  onClick={() => onOpenEditor(result.design, prompt)}
                >
                  <Palette className="size-3.5 text-[#E5CB91]" /> Edit in Visual Studio
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-[#C69A43] text-[#101F3C]"
                  onClick={() => onOpenSaveTemplate(result.design, prompt)}
                >
                  Save as My Template
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={generating}
                  onClick={handleCreateVariation}
                >
                  <Sparkles className="size-3.5" /> Create Variation
                </Button>
                <Button type="submit" size="sm" variant="ghost" disabled={generating} onClick={handleGenerate}>
                  <RefreshCw className="size-3.5" /> Regenerate
                </Button>
              </div>

              {variationHistory.length > 1 && (
                <div className="border-t border-[#E2D6C3] pt-3">
                  <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                    Session Variations ({variationHistory.length} kept intact)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {variationHistory.map((item, idx) => (
                      <button
                        key={`${item.generatedAt}-${idx}`}
                        type="button"
                        onClick={() => setResult(item)}
                        className={`rounded-md border px-2 py-1 text-[11px] ${
                          result.generatedAt === item.generatedAt
                            ? "border-[#101F3C] bg-[#101F3C] text-white"
                            : "border-[#E2D6C3] bg-white text-[#101F3C]"
                        }`}
                      >
                        v{variationHistory.length - idx}: {item.design.designName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
