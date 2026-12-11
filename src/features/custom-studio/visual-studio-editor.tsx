"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  LuArrowDown as ArrowDown,
  LuArrowUp as ArrowUp,
  LuBookmarkPlus as BookmarkPlus,
  LuBox as Box,
  LuCopy as Copy,
  LuEye as Eye,
  LuEyeOff as EyeOff,
  LuLayers as Layers,
  LuLock as Lock,
  LuMonitor as Monitor,
  LuPalette as Palette,
  LuPlus as Plus,
  LuRedo2 as Redo2,
  LuRotateCcw as RotateCcw,
  LuSave as Save,
  LuSlidersHorizontal as Sliders,
  LuSmartphone as Smartphone,
  LuTrash2 as Trash2,
  LuUndo2 as Undo2,
  LuLockOpen as Unlock,
  LuZoomIn as ZoomIn,
  LuZoomOut as ZoomOut,
} from "react-icons/lu";
import { toast } from "sonner";

import { uploadCardAssetAction } from "@/app/actions/media.actions";
import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TEMPLATE_FONTS, type TemplateFontKey } from "@/config/template-fonts";
import { PHYSICAL_FINISH_OPTIONS, PHYSICAL_MATERIAL_OPTIONS } from "@/features/card-3d/materials";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { createBlankDesignDocument, designDocumentToThemeOverrides } from "@/lib/custom-studio/defaults";
import { cn } from "@/lib/utils";
import type {
  BusinessCard,
  CardDesignDataBinding,
  CardDesignDocument,
  CardDesignElement,
  CardDesignElementType,
  CardDesignShapeKind,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  StudioEdgeStyle,
} from "@/types";

import { CustomDesignFaceRenderer } from "./custom-design-face-renderer";

const LazyPhysicalCard3D = dynamic(
  () => import("@/features/card-3d/physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto aspect-[1.75/1] w-full max-w-[440px] animate-pulse rounded-[18px] border bg-muted/60" />
    ),
  },
);

const ELEMENT_PALETTE: {
  type: CardDesignElementType;
  label: string;
  defaultBinding?: CardDesignDataBinding;
  defaultLabel?: string;
  width: number;
  height: number;
}[] = [
  { type: "heading", label: "Heading / Name", defaultBinding: "fullName", defaultLabel: "Full Name", width: 55, height: 14 },
  { type: "subheading", label: "Subheading / Brand", defaultBinding: "companyName", defaultLabel: "Studio Name", width: 50, height: 10 },
  { type: "text", label: "Text / Role", defaultBinding: "designation", defaultLabel: "Role or Tagline", width: 55, height: 10 },
  { type: "company_logo", label: "Company Logo", defaultBinding: "logo", width: 12, height: 19 },
  { type: "profile_image", label: "Profile Photo", defaultBinding: "photo", width: 15, height: 25 },
  { type: "monogram", label: "Monogram Seal", defaultBinding: "photo", width: 15, height: 25 },
  { type: "shape", label: "Shape / Frame", width: 28, height: 28 },
  { type: "divider", label: "Divider Line", width: 64, height: 1 },
  { type: "qr_code", label: "QR Code", defaultBinding: "qr", width: 22, height: 38 },
  { type: "phone", label: "Phone", defaultBinding: "phone", defaultLabel: "+91 98000 00000", width: 46, height: 9 },
  { type: "whatsapp", label: "WhatsApp", defaultBinding: "whatsapp", defaultLabel: "WhatsApp", width: 46, height: 9 },
  { type: "email", label: "Email", defaultBinding: "email", defaultLabel: "hello@brand.in", width: 50, height: 9 },
  { type: "website", label: "Website", defaultBinding: "website", defaultLabel: "brand.in", width: 46, height: 9 },
  { type: "address", label: "Address", defaultBinding: "address", defaultLabel: "City, India", width: 46, height: 9 },
  { type: "social_icons", label: "Social Icons", defaultBinding: "socials", width: 40, height: 12 },
  { type: "custom_link", label: "Custom Link", defaultLabel: "Book Consultation", width: 42, height: 9 },
];

