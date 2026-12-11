"use client";

import { LuGripVertical as GripVertical, LuHistory as History, LuLayers as Layers, LuPalette as Palette, LuSlidersHorizontal as SlidersHorizontal } from "react-icons/lu";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";

export function EditorComparison() {
  const [mode, setMode] = useState<"simple" | "advanced">("simple");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Editor modes">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "simple"}
          onClick={() => setMode("simple")}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
            mode === "simple" ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <SlidersHorizontal className="size-4" /> Simple Card Editor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "advanced"}
          onClick={() => setMode("advanced")}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
            mode === "advanced" ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="size-4" /> Advanced Visual Studio
        </button>
      </div>

      {mode === "simple" ? (
        <div className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-2">
          <div className="space-y-4">
            <Badge variant="secondary">For non-technical users</Badge>
            <h3 className="type-h3">Clean, guided forms with live preview</h3>
            <p className="type-body-sm text-muted-foreground">
              Update your profile photo, designation, WhatsApp number, services and section visibility in under two minutes — without touching layout controls.
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" /> Organized Profile, Contact, Services &amp; Social tabs
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" /> Toggle or reorder optional sections effortlessly
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" /> Safe URL validation for WhatsApp, Maps &amp; websites
              </li>
            </ul>
          </div>
          <div className="space-y-3 rounded-xl border bg-subtle p-4">
            <div className="rounded-lg border bg-card p-3">
              <p className="text-xs font-medium text-muted-foreground">Full Name</p>
              <p className="mt-1 text-sm font-semibold">Dr. Ananya Rao</p>
            </div>
            <div className="rounded-lg border bg-card p-3">
              <p className="text-xs font-medium text-muted-foreground">WhatsApp Business</p>
              <p className="mt-1 text-sm font-semibold">+91 98450 12345</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border bg-card p-3">
              <span className="text-sm font-medium">Show Services Section</span>
              <span className="inline-flex h-5 w-9 items-center rounded-full bg-primary p-0.5 justify-end">
                <span className="size-4 rounded-full bg-white" />
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-2">
          <div className="space-y-4">
            <Badge variant="violet">Pro Visual Studio</Badge>
            <h3 className="type-h3">Full design control with drag-and-drop</h3>
            <p className="type-body-sm text-muted-foreground">
              Reorder sections with accessible drag-and-drop, pair typography, tune spacing, radius, shadows and preview live across mobile and desktop viewports with undo/redo.
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <GripVertical className="size-4 text-primary" /> Keyboard &amp; pointer accessible section reordering
              </li>
              <li className="flex items-center gap-2">
                <Palette className="size-4 text-primary" /> Custom hex tokens, font pairing &amp; button styles
              </li>
              <li className="flex items-center gap-2">
                <History className="size-4 text-primary" /> Undo / Redo history + unsaved changes protection
              </li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-xl border bg-subtle p-4 text-xs">
            <div className="space-y-2 rounded-lg border bg-card p-3">
              <p className="font-semibold">Sections</p>
              {["About", "Services", "Portfolio", "Enquiry"].map((s) => (
                <div key={s} className="flex items-center gap-2 rounded border bg-subtle px-2 py-1.5">
                  <GripVertical className="size-3 text-muted-foreground" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 rounded-lg border bg-card p-3">
              <p className="font-semibold">Design Tokens</p>
              <div className="flex items-center justify-between">
                <span>Primary</span>
                <span className="flex items-center gap-1 font-mono">
                  <span className="size-3 rounded bg-primary" /> #2563EB
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Heading</span>
                <span>Playfair</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Radius</span>
                <span>Pill / Full</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Viewport</span>
                <span>Mobile 375px</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
