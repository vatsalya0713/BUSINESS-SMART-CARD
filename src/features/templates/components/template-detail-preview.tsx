"use client";

import { LuBox as Box, LuMonitor as Monitor, LuSmartphone as Smartphone } from "react-icons/lu";
import dynamic from "next/dynamic";
import { useState } from "react";

import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";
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

export function TemplateDetailPreview({
  card,
  template,
}: {
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
}) {
  const [device, setDevice] = useState<"3d" | "mobile" | "desktop">("3d");

  return (
    <div className="rounded-2xl border bg-subtle p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {device === "3d" ? "Drag to rotate • Click to flip" : "Interactive Template Preview"}
        </span>
        <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Preview viewport">
          <button
            type="button"
            onClick={() => setDevice("3d")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
              device === "3d" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            <Box className="size-3.5" /> 3D Card
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
              device === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            <Smartphone className="size-3.5" /> Mobile
          </button>
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
              device === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            <Monitor className="size-3.5" /> Desktop
          </button>
        </div>
      </div>

      {device === "3d" ? (
        <div className="mx-auto max-w-[460px] py-2">
          <LazyPhysicalCard3D card={card} template={template} interactive={false} showControls compact={false} />
        </div>
      ) : (
        <div
          className={`mx-auto overflow-hidden rounded-2xl border shadow-md transition-all ${
            device === "mobile" ? "max-w-[380px]" : "max-w-2xl"
          }`}
        >
          <BusinessCardRenderer card={card} template={template} interactive={false} compact={device === "mobile"} />
        </div>
      )}
    </div>
  );
}
