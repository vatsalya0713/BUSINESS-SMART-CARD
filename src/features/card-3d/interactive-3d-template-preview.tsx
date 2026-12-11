"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { LuFlipHorizontal as FlipHorizontal, LuRotateCcw as RotateCcw } from "react-icons/lu";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { resolveTokens } from "@/features/templates/tokens";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { cn } from "@/lib/utils";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { PhysicalCardBackFace } from "./card-back-face";
import { PhysicalCardFrontFace } from "./card-front-face";
import { CardMaterialRenderer } from "./card-material-renderer";
import { resolvePhysicalCardAppearance } from "./materials";
import { getMarketplaceSampleCard } from "./sample-preview-data";

const SLAB_THICKNESS_LAYERS = [-2, -1, 0, 1, 2];

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function isBackFacing(degY: number): boolean {
  const m = normalizeDeg(degY);
  return m > 90 && m < 270;
}

export interface Interactive3DTemplatePreviewProps {
  template: TemplateDefinition;
  /** Optional editor draft or live sample card; defaults to bespoke template marketplace sample. */
  card?: BusinessCard | CardPublicView;
  sampleCards?: CardPublicView[];
  /** Allows interactive drag rotation and click-to-flip (enabled by default). */
  interactive?: boolean;
  /** Shows subtle finish label badge on top-left of the stage. */
  showFinishBadge?: boolean;
  className?: string;
}

/**
 * Reusable interactive 3D physical visiting card preview for templates & editors.
 * Supports all 16 templates with distinct material finishes, desktop pointer tilt/drag,
 * mobile touch rotation without blocking vertical scroll, and reduced-motion static fallback.
 */
