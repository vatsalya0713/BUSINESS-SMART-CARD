"use client";

import { cn } from "@/lib/utils";
import type { PreparedTemplateEntry } from "./types";

export interface TemplateQuickNavigationProps {
  entries: PreparedTemplateEntry[];
  activeTemplateId: string;
  onSelectTemplate: (id: string) => void;
}

/**
 * Responsive 16-template quick navigation pills below the exhibition panel.
 * Wraps cleanly on desktop/tablet and scrolls horizontally within bounds on mobile.
 */
export function TemplateQuickNavigation({
  entries,
  activeTemplateId,
  onSelectTemplate,
}: TemplateQuickNavigationProps) {
  return (
    <div
      aria-label="Jump to template"
      className="mx-auto mt-3.5 flex max-w-[1080px] flex-nowrap items-center gap-1.5 overflow-x-auto pb-1.5 md:flex-wrap md:justify-center md:overflow-visible md:pb-0"
    >
      {entries.map((entry, idx) => {
        const isChipActive = entry.tpl.id === activeTemplateId;
        return (
          <button
            key={entry.tpl.id}
            type="button"
            data-testid={`showcase-template-${entry.tpl.id}`}
            data-active={isChipActive ? "true" : "false"}
            onClick={() => onSelectTemplate(entry.tpl.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all",
              isChipActive
                ? "border-[#C69A43] bg-[#101F3C] text-white shadow-xs"
                : "border-[#E9DDCC] bg-[#FFFCF7]/90 text-[#252525] hover:border-[#C69A43]/70 hover:bg-white hover:text-[#101F3C]",
            )}
          >
            {String(idx + 1).padStart(2, "0")} {entry.tpl.name}
          </button>
        );
      })}
    </div>
  );
}
