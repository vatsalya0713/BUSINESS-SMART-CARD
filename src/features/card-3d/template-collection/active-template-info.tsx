"use client";

import Link from "next/link";
import { LuArrowLeft as ArrowLeft, LuArrowRight as ArrowRight, LuBox as Box, LuEye as Eye, LuLayers as Layers, LuMove as Move, LuRotateCcw as RotateCcw, LuRotateCw as RotateCw } from "react-icons/lu";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/config/template-categories";
import type { PreparedTemplateEntry, ViewportBand } from "./types";

export interface ActiveTemplateInfoProps {
  activeEntry: PreparedTemplateEntry;
  counterLabel: string;
  viewportBand: ViewportBand;
  isFlipped: boolean;
  onFlipToggle: () => void;
  onReset: () => void;
  onCycleToBack: () => void;
  onCycleToFront: () => void;
}

/**
 * Luxury warm-white exhibition panel directly beneath the marble pedestal showing
 * active template metadata, finish label, and working Flip, Reset, Live Preview, and
 * Use This Template actions.
 */
export function ActiveTemplateInfo({
  activeEntry,
  counterLabel,
  viewportBand,
  isFlipped,
  onFlipToggle,
  onReset,
  onCycleToBack,
  onCycleToFront,
}: ActiveTemplateInfoProps) {
  return (
    <div className="mx-auto mt-3 max-w-[1080px] rounded-2xl border border-[#E9DDCC] bg-[#FFFCF7]/95 px-4 py-3.5 text-[#101F3C] shadow-[0_22px_50px_-24px_rgba(16,31,60,0.16)] sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Active template identity & finish details */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#A97936]">{counterLabel}</span>
            <h3 className="font-serif text-lg font-medium text-[#101F3C] sm:text-xl">
              {activeEntry.tpl.name}
            </h3>
            <StatusBadge status={activeEntry.tpl.tier} dot={false} />
            <span className="rounded-md border border-[#E9DDCC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#252525]">
              {categoryLabel(activeEntry.tpl.category)}
            </span>
            <span className="hidden items-center gap-1 rounded-md border border-[#C69A43]/35 bg-[#F8F2E9] px-2 py-0.5 text-[11px] font-medium text-[#101F3C] sm:inline-flex">
              <Layers className="size-3 text-[#C69A43]" />
              {activeEntry.appearance.finishLabel}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-[#81786D] sm:text-sm">
            {activeEntry.tpl.preview.description}
          </p>
        </div>

        {/* Functional Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {viewportBand === "mobile" && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Previous template"
                onClick={onCycleToFront}
                className="border-[#E9DDCC] bg-white text-[#101F3C] hover:bg-[#F8F2E9]"
              >
                <ArrowLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Next template"
                onClick={onCycleToBack}
                className="border-[#E9DDCC] bg-white text-[#101F3C] hover:bg-[#F8F2E9]"
              >
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Flip active 3D card"
            onClick={onFlipToggle}
            className="gap-1.5 border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43]/60 hover:bg-[#F8F2E9]"
          >
            <RotateCw className="size-3.5 text-[#C69A43]" />
            {isFlipped ? "Front Side" : "Flip Card"}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Reset active 3D card"
            onClick={onReset}
            className="gap-1.5 border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43]/60 hover:bg-[#F8F2E9]"
          >
            <RotateCcw className="size-3.5 text-[#81786D]" />
            Reset
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43]/60 hover:bg-[#F8F2E9]"
          >
            <Link href={`/templates/${activeEntry.tpl.slug}`}>
              <Box className="size-3.5 text-[#C69A43]" />
              3D Live Preview
            </Link>
          </Button>

          <Button asChild variant="gold" size="sm" className="gap-1.5 shadow-sm">
            <Link href={`/dashboard/cards/create?template=${encodeURIComponent(activeEntry.tpl.id)}`}>
              <Eye className="size-3.5" />
              Use This Template
            </Link>
          </Button>
        </div>
      </div>

      {/* Interaction guidance & Marketplace CTA */}
      <div className="mt-3 flex flex-col gap-2 border-t border-[#E9DDCC] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#81786D]">
          <Move className="size-3.5 text-[#C69A43]" />
          <span>Swipe card right/up or scroll on cards • Click to flip</span>
        </div>

        <Link
          href="/templates"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#101F3C] transition hover:text-[#A97936]"
        >
          Explore All 16 Templates
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