const BINDING_OPTIONS: { value: "none" | CardDesignDataBinding; label: string }[] = [
  { value: "none", label: "Static Custom Text" },
  { value: "fullName", label: "Owner Full Name" },
  { value: "designation", label: "Designation / Title" },
  { value: "companyName", label: "Company Name" },
  { value: "tagline", label: "Brand Tagline" },
  { value: "slug", label: "Card Public Slug" },
  { value: "phone", label: "Phone Number" },
  { value: "whatsapp", label: "WhatsApp Number" },
  { value: "email", label: "Email Address" },
  { value: "website", label: "Website URL" },
  { value: "address", label: "Business Address" },
  { value: "logo", label: "Uploaded Brand Logo" },
  { value: "photo", label: "Uploaded Profile Photo" },
  { value: "qr", label: "Dynamic Card QR" },
  { value: "socials", label: "Dynamic Social Icons" },
];

const MAX_HISTORY_STEPS = 40;

export function VisualStudioEditor({
  initialDesign,
  savedBaseline,
  editingTemplateId,
  onSaveExistingTemplate,
  onOpenSaveAsTemplate,
}: {
  initialDesign: CardDesignDocument;
  savedBaseline?: CardDesignDocument;
  editingTemplateId?: string;
  onSaveExistingTemplate?: (design: CardDesignDocument) => Promise<void>;
  onOpenSaveAsTemplate: (design: CardDesignDocument) => void;
}) {
  const [history, setHistory] = useState<{
    past: CardDesignDocument[];
    present: CardDesignDocument;
    future: CardDesignDocument[];
  }>({
    past: [],
    present: structuredClone(initialDesign),
    future: [],
  });

  const [activeSide, setActiveSide] = useState<"front" | "back">("front");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDesign.front.elements[0]?.id ?? null,
  );
  const [viewMode, setViewMode] = useState<"canvas" | "desktop" | "mobile" | "3d">("canvas");
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [leftTab, setLeftTab] = useState<"elements" | "theme" | "layers">("elements");
  const [mobileSheet, setMobileSheet] = useState<"none" | "elements" | "theme" | "layers" | "props">("none");
  const [snapGuide, setSnapGuide] = useState<{ x?: number; y?: number }>({});
  const [savingUpdate, setSavingUpdate] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const nextElementSeqRef = useRef(1);
  const nextElementId = (prefix = "el") => {
    const seq = nextElementSeqRef.current;
    nextElementSeqRef.current += 1;
    return `${prefix}_${seq}`;
  };
  const dragSessionRef = useRef<{
    mode: "move" | "resize";
    elementId: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
  } | null>(null);

  const design = history.present;
  const activeSideCfg = activeSide === "front" ? design.front : design.back;
  const selectedElement = useMemo(
    () => activeSideCfg.elements.find((e) => e.id === selectedId) ?? null,
    [activeSideCfg.elements, selectedId],
  );

  const commitDesign = useCallback(
    (updater: (prev: CardDesignDocument) => CardDesignDocument, recordHistory = true) => {
      setHistory((prev) => {
        const next = updater(prev.present);
        if (!recordHistory) {
          return { ...prev, present: next };
        }
        return {
          past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), prev.present],
          present: next,
          future: [],
        };
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1]!;
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const [next, ...rest] = prev.future;
      return {
        past: [...prev.past, prev.present],
        present: next!,
        future: rest,
      };
    });
  }, []);

  function switchSide(nextSide: "front" | "back") {
    setActiveSide(nextSide);
    const firstEl = nextSide === "front" ? design.front.elements[0] : design.back.elements[0];
    setSelectedId(firstEl?.id ?? null);
  }

  function updateSideElements(
    side: "front" | "back",
    fn: (els: CardDesignElement[]) => CardDesignElement[],
    recordHistory = true,
  ) {
    commitDesign(
      (prev) => ({
        ...prev,
        [side]: {
          ...prev[side],
          elements: fn(prev[side].elements),
        },
      }),
      recordHistory,
    );
  }

  function updateSelectedElement(patch: Partial<CardDesignElement>, stylePatch?: Partial<CardDesignElement["style"]>) {
    if (!selectedElement) return;
    updateSideElements(activeSide, (els) =>
      els.map((el) =>
        el.id === selectedElement.id
          ? {
              ...el,
              ...patch,
              style: stylePatch ? { ...el.style, ...stylePatch } : el.style,
            }
          : el,
      ),
    );
  }

  function handleAddElement(preset: (typeof ELEMENT_PALETTE)[number]) {
    if (activeSideCfg.elements.length >= 18) {
      toast.error("Maximum of 18 elements per side reached.");
      return;
    }
    const newEl: CardDesignElement = {
      id: nextElementId("el_custom"),
      type: preset.type,
      label: preset.defaultLabel,
      binding: preset.defaultBinding,
      x: 16,
      y: 26,
      width: preset.width,
      height: preset.height,
      rotation: 0,
      opacity: 1,
      zIndex: Math.min(48, activeSideCfg.elements.length + 4),
      visible: true,
      style: {
        color: preset.type === "subheading" || preset.type === "shape" ? design.theme.primary : design.theme.text,
        backgroundColor: preset.type === "qr_code" ? "#FFFFFF" : preset.type === "divider" ? design.theme.border : "transparent",
        borderColor: design.theme.border,
        borderWidth: preset.type === "shape" || preset.type === "qr_code" ? 1 : 0,
        borderRadius: preset.type === "monogram" || preset.type === "profile_image" ? 999 : 8,
        fontSize: preset.type === "heading" ? 20 : preset.type === "subheading" ? 11 : 12,
        fontWeight: preset.type === "heading" ? 600 : 500,
        fontFamily: preset.type === "heading" || preset.type === "subheading" ? "heading" : "body",
        shapeKind: preset.type === "shape" ? "rectangle" : undefined,
      },
    };
    updateSideElements(activeSide, (els) => [...els, newEl]);
    setSelectedId(newEl.id);
    setMobileSheet("none");
  }

  function handleDuplicateElement(targetId: string) {
    if (activeSideCfg.elements.length >= 18) {
      toast.error("Maximum of 18 elements per side reached.");
      return;
    }
    const src = activeSideCfg.elements.find((e) => e.id === targetId);
    if (!src) return;
    const copy: CardDesignElement = {
      ...structuredClone(src),
      id: nextElementId("el_copy"),
      x: Math.min(84, src.x + 4),
      y: Math.min(84, src.y + 4),
      zIndex: Math.min(50, src.zIndex + 1),
    };
    updateSideElements(activeSide, (els) => [...els, copy]);
    setSelectedId(copy.id);
  }

  function handleDeleteElement(targetId: string) {
    updateSideElements(activeSide, (els) => els.filter((e) => e.id !== targetId));
    if (selectedId === targetId) setSelectedId(null);
  }

  function handleResetCurrentSide() {
    const fresh = createBlankDesignDocument({
      designName: design.designName,
      category: design.category,
    });
    commitDesign((prev) => ({
      ...prev,
      [activeSide]: activeSide === "front" ? fresh.front : fresh.back,
    }));
    toast.success(`Reset ${activeSide} side to starter layout.`);
  }

  function handleRestoreSaved() {
    if (!savedBaseline) return;
    commitDesign(() => structuredClone(savedBaseline));
    toast.success("Restored last saved template state.");
  }

  function startPointerMove(e: React.PointerEvent<HTMLDivElement>, el: CardDesignElement) {
    if (el.locked) {
      setSelectedId(el.id);
      return;
    }
    setSelectedId(el.id);
    dragSessionRef.current = {
      mode: "move",
      elementId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: el.x,
      startY: el.y,
      startW: el.width,
      startH: el.height,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function startPointerResize(e: React.PointerEvent<HTMLButtonElement>, el: CardDesignElement) {
    e.stopPropagation();
    if (el.locked) return;
    setSelectedId(el.id);
    dragSessionRef.current = {
      mode: "resize",
      elementId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: el.x,
      startY: el.y,
      startW: el.width,
      startH: el.height,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const session = dragSessionRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!session || !rect || rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - session.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - session.startClientY) / rect.height) * 100;

    if (session.mode === "move") {
      let nextX = Math.max(0, Math.min(92, Math.round((session.startX + dxPct) * 10) / 10));
      let nextY = Math.max(0, Math.min(92, Math.round((session.startY + dyPct) * 10) / 10));
      const guide: { x?: number; y?: number } = {};
      const centerX = nextX + session.startW / 2;
      const centerY = nextY + session.startH / 2;
      if (Math.abs(centerX - 50) < 2) {
        nextX = Math.max(0, Math.round((50 - session.startW / 2) * 10) / 10);
        guide.x = 50;
      }
      if (Math.abs(centerY - 50) < 2) {
        nextY = Math.max(0, Math.round((50 - session.startH / 2) * 10) / 10);
        guide.y = 50;
      }
      setSnapGuide(guide);
      updateSideElements(
        activeSide,
        (els) => els.map((el) => (el.id === session.elementId ? { ...el, x: nextX, y: nextY } : el)),
        false,
      );
    } else {
      const nextW = Math.max(4, Math.min(100, Math.round((session.startW + dxPct) * 10) / 10));
      const nextH = Math.max(2, Math.min(100, Math.round((session.startH + dyPct) * 10) / 10));
      updateSideElements(
        activeSide,
        (els) => els.map((el) => (el.id === session.elementId ? { ...el, width: nextW, height: nextH } : el)),
        false,
      );
    }
  }

  function handleCanvasPointerUp() {
    if (!dragSessionRef.current) return;
    dragSessionRef.current = null;
    setSnapGuide({});
  }

  async function uploadElementImage(file: File): Promise<{ url?: string; error?: string }> {
    if (!selectedElement) return { error: "No element selected." };
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", selectedElement.type === "company_logo" ? "logo" : "avatar");
    const res = await uploadCardAssetAction(fd);
    if (!res.ok || !res.data) {
      return { error: res.error ?? "Upload failed." };
    }
    updateSelectedElement({ assetUrl: res.data.signedUrl });
    return { url: res.data.signedUrl };
  }

  // Live BusinessCard adapter so BusinessCardRenderer and PhysicalBusinessCard3D preview this exact custom design
  const previewCard: BusinessCard = useMemo(
    () => ({
      id: "studio-preview-card",
      slug: "studio-preview",
      ownerId: "studio-owner",
      name: design.designName,
      templateId: design.baseTemplateId,
      templateVersion: "1.0.0",
      status: "draft",
      visibility: "public",
      accountType: "individual",
      profile: {
        fullName: "Aarav Mehta",
        designation: "Creative Director",
        bio: design.description,
      },
      business: {
        companyName: design.designName,
        category: "agency",
        tagline: design.description,
      },
      contact: {
        phone: "+91 98200 11223",
        whatsapp: "+91 98200 11223",
        email: "studio@businesssmartcard.in",
        website: "https://businesssmartcard.in",
        address: "BKC, Mumbai",
      },
      socials: [
        { platform: "linkedin", url: "https://linkedin.com" },
        { platform: "instagram", url: "https://instagram.com" },
      ],
      sections: [
        { id: "s1", type: "about", visible: true },
        { id: "s2", type: "contact", visible: true },
        { id: "s3", type: "social", visible: true },
      ],
      services: [],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: [],
      theme: designDocumentToThemeOverrides(design),
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [design],
  );

  const elementsPanelContent = (
    <div className="space-y-2.5">
      <p className="text-[11px] font-medium text-muted-foreground">
        Click to add elements onto the <strong>{activeSide.toUpperCase()}</strong> face ({activeSideCfg.elements.length}/18).
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {ELEMENT_PALETTE.map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => handleAddElement(item)}
            className="flex items-center gap-1.5 rounded-lg border border-[#E2D6C3] bg-[#FAF7F0] px-2.5 py-2 text-left text-xs font-medium text-[#101F3C] transition-colors hover:border-[#C69A43] hover:bg-[#F2E7D4]"
          >
            <Plus className="size-3 shrink-0 text-[#B18A4A]" />
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const themePanelContent = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-xs">Design Name</Label>
        <Input
          value={design.designName}
          onChange={(e) => commitDesign((d) => ({ ...d, designName: e.target.value }))}
        />
      </div>

      <ColorPicker
        label={`${activeSide === "front" ? "Front" : "Reverse"} Surface`}
        value={activeSideCfg.background}
        onChange={(hex) =>
          commitDesign((d) => ({
            ...d,
            [activeSide]: { ...d[activeSide], background: hex },
          }))
        }
      />

      <ColorPicker
        label="Primary / Foil Color"
        value={design.theme.primary}
        onChange={(hex) =>
          commitDesign((d) => ({ ...d, theme: { ...d.theme, primary: hex } }))
        }
      />
      <ColorPicker
        label="Border / Accent"
        value={design.theme.border}
        onChange={(hex) =>
          commitDesign((d) => ({ ...d, theme: { ...d.theme, border: hex } }))
        }
      />
      <ColorPicker
        label="Primary Text Color"
        value={design.theme.text}
        onChange={(hex) =>
          commitDesign((d) => ({ ...d, theme: { ...d.theme, text: hex } }))
        }
      />

      <div className="grid grid-cols-2 gap-2 border-t pt-3">
        <div className="space-y-1">
          <Label className="text-xs">Heading Font</Label>
          <Select
            value={design.typography.heading}
            onValueChange={(v) =>
              commitDesign((d) => ({
                ...d,
                typography: { ...d.typography, heading: v as TemplateFontKey },
              }))
            }
          >
            <SelectTrigger className="h-8 text-xs">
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
        <div className="space-y-1">
          <Label className="text-xs">Body Font</Label>
          <Select
            value={design.typography.body}
            onValueChange={(v) =>
              commitDesign((d) => ({
                ...d,
                typography: { ...d.typography, body: v as TemplateFontKey },
              }))
            }
          >
            <SelectTrigger className="h-8 text-xs">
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
      </div>

      <div className="space-y-2 border-t pt-3">
        <Label className="text-xs">3D Physical Material</Label>
        <Select
          value={design.material.surface}
          onValueChange={(v) =>
            commitDesign((d) => ({
              ...d,
              material: { ...d.material, surface: v as PhysicalCardMaterialPreset },
            }))
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHYSICAL_MATERIAL_OPTIONS.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Label className="text-xs">3D Physical Finish</Label>
        <Select
          value={design.material.finish}
          onValueChange={(v) =>
            commitDesign((d) => ({
              ...d,
              material: { ...d.material, finish: v as PhysicalCardFinish },
            }))
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHYSICAL_FINISH_OPTIONS.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Label className="text-xs">3D Edge Detailing</Label>
        <Select
          value={design.material.edge}
          onValueChange={(v) =>
            commitDesign((d) => ({
              ...d,
              material: { ...d.material, edge: v as StudioEdgeStyle },
            }))
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="metallic-gold">Metallic 24K Gold Edge</SelectItem>
            <SelectItem value="bronze-gilt">Antique Bronze Gilt</SelectItem>
            <SelectItem value="silver-bevel">Brushed Silver Bevel</SelectItem>
            <SelectItem value="pearl-edge">Archival Pearl Edge</SelectItem>
            <SelectItem value="matte-edge">Stealth Matte Edge</SelectItem>
          </SelectContent>
        </Select>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <Label className="text-xs">Corner Radius</Label>
            <span className="font-mono text-[11px]">{design.physical.cornerRadius}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={28}
            value={design.physical.cornerRadius}
            onChange={(e) =>
              commitDesign((d) => ({
                ...d,
                physical: { ...d.physical, cornerRadius: Number(e.target.value) },
              }))
            }
            className="w-full accent-[#101F3C]"
          />
        </div>
      </div>
    </div>
  );

  const layersPanelContent = (
    <div className="space-y-1.5">
      {[...activeSideCfg.elements]
        .sort((a, b) => b.zIndex - a.zIndex)
        .map((el) => (
          <div
            key={el.id}
            onClick={() => setSelectedId(el.id)}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
              selectedId === el.id
                ? "border-[#C69A43] bg-[#FAF7F0]"
                : "border-border bg-background",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium capitalize text-[#101F3C]">
                {el.label || el.binding || el.type.replace("_", " ")}
              </p>
              <p className="text-[10px] text-muted-foreground">
                z{el.zIndex} · {el.type}
              </p>
            </div>
            <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={el.visible ? "Hide element" : "Show element"}
                onClick={() =>
                  updateSideElements(activeSide, (els) =>
                    els.map((item) => (item.id === el.id ? { ...item, visible: !item.visible } : item)),
                  )
                }
              >
                {el.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={el.locked ? "Unlock element" : "Lock element"}
                onClick={() =>
                  updateSideElements(activeSide, (els) =>
                    els.map((item) => (item.id === el.id ? { ...item, locked: !item.locked } : item)),
                  )
                }
              >
                {el.locked ? <Lock className="size-3" /> : <Unlock className="size-3" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Bring layer forward"
                onClick={() =>
                  updateSideElements(activeSide, (els) =>
                    els.map((item) =>
                      item.id === el.id ? { ...item, zIndex: Math.min(50, item.zIndex + 1) } : item,
                    ),
                  )
                }
              >
                <ArrowUp className="size-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Send layer backward"
                onClick={() =>
                  updateSideElements(activeSide, (els) =>
                    els.map((item) =>
                      item.id === el.id ? { ...item, zIndex: Math.max(0, item.zIndex - 1) } : item,
                    ),
                  )
                }
              >
                <ArrowDown className="size-3" />
              </Button>
            </div>
          </div>
        ))}
    </div>
  );

  const propertiesPanelContent = !selectedElement ? (
    <div className="py-8 text-center text-xs text-muted-foreground">
      Select any element on the <strong>{activeSide}</strong> canvas to edit its position, dimensions, typography, colors, or data binding.
    </div>
  ) : (
    <div className="space-y-3.5 text-xs">
      <div className="flex items-center justify-between border-b pb-2">
        <span className="font-semibold capitalize text-[#101F3C]">
          {selectedElement.type.replace("_", " ")} Properties
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Duplicate selected element"
            onClick={() => handleDuplicateElement(selectedElement.id)}
          >
            <Copy className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Delete selected element"
            onClick={() => handleDeleteElement(selectedElement.id)}
          >
            <Trash2 className="size-3.5 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Dynamic Field Binding</Label>
        <Select
          value={selectedElement.binding ?? "none"}
          onValueChange={(v) =>
            updateSelectedElement({
              binding: v === "none" ? undefined : (v as CardDesignDataBinding),
            })
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BINDING_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(selectedElement.type === "heading" ||
        selectedElement.type === "subheading" ||
        selectedElement.type === "text" ||
        selectedElement.type === "custom_link" ||
        selectedElement.type === "phone" ||
        selectedElement.type === "whatsapp" ||
        selectedElement.type === "email" ||
        selectedElement.type === "website" ||
        selectedElement.type === "address" ||
        selectedElement.type === "slug_badge") && (
        <div className="space-y-1.5">
          <Label className="text-xs">Fallback / Label Text</Label>
          <Input
            value={selectedElement.label ?? ""}
            onChange={(e) => updateSelectedElement({ label: e.target.value })}
          />
        </div>
      )}

      {selectedElement.type === "custom_link" && (
        <div className="space-y-1.5">
          <Label className="text-xs">Destination URL</Label>
          <Input
            value={selectedElement.href ?? ""}
            placeholder="https://..."
            onChange={(e) => updateSelectedElement({ href: e.target.value })}
          />
        </div>
      )}

      {(selectedElement.type === "company_logo" || selectedElement.type === "profile_image") && (
        <FileUploader
          label="Element Image (PNG/JPG/WebP)"
          accept="image/png,image/jpeg,image/webp"
          value={selectedElement.assetUrl ?? ""}
          onChange={(url) => updateSelectedElement({ assetUrl: url })}
          onUploadFile={uploadElementImage}
        />
      )}

      {selectedElement.type === "shape" && (
        <div className="space-y-1.5">
          <Label className="text-xs">Shape Form</Label>
          <Select
            value={selectedElement.style.shapeKind ?? "rectangle"}
            onValueChange={(v) => updateSelectedElement({}, { shapeKind: v as CardDesignShapeKind })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rectangle">Rectangle / Border</SelectItem>
              <SelectItem value="circle">Circle / Medallion</SelectItem>
              <SelectItem value="diamond">Diamond Accent</SelectItem>
              <SelectItem value="wave">Silk Wave</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px]">X (%)</Label>
          <Input
            type="number"
            min={0}
            max={92}
            value={selectedElement.x}
            onChange={(e) => updateSelectedElement({ x: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Y (%)</Label>
          <Input
            type="number"
            min={0}
            max={92}
            value={selectedElement.y}
            onChange={(e) => updateSelectedElement({ y: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Width (%)</Label>
          <Input
            type="number"
            min={2}
            max={100}
            value={selectedElement.width}
            onChange={(e) => updateSelectedElement({ width: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Height (%)</Label>
          <Input
            type="number"
            min={1}
            max={100}
            value={selectedElement.height}
            onChange={(e) => updateSelectedElement({ height: Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Rotation (°)</Label>
          <Input
            type="number"
            min={-180}
            max={180}
            value={selectedElement.rotation}
            onChange={(e) => updateSelectedElement({ rotation: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Opacity</Label>
          <Input
            type="number"
            min={0.05}
            max={1}
            step={0.05}
            value={selectedElement.opacity}
            onChange={(e) => updateSelectedElement({ opacity: Number(e.target.value) })}
          />
        </div>
      </div>

      <ColorPicker
        label="Text / Icon Color"
        value={selectedElement.style.color ?? design.theme.text}
        onChange={(hex) => updateSelectedElement({}, { color: hex })}
      />
      <ColorPicker
        label="Border Color"
        value={selectedElement.style.borderColor ?? design.theme.border}
        onChange={(hex) => updateSelectedElement({}, { borderColor: hex })}
      />

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Font Size (px)</Label>
          <Input
            type="number"
            min={8}
            max={42}
            value={selectedElement.style.fontSize ?? 12}
            onChange={(e) => updateSelectedElement({}, { fontSize: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Border Width</Label>
          <Input
            type="number"
            min={0}
            max={6}
            value={selectedElement.style.borderWidth ?? 0}
            onChange={(e) => updateSelectedElement({}, { borderWidth: Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="el-uppercase" className="text-xs">Uppercase</Label>
        <Switch
          id="el-uppercase"
          checked={Boolean(selectedElement.style.uppercase)}
          onCheckedChange={(v) => updateSelectedElement({}, { uppercase: v })}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2D6C3] bg-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleUndo}
            disabled={history.past.length === 0}
            aria-label="Undo"
          >
            <Undo2 className="size-3.5" /> Undo
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRedo}
            disabled={history.future.length === 0}
            aria-label="Redo"
          >
            <Redo2 className="size-3.5" /> Redo
          </Button>

          <div className="ml-1 inline-flex rounded-lg border border-[#E2D6C3] bg-[#FAF7F0] p-0.5" role="group" aria-label="Active card side">
            <button
              type="button"
              onClick={() => switchSide("front")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium",
                activeSide === "front" ? "bg-[#101F3C] text-white" : "text-[#382719]",
              )}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => switchSide("back")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium",
                activeSide === "back" ? "bg-[#101F3C] text-white" : "text-[#382719]",
              )}
            >
              Back
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-[#E2D6C3] bg-[#FAF7F0] p-0.5" role="group" aria-label="Studio view mode">
            {(
              [
                { id: "canvas", label: "Editor", Icon: Sliders },
                { id: "3d", label: "3D Preview", Icon: Box },
                { id: "desktop", label: "Desktop", Icon: Monitor },
                { id: "mobile", label: "Mobile", Icon: Smartphone },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium",
                  viewMode === id ? "bg-[#101F3C] text-white" : "text-[#382719]",
                )}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <Button type="button" size="sm" variant="ghost" onClick={handleResetCurrentSide} title="Reset current side">
            <RotateCcw className="size-3.5" /> Reset Side
          </Button>
          {savedBaseline && (
            <Button type="button" size="sm" variant="ghost" onClick={handleRestoreSaved}>
              Restore Saved
            </Button>
          )}
          {editingTemplateId && onSaveExistingTemplate && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={savingUpdate}
              onClick={async () => {
                setSavingUpdate(true);
                try {
                  await onSaveExistingTemplate(design);
                } finally {
                  setSavingUpdate(false);
                }
              }}
            >
              <Save className="size-3.5" /> Save
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            className="bg-[#C69A43] text-[#101F3C] hover:bg-[#D6AD63]"
            onClick={() => onOpenSaveAsTemplate(design)}
          >
            <BookmarkPlus className="size-3.5" /> Save as My Template
          </Button>
        </div>
      </div>

      {/* Desktop 3-Pane Studio Workspace */}
      <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)_280px]">
        {/* LEFT PANEL */}
        <aside className="hidden rounded-2xl border border-[#E2D6C3] bg-white p-4 shadow-xs lg:block">
          <Tabs value={leftTab} onValueChange={(v) => setLeftTab(v as typeof leftTab)}>
            <TabsList className="mb-3 grid w-full grid-cols-3">
              <TabsTrigger value="elements">Elements</TabsTrigger>
              <TabsTrigger value="theme">Theme</TabsTrigger>
              <TabsTrigger value="layers">Layers</TabsTrigger>
            </TabsList>
            <TabsContent value="elements">{elementsPanelContent}</TabsContent>
            <TabsContent value="theme">{themePanelContent}</TabsContent>
            <TabsContent value="layers">{layersPanelContent}</TabsContent>
          </Tabs>
        </aside>

        {/* CENTRE CANVAS */}
        <section
          aria-label="Visual custom card studio canvas"
          className="flex min-h-[420px] flex-col items-center justify-between rounded-2xl border border-[#E2D6C3] bg-[#FAF7F0] p-4 shadow-xs sm:p-6"
        >
          <div className="mb-3 flex w-full items-center justify-between text-xs text-[#827464]">
            <span>
              Editing: <strong className="uppercase text-[#101F3C]">{activeSide} Face</strong> ·{" "}
              {design.material.surface} · {design.material.finish}
            </span>
            {viewMode === "canvas" && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  aria-label="Zoom out canvas"
                  onClick={() => setCanvasZoom((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
                >
                  <ZoomOut className="size-3" />
                </Button>
                <span className="min-w-10 text-center font-mono text-[11px]">
                  {Math.round(canvasZoom * 100)}%
                </span>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  aria-label="Zoom in canvas"
                  onClick={() => setCanvasZoom((z) => Math.min(1.5, Math.round((z + 0.15) * 100) / 100))}
                >
                  <ZoomIn className="size-3" />
                </Button>
              </div>
            )}
          </div>

          <div className="my-auto flex w-full items-center justify-center py-2">
            {viewMode === "canvas" ? (
              <div
                ref={canvasRef}
                data-testid="custom-studio-canvas"
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                style={{
                  transform: `scale(${canvasZoom})`,
                  transformOrigin: "center center",
                }}
                className="relative aspect-[1.75/1] w-full max-w-[520px] shadow-[0_24px_56px_-22px_rgba(16,31,60,0.45)] transition-transform"
              >
                <CustomDesignFaceRenderer
                  design={design}
                  side={activeSide}
                  selectedElementId={selectedId}
                  onSelectElement={(id) => setSelectedId(id || null)}
                  onElementPointerDown={startPointerMove}
                />

                {/* Alignment center snap hairlines */}
                {snapGuide.x !== undefined && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-px bg-[#C69A43]"
                  />
                )}
                {snapGuide.y !== undefined && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-1/2 z-50 h-px bg-[#C69A43]"
                  />
                )}

                {/* Bottom-right Resize Handle on Selected Unlocked Element */}
                {selectedElement && selectedElement.visible && !selectedElement.locked && (
                  <button
                    type="button"
                    aria-label="Resize selected element"
                    onPointerDown={(e) => startPointerResize(e, selectedElement)}
                    style={{
                      left: `calc(${selectedElement.x + selectedElement.width}% - 6px)`,
                      top: `calc(${selectedElement.y + selectedElement.height}% - 6px)`,
                      zIndex: 60,
                    }}
                    className="absolute size-3 cursor-nwse-resize rounded-xs border border-white bg-[#C69A43] shadow-sm"
                  />
                )}
              </div>
            ) : viewMode === "3d" ? (
              <div className="w-full max-w-[460px]">
                <LazyPhysicalCard3D card={previewCard} variant="luxury" interactive showControls />
              </div>
            ) : (
              <div
                className={cn(
                  "mx-auto w-full overflow-hidden rounded-2xl border shadow-lg",
                  viewMode === "mobile" ? "max-w-[370px]" : "max-w-2xl",
                )}
              >
                <BusinessCardRenderer card={previewCard} interactive={false} compact={viewMode === "mobile"} />
              </div>
            )}
          </div>

          <p className="mt-2 text-[11px] text-[#827464]">
            Drag elements to reposition · Drag corner gold handle to resize · Switch Front/Back to edit both faces independently
          </p>
        </section>

        {/* RIGHT PANEL */}
        <aside className="hidden rounded-2xl border border-[#E2D6C3] bg-white p-4 shadow-xs lg:block">
          {propertiesPanelContent}
        </aside>
      </div>

      {/* Tablet / Mobile Bottom Dock & Slide-Over Panels */}
      <div className="fixed inset-x-0 bottom-3 z-40 mx-auto flex max-w-sm items-center justify-around rounded-full border border-[#C6A46A]/70 bg-[#101F3C] px-3 py-2 text-white shadow-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSheet("elements")}
          className="inline-flex items-center gap-1 text-xs font-medium"
        >
          <Plus className="size-3.5 text-[#E5CB91]" /> Elements
        </button>
        <button
          type="button"
          onClick={() => setMobileSheet("theme")}
          className="inline-flex items-center gap-1 text-xs font-medium"
        >
          <Palette className="size-3.5 text-[#E5CB91]" /> Theme
        </button>
        <button
          type="button"
          onClick={() => setMobileSheet("props")}
          className="inline-flex items-center gap-1 text-xs font-medium"
        >
          <Sliders className="size-3.5 text-[#E5CB91]" /> Properties
        </button>
        <button
          type="button"
          onClick={() => setMobileSheet("layers")}
          className="inline-flex items-center gap-1 text-xs font-medium"
        >
          <Layers className="size-3.5 text-[#E5CB91]" /> Layers
        </button>
      </div>

      <Sheet open={mobileSheet !== "none"} onOpenChange={(o) => !o && setMobileSheet("none")}>
        <SheetContent side="bottom" className="max-h-[78vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="capitalize">{mobileSheet} Studio Controls</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            {mobileSheet === "elements" && elementsPanelContent}
            {mobileSheet === "theme" && themePanelContent}
            {mobileSheet === "layers" && layersPanelContent}
            {mobileSheet === "props" && propertiesPanelContent}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
