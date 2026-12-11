"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { LuLayers as Layers } from "react-icons/lu";

import { resolveTokens } from "@/features/templates/tokens";
import type { CardPublicView, TemplateDefinition } from "@/types";

import { resolvePhysicalCardAppearance } from "../materials";
import { getMarketplaceSampleCard } from "../sample-preview-data";
import { ActiveTemplateInfo } from "./active-template-info";
import { TemplateCardStack } from "./template-card-stack";
import { TemplateCollectionBackground } from "./template-collection-background";
import { TemplateFilterControl } from "./template-filter-control";
import { TemplateQuickNavigation } from "./template-quick-navigation";
import {
  WHEEL_COOLDOWN_MS,
  WHEEL_TRIGGER_THRESHOLD,
  type PreparedTemplateEntry,
  type RecyclingState,
  type TierFilter,
  type ViewportBand,
} from "./types";

export interface TemplateCollectionSectionProps {
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}

/**
 * Luxury Ivory Studio + White Marble Exhibition Section showcasing all 16 business card
 * templates in a physical 3D parade with visible front-to-back recycling, swipe/wheel
 * navigation, front/back flip, tier filtering, and accessible controls.
 */
export function TemplateCollectionSection({
  templates,
  sampleCards,
}: TemplateCollectionSectionProps) {
  const motionReduced = useReducedMotion();
  const prefersReducedMotion = Boolean(motionReduced);

  const [tierFilter, setTierFilter] = useState<TierFilter>("all");
  const [viewportBand, setViewportBand] = useState<ViewportBand>("desktop");
  const [isFlipped, setIsFlipped] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [recycling, setRecycling] = useState<RecyclingState | null>(null);

  const cardsZoneRef = useRef<HTMLDivElement | null>(null);
  const wheelAccumXRef = useRef(0);
  const wheelAccumYRef = useRef(0);
  const lastWheelTriggerRef = useRef(0);
  const seqRef = useRef(0);

  useEffect(() => {
    function syncBand() {
      const w = window.innerWidth;
      setViewportBand(w < 768 ? "mobile" : w < 1024 ? "tablet" : "desktop");
    }
    syncBand();
    window.addEventListener("resize", syncBand);
    return () => window.removeEventListener("resize", syncBand);
  }, []);

  const prepared = useMemo<PreparedTemplateEntry[]>(() => {
    return templates.map((tpl) => {
      const card = getMarketplaceSampleCard(tpl, sampleCards);
      const tokens = resolveTokens(tpl, card.theme);
      const appearance = resolvePhysicalCardAppearance(tpl.id, tokens, card.theme);
      return { tpl, card, tokens, appearance };
    });
  }, [templates, sampleCards]);

  const filteredEntries = useMemo(() => {
    if (tierFilter === "all") return prepared;
    return prepared.filter((item) => item.tpl.tier === tierFilter);
  }, [prepared, tierFilter]);

  const entryMap = useMemo(() => {
    return new Map(filteredEntries.map((item) => [item.tpl.id, item]));
  }, [filteredEntries]);

  const [orderIds, setOrderIds] = useState<string[]>(() =>
    filteredEntries.map((item) => item.tpl.id),
  );

  const validIds = useMemo(
    () => filteredEntries.map((item) => item.tpl.id),
    [filteredEntries],
  );
  const activeOrderIds = useMemo(() => {
    const validSet = new Set(validIds);
    const kept = orderIds.filter((id) => validSet.has(id));
    if (kept.length === validIds.length) return kept;
    const missing = validIds.filter((id) => !kept.includes(id));
    return [...kept, ...missing];
  }, [orderIds, validIds]);

  const activeId = activeOrderIds[0] ?? filteredEntries[0]?.tpl.id ?? "";
  const activeEntry = entryMap.get(activeId) ?? filteredEntries[0];
  const activeTemplateIndex = Math.max(
    0,
    filteredEntries.findIndex((item) => item.tpl.id === activeId),
  );

  const cycleFrontToBack = useCallback(() => {
    if (activeOrderIds.length < 2) return;
    const frontId = activeOrderIds[0];
    const rotated = [...activeOrderIds.slice(1), frontId];
    seqRef.current += 1;
    setOrderIds(rotated);
    setRecycling({ id: frontId, dir: "to-back", seq: seqRef.current });
    setIsFlipped(false);
    setDragOffset({ x: 0, y: 0 });
  }, [activeOrderIds]);

  const cycleBackToFront = useCallback(() => {
    if (activeOrderIds.length < 2) return;
    const backId = activeOrderIds[activeOrderIds.length - 1];
    const rotated = [backId, ...activeOrderIds.slice(0, -1)];
    seqRef.current += 1;
    setOrderIds(rotated);
    setRecycling({ id: backId, dir: "to-front", seq: seqRef.current });
    setIsFlipped(false);
    setDragOffset({ x: 0, y: 0 });
  }, [activeOrderIds]);

  const jumpToTemplate = useCallback(
    (targetId: string) => {
      const idx = activeOrderIds.indexOf(targetId);
      if (idx <= 0) return;
      const rotated = [...activeOrderIds.slice(idx), ...activeOrderIds.slice(0, idx)];
      seqRef.current += 1;
      setOrderIds(rotated);
      setRecycling(
        idx === 1 ? { id: activeOrderIds[0], dir: "to-back", seq: seqRef.current } : null,
      );
      setIsFlipped(false);
      setDragOffset({ x: 0, y: 0 });
    },
    [activeOrderIds],
  );

  const handleFilterChange = (nextFilter: TierFilter) => {
    setTierFilter(nextFilter);
    const nextList =
      nextFilter === "all" ? prepared : prepared.filter((item) => item.tpl.tier === nextFilter);
    setOrderIds(nextList.map((item) => item.tpl.id));
    setRecycling(null);
    setIsFlipped(false);
    setDragOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!recycling) return;
    const timer = window.setTimeout(() => {
      setRecycling((curr) => (curr?.seq === recycling.seq ? null : curr));
    }, prefersReducedMotion ? 50 : 820);
    return () => window.clearTimeout(timer);
  }, [recycling, prefersReducedMotion]);

  // Bind passive:false wheel handler ONLY over the 3D cards stage so page scroll remains unconstrained
  useEffect(() => {
    const zone = cardsZoneRef.current;
    if (!zone) return;

    function handleCardsWheel(e: WheelEvent) {
      if (filteredEntries.length < 2) return;
      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - lastWheelTriggerRef.current < WHEEL_COOLDOWN_MS) {
        return;
      }

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      if (absX > absY) {
        wheelAccumXRef.current += e.deltaX;
        wheelAccumYRef.current = 0;
        if (wheelAccumXRef.current <= -WHEEL_TRIGGER_THRESHOLD) {
          wheelAccumXRef.current = 0;
          lastWheelTriggerRef.current = now;
          cycleFrontToBack();
        } else if (wheelAccumXRef.current >= WHEEL_TRIGGER_THRESHOLD) {
          wheelAccumXRef.current = 0;
          lastWheelTriggerRef.current = now;
          cycleBackToFront();
        }
      } else if (absY > 0) {
        wheelAccumYRef.current += e.deltaY;
        wheelAccumXRef.current = 0;
        if (wheelAccumYRef.current >= WHEEL_TRIGGER_THRESHOLD) {
          wheelAccumYRef.current = 0;
          lastWheelTriggerRef.current = now;
          cycleFrontToBack();
        } else if (wheelAccumYRef.current <= -WHEEL_TRIGGER_THRESHOLD) {
          wheelAccumYRef.current = 0;
          lastWheelTriggerRef.current = now;
          cycleBackToFront();
        }
      }
    }

    zone.addEventListener("wheel", handleCardsWheel, { passive: false });
    return () => zone.removeEventListener("wheel", handleCardsWheel);
  }, [filteredEntries.length, cycleFrontToBack, cycleBackToFront]);

  if (!activeEntry) {
    return null;
  }

  const orderedEntries = activeOrderIds
    .map((id) => entryMap.get(id))
    .filter((item): item is PreparedTemplateEntry => Boolean(item));

  const counterLabel = `${String(activeTemplateIndex + 1).padStart(2, "0")} / ${String(
    filteredEntries.length,
  ).padStart(2, "0")}`;

  return (
    <div
      data-testid="template-showcase-section"
      className="relative overflow-x-clip bg-[#F8F2E9] text-[#101F3C]"
    >
      <TemplateCollectionBackground />

      <div className="container-page relative z-10 py-9 sm:py-11">
        {/* Luxury Studio Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C69A43]/50 bg-[#FFFCF7]/90 px-3.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#101F3C] uppercase shadow-2xs">
            <Layers className="size-3.5 text-[#C69A43]" />
            Template Collection
          </div>

          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#101F3C] sm:text-[42px] sm:leading-[1.12]">
            {templates.length} Premium Templates for{" "}
            <span className="text-[#C69A43] italic underline decoration-[#C69A43]/60 underline-offset-8">
              Every Profession
            </span>
          </h2>

          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#252525]/80 sm:text-[15px]">
            Each card stands inside our physical 3D parade —{" "}
            <strong className="font-medium text-[#101F3C]">swipe right or up</strong> (or scroll over
            the cards) to watch the active card fly cleanly behind the last card.
          </p>

          <TemplateFilterControl
            totalCount={templates.length}
            tierFilter={tierFilter}
            onFilterChange={handleFilterChange}
          />
        </div>

        {/* 3D Card Parade & Calacatta Marble Exhibition Platform */}
        <TemplateCardStack
          cardsZoneRef={cardsZoneRef}
          orderedEntries={orderedEntries}
          activeTemplateIndex={activeTemplateIndex}
          viewportBand={viewportBand}
          isFlipped={isFlipped}
          recycling={recycling}
          prefersReducedMotion={prefersReducedMotion}
          dragOffset={dragOffset}
          onSelectFront={jumpToTemplate}
          onFlipToggle={() => setIsFlipped((prev) => !prev)}
          onCycleToBack={cycleFrontToBack}
          onCycleToFront={cycleBackToFront}
          onDragDeltaChange={setDragOffset}
        />

        {/* Active Template Studio Exhibition Panel */}
        <ActiveTemplateInfo
          activeEntry={activeEntry}
          counterLabel={counterLabel}
          viewportBand={viewportBand}
          isFlipped={isFlipped}
          onFlipToggle={() => setIsFlipped((prev) => !prev)}
          onReset={() => {
            setIsFlipped(false);
            setDragOffset({ x: 0, y: 0 });
          }}
          onCycleToBack={cycleFrontToBack}
          onCycleToFront={cycleBackToFront}
        />

        {/* 16-Template Quick Navigation Pills */}
        <TemplateQuickNavigation
          entries={filteredEntries}
          activeTemplateId={activeEntry.tpl.id}
          onSelectTemplate={jumpToTemplate}
        />
      </div>
    </div>
  );
}