export function Interactive3DTemplatePreview({
  template,
  card: providedCard,
  sampleCards,
  interactive = true,
  showFinishBadge = true,
  className,
}: Interactive3DTemplatePreviewProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);

  const resolvedCard = useMemo<BusinessCard | CardPublicView>(() => {
    if (providedCard) {
      return {
        ...providedCard,
        templateId: template.id,
        templateVersion: template.version,
      };
    }
    return getMarketplaceSampleCard(template, sampleCards);
  }, [providedCard, template, sampleCards]);

  const tokens = useMemo(
    () => resolveTokens(template, resolvedCard.theme),
    [template, resolvedCard.theme],
  );

  const appearance = useMemo(
    () => resolvePhysicalCardAppearance(template.id, tokens, resolvedCard.theme),
    [template.id, tokens, resolvedCard.theme],
  );
  const isAtelierStudio = template.id === "atelier" && !appearance.isDark;
  const isAuroraStudio = template.id === "aurora" && appearance.isDark;
  const useStudioMaterialRenderer = isAtelierStudio || isAuroraStudio;

  const [isFlipped, setIsFlipped] = useState(false);
  const [hasDraggedCustomAngle, setHasDraggedCustomAngle] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedPx: number;
    baseX: number;
    baseY: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    baseX: prefersReducedMotion ? 0 : 4,
    baseY: prefersReducedMotion ? 0 : -8,
  });

  const targetUrl = usePublicCardUrl(resolvedCard.slug);

  // Lazy-generate QR bitmap only after the card is flipped/interacted with to avoid 16 eager canvas draws
  useEffect(() => {
    if (!isFlipped || qrDataUrl) return;
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 160,
      margin: 1,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isFlipped, qrDataUrl, targetUrl]);

  const restX = prefersReducedMotion ? 0 : 4;
  const restY = prefersReducedMotion ? 0 : -8;

  const rawX = useMotionValue(restX);
  const rawY = useMotionValue(restY);
  const hoverTiltX = useMotionValue(0);
  const hoverTiltY = useMotionValue(0);
  const glareX = useMotionValue(30);
  const glareY = useMotionValue(22);

  const springCfg = { stiffness: 190, damping: 24, mass: 0.72 };
  const smoothX = useSpring(rawX, springCfg);
  const smoothY = useSpring(rawY, springCfg);
  const smoothTiltX = useSpring(hoverTiltX, { stiffness: 240, damping: 24 });
  const smoothTiltY = useSpring(hoverTiltY, { stiffness: 240, damping: 24 });

  const rotateX = useTransform([smoothX, smoothTiltX], ([rx, tx]) =>
    prefersReducedMotion ? 0 : Number(rx) + Number(tx),
  );
  const rotateY = useTransform([smoothY, smoothTiltY], ([ry, ty]) =>
    Number(ry) + (prefersReducedMotion ? 0 : Number(ty)),
  );

  const specularBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,${appearance.specularIntensity}) 0%, rgba(255,255,255,0.08) 28%, transparent 62%)`;
  const floorShadowX = useTransform(smoothY, (ry) => Math.sin((ry * Math.PI) / 180) * -14);

  const applyAngle = useCallback(
    (x: number, y: number) => {
      rawX.set(x);
      rawY.set(y);
      setIsFlipped(isBackFacing(y));
    },
    [rawX, rawY],
  );

  const handleFlip = useCallback(
    (e?: React.MouseEvent | React.KeyboardEvent) => {
      e?.stopPropagation();
      setIsActivated(true);
      const currY = rawY.get();
      const targetY = isBackFacing(currY) ? restY : restY + 180;
      const targetX = restX;
      setHasDraggedCustomAngle(false);
      applyAngle(targetX, targetY);
    },
    [applyAngle, rawY, restX, restY],
  );

  const handleReset = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      hoverTiltX.set(0);
      hoverTiltY.set(0);
      glareX.set(30);
      glareY.set(22);
      setHasDraggedCustomAngle(false);
      applyAngle(restX, restY);
    },
    [applyAngle, glareX, glareY, hoverTiltX, hoverTiltY, restX, restY],
  );

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!interactive) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    setIsActivated(true);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
      baseX: rawX.get(),
      baseY: rawY.get(),
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported in JSDOM/test environments
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!interactive) return;
    const rect = stageRef.current?.getBoundingClientRect();

    if (rect) {
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      glareX.set(Math.round(px * 100));
      glareY.set(Math.round(py * 100));

      if (!dragRef.current.active && !prefersReducedMotion && e.pointerType !== "touch") {
        // Gentle hover parallax tilt
        hoverTiltY.set((px - 0.5) * 18);
        hoverTiltX.set((0.5 - py) * 12);
      }
    }

    if (!dragRef.current.active) return;

    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.movedPx += Math.hypot(dx, dy);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    if (prefersReducedMotion || dragRef.current.movedPx < 4) return;

    hoverTiltX.set(0);
    hoverTiltY.set(0);
    setHasDraggedCustomAngle(true);

    const totalDx = e.clientX - dragRef.current.startX;
    const totalDy = e.clientY - dragRef.current.startY;
    const nextY = dragRef.current.baseY + totalDx * 0.65;
    const nextX = Math.max(-28, Math.min(28, dragRef.current.baseX - totalDy * 0.4));
    applyAngle(nextX, nextY);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.movedPx;
    dragRef.current.active = false;

    try {
      if (dragRef.current.pointerId !== null) {
        e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
      }
    } catch {
      // ignore in JSDOM
    }

    // Tap / Click flips front <-> back
    if (moved < 6) {
      handleFlip();
    }
  }

  function handlePointerLeave() {
    if (dragRef.current.active) return;
    hoverTiltX.set(0);
    hoverTiltY.set(0);
    glareX.set(30);
    glareY.set(22);
    // Reset hover inspection angle if the user didn't deliberately drag to an angle
    if (!hasDraggedCustomAngle) {
      rawX.set(restX);
      rawY.set(isFlipped ? restY + 180 : restY);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleFlip(e);
    }
  }

  return (
    <div
      ref={stageRef}
      data-testid={`template-3d-preview-${template.id}`}
      data-template-id={template.id}
      data-flipped={isFlipped ? "true" : "false"}
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
      role={interactive ? "region" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={
        interactive
          ? `${template.name} 3D business card preview — ${isFlipped ? "back" : "front"} side. Drag to rotate or press Enter to flip.`
          : `${template.name} 3D business card preview`
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      style={{
        perspective: "1150px",
        touchAction: interactive ? "pan-y" : "auto",
      }}
      className={cn(
        "group/stage relative flex aspect-[16/11] w-full items-center justify-center overflow-hidden rounded-t-xl select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        interactive ? "cursor-grab active:cursor-grabbing" : "",
        className,
      )}
    >
      {/* Studio surface backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: isAtelierStudio
            ? "radial-gradient(circle at 50% 34%, rgba(250,247,240,0.92) 0%, rgba(242,231,212,0.72) 56%, rgba(198,164,106,0.24) 100%)"
            : isAuroraStudio
              ? "radial-gradient(circle at 50% 34%, rgba(198,161,90,0.16) 0%, #191A1E 54%, #08090C 100%)"
              : "radial-gradient(circle at 50% 35%, rgba(148,163,184,0.16) 0%, rgba(15,23,42,0.06) 72%, rgba(15,23,42,0.12) 100%)",
        }}
      />

      {/* Finish chip */}
      {showFinishBadge && (
        <div
          className={cn(
            "pointer-events-none absolute top-2.5 left-2.5 z-20 rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-xs",
            isAtelierStudio
              ? "border-[#C6A46A]/65 bg-[#FAF7F0]/92 text-[#382719] shadow-2xs"
              : isAuroraStudio
                ? "border-[#C6A15A]/55 bg-[#101114]/92 text-[#F1D58D] shadow-2xs"
                : "border-white/25 bg-black/45 text-white",
          )}
        >
          {appearance.finishLabel}
        </div>
      )}

      {/* Subtle corner quick controls */}
      {interactive && (
        <div className="absolute right-2.5 bottom-2 z-20 flex items-center gap-1 opacity-90 transition-opacity sm:opacity-0 sm:group-hover/stage:opacity-100 sm:focus-within:opacity-100">
          {(hasDraggedCustomAngle || isFlipped) && (
            <button
              type="button"
              onClick={handleReset}
              aria-label={`Reset ${template.name} preview angle`}
              title="Reset view"
              className={cn(
                "inline-flex size-6 items-center justify-center rounded-full border shadow-xs backdrop-blur-xs transition-colors",
                isAtelierStudio
                  ? "border-[#C6A46A]/70 bg-[#FAF7F0]/95 text-[#382719] hover:bg-white"
                  : isAuroraStudio
                    ? "border-[#9F793D]/80 bg-[#101114]/95 text-[#F1D58D] hover:bg-[#191A1E]"
                    : "border-border/80 bg-background/85 text-foreground hover:bg-background",
              )}
            >
              <RotateCcw className="size-3" />
            </button>
          )}
          <button
            type="button"
            onClick={handleFlip}
            aria-label={`Flip ${template.name} card preview`}
            title={isFlipped ? "Show front" : "Flip to back"}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium shadow-xs backdrop-blur-xs transition-colors",
              isAtelierStudio
                ? "border-[#C6A46A]/70 bg-[#FAF7F0]/95 text-[#382719] hover:bg-white"
                : isAuroraStudio
                  ? "border-[#9F793D]/80 bg-[#101114]/95 text-[#F1D58D] hover:bg-[#191A1E]"
                  : "border-border/80 bg-background/85 text-foreground hover:bg-background",
            )}
          >
            <FlipHorizontal className="size-2.5" />
            <span>{isFlipped ? "Front" : "Flip"}</span>
          </button>
        </div>
      )}

      {/* Dynamic studio shadow sitting outside the preserve-3d volume (CSS filter on preserve-3d flattens 3D children!) */}
      <motion.div
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-3 h-5 w-[72%] max-w-[230px] rounded-[100%] blur-md",
          isAtelierStudio
            ? "bg-[#382719]/24"
            : isAuroraStudio
              ? "bg-black/65"
              : "bg-slate-900/22",
        )}
        style={{ x: prefersReducedMotion ? 0 : floorShadowX }}
      />

      {/* 3D Physical Card Volume — keep free of CSS filter/opacity so preserve-3d + backfaceVisibility work cleanly */}
      <motion.div
        data-preserve-3d-volume="true"
        style={{
          transformStyle: "preserve-3d",
          rotateX: prefersReducedMotion ? 0 : rotateX,
          rotateY: prefersReducedMotion ? (isFlipped ? 180 : 0) : rotateY,
          willChange: isActivated ? "transform" : "auto",
        }}
        className="relative aspect-[1.75/1] w-[82%] max-w-[270px]"
      >
        {/* Hollow physical card perimeter edge stack */}
        {!prefersReducedMotion &&
          SLAB_THICKNESS_LAYERS.map((z, idx) => {
            const layerColors = appearance.materialConfig.edgeLayerColors;
            const color =
              layerColors[idx % layerColors.length] ??
              (idx % 2 === 0 ? appearance.edgeColor : appearance.edgeHighlightColor);
            return (
              <div
                key={z}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[16px]"
                style={{
                  transform: `translateZ(${z}px)`,
                  border: `2.5px solid ${color}`,
                  backgroundColor: "transparent",
                }}
              />
            );
          })}

        {/* FRONT FACE */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[16px]"
          style={{
            transform: "translateZ(3px)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            boxShadow: `0 16px 32px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px ${appearance.edgeHighlightColor}40`,
          }}
        >
          <PhysicalCardFrontFace
            card={resolvedCard}
            tokens={tokens}
            appearance={appearance}
            compactPreview
          />
          {useStudioMaterialRenderer && (
            <CardMaterialRenderer
              appearance={appearance}
              roundedClass="rounded-[16px]"
              insetRoundedClass="rounded-[11px]"
              insetPaddingClass="inset-[6px]"
              reducedMotion={prefersReducedMotion}
            />
          )}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              style={{ backgroundImage: specularBg }}
            />
          )}
        </div>

        {/* BACK FACE */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[16px]"
          style={{
            transform: "rotateY(180deg) translateZ(3px)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            boxShadow: `0 16px 32px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px ${appearance.edgeHighlightColor}40`,
          }}
        >
          <PhysicalCardBackFace
            card={resolvedCard}
            tokens={tokens}
            appearance={appearance}
            interactive={false}
            qrDataUrl={qrDataUrl}
            compactPreview
          />
          {useStudioMaterialRenderer && (
            <CardMaterialRenderer
              appearance={appearance}
              roundedClass="rounded-[16px]"
              insetRoundedClass="rounded-[11px]"
              insetPaddingClass="inset-[6px]"
              reducedMotion={prefersReducedMotion}
            />
          )}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              style={{ backgroundImage: specularBg }}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}
