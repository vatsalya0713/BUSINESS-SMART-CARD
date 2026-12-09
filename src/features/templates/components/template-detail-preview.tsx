"use client";

import { Monitor, Smartphone } from "lucide-react";
import { useState } from "react";

import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";
import { BusinessCardRenderer } from "./card-renderer";

export function TemplateDetailPreview({
  card,
  template,
}: {
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
}) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");

  return (
    <div className="rounded-2xl border bg-subtle p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Interactive Template Preview</span>
        <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Preview viewport">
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

      <div
        className={`mx-auto overflow-hidden rounded-2xl border shadow-md transition-all ${
          device === "mobile" ? "max-w-[380px]" : "max-w-2xl"
        }`}
      >
        <BusinessCardRenderer card={card} template={template} interactive={false} compact={device === "mobile"} />
      </div>
    </div>
  );
}
