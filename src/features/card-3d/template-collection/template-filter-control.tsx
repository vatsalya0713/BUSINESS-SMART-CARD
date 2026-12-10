"use client";

import { cn } from "@/lib/utils";
import type { TierFilter } from "./types";

export interface TemplateFilterControlProps {
  totalCount: number;
  tierFilter: TierFilter;
  onFilterChange: (nextFilter: TierFilter) => void;
}

/**
 * Refined cream/white pill segmented control for filtering templates by tier
 * (`All 16 Templates`, `Free`, `Premium`).
 */
export function TemplateFilterControl({
  totalCount,
  tierFilter,
  onFilterChange,
}: TemplateFilterControlProps) {
  const pills: readonly { id: TierFilter; label: string }[] = [
    { id: "all", label: `All ${totalCount} Templates` },
    { id: "free", label: "Free" },
    { id: "premium", label: "Premium" },
  ];

  return (
    <div
      role="group"
      aria-label="Filter template collection by tier"
      className="mt-5 inline-flex items-center gap-1 rounded-full border border-[#E9DDCC] bg-white/95 p-1 shadow-[0_8px_24px_-12px_rgba(16,31,60,0.16)]"
    >
      {pills.map((pill) => {
        const selected = tierFilter === pill.id;
        return (
          <button
            key={pill.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onFilterChange(pill.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200",
              selected
                ? "bg-[#101F3C] text-white shadow-xs"
                : "text-[#101F3C] hover:bg-[#F8F2E9] hover:text-[#101F3C]",
            )}
          >
            {pill.label}
          </button>
        );
      })}
    </div>
  );
}
