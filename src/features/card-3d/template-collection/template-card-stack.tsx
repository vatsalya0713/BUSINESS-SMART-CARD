"use client";

import type { RefObject } from "react";
import { LuChevronDown as ChevronDown, LuChevronUp as ChevronUp } from "react-icons/lu";

import { MarbleDisplayPlatform } from "./marble-display-platform";
import { PhysicalTemplateCard3D } from "./physical-template-card-3d";
import type { PreparedTemplateEntry, RecyclingState, ViewportBand } from "./types";

export interface TemplateCardStackProps {
  cardsZoneRef: RefObject<HTMLDivElement | null>;
  orderedEntries: PreparedTemplateEntry[];
  activeTemplateIndex: number;
  viewportBand: ViewportBand;
  isFlipped: boolean;
  recycling: RecyclingState | null;
  prefersReducedMotion: boolean;
  dragOffset: { x: number; y: number };
  onSelectFront: (id: string) => void;
  onFlipToggle: () => void;
  onCycleToBack: () => void;
  onCycleToFront: () => void;
  onDragDeltaChange: (offset: { x: number; y: number }) => void;
}

/**
 * 3D Exhibition Stage containing all physical cards arranged on the Calacatta white
 * marble display pedestal plus the right-side vertical navigation pill on desktop/tablet.
 */
export function TemplateCardStack({
  cardsZoneRef,
  orderedEntries,
  activeTemplateIndex,
  viewportBand,
  isFlipped,
  recycling,
  prefersReducedMotion,
  dragOffset,
  onSelectFront,
  onFlipToggle,
  onCycleToBack,
  onCycleToFront,
  onDragDeltaChange,
}: TemplateCardStackProps) {
  function handleDeckKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      onCycleToBack();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      onCycleToFront();
    } else if (e.key === " ") {
      e.preventDefault();
      onFlipToggle();
    }
  }

  return (
    <div className="relative mt-4 flex flex-col items-center">
      <div
        ref={cardsZoneRef}
        data-testid="template-3d-cards-zone"
        className="relative z-20 mx-auto w-full max-w-[1160px]"
        style={{
          height: viewportBand === "desktop" ? 324 : viewportBand === "tablet" ? 276 : 224,
          perspective: "1800px",
          perspectiveOrigin: "50% 44%",
        }}
      >
        <div
          data-testid="template-3d-deck"
          data-active-index={activeTemplateIndex}
          data-flipped={isFlipped ? "true" : "false"}
          data-reduced-motion={prefersReducedMotion ? "true" : "false"}
          data-recycling-id={recycling?.id ?? ""}
          tabIndex={0}
          role="region"
          aria-label="Interactive 3D business card stack. Use arrow keys to browse templates or space to flip."
          onKeyDown={handleDeckKeyDown}
          className="relative h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A43]/60"
        >
          {orderedEntries.map((entry, slot) => (
            <PhysicalTemplateCard3D
              key={entry.tpl.id}
              entry={entry}
              slot={slot}
              totalCount={orderedEntries.length}
              band={viewportBand}
              isFlipped={isFlipped}
              recycling={recycling}
              prefersReducedMotion={prefersReducedMotion}
              dragOffset={slot === 0 ? dragOffset : { x: 0, y: 0 }}
              onSelectFront={onSelectFront}
              onFlipToggle={onFlipToggle}
              onCycleToBack={onCycleToBack}
              onCycleToFront={onCycleToFront}
              onDragDeltaChange={onDragDeltaChange}
            />
          ))}
        </div>

        {/* Right-side vertical navigation control (desktop & tablet) */}
        {viewportBand !== "mobile" && (
          <div className="pointer-events-auto absolute top-1/2 right-1 z-50 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-[#E9DDCC] bg-[#FFFCF7]/95 px-1.5 py-2.5 shadow-[0_14px_30px_-14px_rgba(16,31,60,0.22)]">
            <button
              type="button"
              aria-label="Previous template"
              onClick={onCycleToFront}
              className="flex size-8 items-center justify-center rounded-full border border-[#E9DDCC] bg-white text-[#101F3C] transition hover:border-[#C69A43] hover:bg-[#F8F2E9]"
            >
              <ChevronUp className="size-4" />
            </button>
            <div aria-hidden className="flex flex-col items-center leading-tight">
              <span className="font-mono text-[11px] font-semibold text-[#101F3C]">
                {String(activeTemplateIndex + 1).padStart(2, "0")}
              </span>
              <span className="font-mono text-[9px] text-[#81786D]">
                of {String(orderedEntries.length).padStart(2, "0")}
              </span>
            </div>
            <button
              type="button"
              aria-label="Next template"
              onClick={onCycleToBack}
              className="flex size-8 items-center justify-center rounded-full border border-[#E9DDCC] bg-white text-[#101F3C] transition hover:border-[#C69A43] hover:bg-[#F8F2E9]"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Physical Calacatta White Marble Display Pedestal */}
      <MarbleDisplayPlatform />
    </div>
  );
}
