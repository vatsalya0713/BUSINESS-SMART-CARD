"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  FlipHorizontal,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Undo2,
} from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { PhysicalCardBackFace } from "./card-back-face";
import { PhysicalCardFrontFace } from "./card-front-face";
import { resolvePhysicalCardAppearance } from "./materials";

const CORE_SLAB_LAYERS = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

function normalizeAngleMod360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function isBackSideFacing(rotateY: number): boolean {
  const mod = normalizeAngleMod360(rotateY);
  return mod > 90 && mod < 270;
}

function fallbackTemplateFor(card: BusinessCard | CardPublicView): TemplateDefinition {
  return {
    id: card.templateId || "aurora",
    slug: card.templateId || "aurora",
    name: "Aurora",
    category: "minimal",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "aurora",
    tier: "free",
    layout: "cover-centered",
    recommendedFor: ["consultant", "other"],
    supportedSections: ["about", "contact", "social"],
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: DEFAULT_TEMPLATE_TOKENS.primaryColor,
      description: "Default fallback template layout",
      tags: ["Fallback"],
    },
    popularity: 80,
    createdAt: "2026-01-01",
    status: "published",
  };
}

export function PhysicalBusinessCard3D({
  card,
  template: providedTemplate,
  interactive = true,
  compact = false,
  large = false,
  showControls = true,
  showOpenProfileAction = false,
  onOpenFullProfile,
  className,
}: {
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
  interactive?: boolean;
  compact?: boolean;
  large?: boolean;
  showControls?: boolean;
  showOpenProfileAction?: boolean;
  onOpenFullProfile?: () => void;
  className?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [fetchedTemplate, setFetchedTemplate] = useState<TemplateDefinition | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const [rotationState, setRotationState] = useState({ x: 6, y: -10 });
  const [autoRotate, setAutoRotate] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isStageVisible, setIsStageVisible] = useState(true);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    velX: number;
    velY: number;
    movedPx: number;
    baseRotX: number;
    baseRotY: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velX: 0,
    velY: 0,
    movedPx: 0,
    baseRotX: 6,
    baseRotY: -10,
  });

  // Resolve template tokens & physical material finishes dynamically
  useEffect(() => {
    if (providedTemplate && providedTemplate.id === card.templateId) return;
    let active = true;
    services.templates
      .getById(card.templateId, card.templateVersion)
      .then((tpl) => {
        if (active && tpl) setFetchedTemplate(tpl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [card.templateId, card.templateVersion, providedTemplate]);

  const matchedTemplate = useMemo(
    () =>
      (providedTemplate && providedTemplate.id === card.templateId ? providedTemplate : null) ??
      (fetchedTemplate && fetchedTemplate.id === card.templateId ? fetchedTemplate : null) ??
      fallbackTemplateFor(card),
    [providedTemplate, fetchedTemplate, card],
  );

  const tokens = useMemo(
    () => resolveTokens(matchedTemplate, card.theme),
    [matchedTemplate, card.theme],
  );

  const appearance = useMemo(
    () => resolvePhysicalCardAppearance(matchedTemplate.id, tokens, card.theme),
    [matchedTemplate.id, tokens, card.theme],
  );

  // Generate scannable QR code from runtime/canonical card public URL
  const targetUrl = usePublicCardUrl(card.slug);
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 240,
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
  }, [targetUrl]);

  // Spring physics motion values
  const rawX = useMotionValue(prefersReducedMotion ? 0 : 6);
  const rawY = useMotionValue(prefersReducedMotion ? 0 : -10);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const glarePctX = useMotionValue(35);
  const glarePctY = useMotionValue(25);

  const springConfig = { stiffness: 175, damping: 24, mass: 0.78 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothTiltX = useSpring(tiltX, { stiffness: 220, damping: 24 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 220, damping: 24 });

  const finalRotateX = useTransform([smoothX, smoothTiltX], ([rx, tx]) =>
    prefersReducedMotion ? 0 : Number(rx) + Number(tx),
  );
  const finalRotateY = useTransform([smoothY, smoothTiltY], ([ry, ty]) =>
    Number(ry) + (prefersReducedMotion ? 0 : Number(ty)),
  );

  const dynamicShadowX = useTransform(smoothY, (ry) => {
    const rad = (ry * Math.PI) / 180;
    return Math.sin(rad) * -22;
  });
  const dynamicShadowScale = useTransform(smoothY, (ry) => {
    const cos = Math.abs(Math.cos((ry * Math.PI) / 180));
    return 0.55 + cos * 0.45;
  });

  const glareBg = useMotionTemplate`radial-gradient(circle at ${glarePctX}% ${glarePctY}%, rgba(255,255,255,${appearance.specularIntensity}), rgba(255,255,255,0.06) 42%, transparent 72%)`;

  const commitRotation = useCallback(
    (nextX: number, nextY: number) => {
      const clampedX = Math.max(-180, Math.min(180, nextX));
      rawX.set(clampedX);
      rawY.set(nextY);
      setRotationState({ x: Math.round(clampedX), y: Math.round(nextY) });
    },
    [rawX, rawY],
  );

  const effectiveAutoRotate = autoRotate && !prefersReducedMotion && isStageVisible && !isDocumentHidden;

  // Sync reduced motion reset if user toggles OS accessibility preference
  useEffect(() => {
    if (prefersReducedMotion) {
      rawX.set(0);
      tiltX.set(0);
      tiltY.set(0);
    }
  }, [prefersReducedMotion, rawX, tiltX, tiltY]);

  // Pause decorative animation when tab is hidden or stage is offscreen
  useEffect(() => {
    const handleVisibility = () => {
      setIsDocumentHidden(typeof document !== "undefined" ? document.hidden : false);
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && stageRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setIsStageVisible(entry.isIntersecting);
        },
        { threshold: 0.05 },
      );
      observer.observe(stageRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
    };
  }, []);

  // Smooth optional auto-rotation loop
  useEffect(() => {
    if (!effectiveAutoRotate || isDragging) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const nextY = rawY.get() + dt * 28;
      rawY.set(nextY);
      setRotationState((prev) => ({ x: prev.x, y: Math.round(nextY) }));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effectiveAutoRotate, isDragging, rawY]);

  const showFront = useCallback(() => {
    setAutoRotate(false);
    const currentY = rawY.get();
    const turns = Math.round(currentY / 360);
    const targetY = turns * 360 + (prefersReducedMotion ? 0 : -8);
    commitRotation(prefersReducedMotion ? 0 : 4, targetY);
  }, [commitRotation, prefersReducedMotion, rawY]);

  const showBack = useCallback(() => {
    setAutoRotate(false);
    const currentY = rawY.get();
    const baseTurn = Math.round((currentY - 180) / 360);
    const targetY = baseTurn * 360 + 180;
    commitRotation(prefersReducedMotion ? 0 : 4, targetY);
  }, [commitRotation, prefersReducedMotion, rawY]);

  const flipCard = useCallback(() => {
    if (isBackSideFacing(rawY.get())) {
      showFront();
    } else {
      showBack();
    }
  }, [rawY, showBack, showFront]);

  const rotateBy = useCallback(
    (deltaY: number) => {
      setAutoRotate(false);
      commitRotation(rawX.get(), rawY.get() + deltaY);
    },
    [commitRotation, rawX, rawY],
  );

  const resetView = useCallback(() => {
    setAutoRotate(false);
    tiltX.set(0);
    tiltY.set(0);
    glarePctX.set(35);
    glarePctY.set(25);
    commitRotation(prefersReducedMotion ? 0 : 6, prefersReducedMotion ? 0 : -10);
  }, [commitRotation, glarePctX, glarePctY, prefersReducedMotion, tiltX, tiltY]);

  // Pointer & touch gesture handlers
  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setAutoRotate(false);
    setIsDragging(true);
    tiltX.set(0);
    tiltY.set(0);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      velX: 0,
      velY: 0,
      movedPx: 0,
      baseRotX: rawX.get(),
      baseRotY: rawY.get(),
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in unit tests lacking capture support
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      const px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      glarePctX.set(px);
      glarePctY.set(py);

      if (!dragRef.current.active && !prefersReducedMotion && e.pointerType === "mouse") {
        const normX = (px - 50) / 50;
        const normY = (py - 50) / 50;
        tiltY.set(normX * 8);
        tiltX.set(normY * -6);
      }
    }

    if (!dragRef.current.active) return;

    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastTime);
    const stepX = e.clientX - dragRef.current.lastX;
    const stepY = e.clientY - dragRef.current.lastY;

    dragRef.current.velX = stepX / dt;
    dragRef.current.velY = stepY / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastTime = now;
    dragRef.current.movedPx += Math.hypot(stepX, stepY);

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextRotY = dragRef.current.baseRotY + dx * 0.58;
    const nextRotX = Math.max(-75, Math.min(75, dragRef.current.baseRotX - dy * 0.42));
    commitRotation(nextRotX, nextRotY);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.movedPx;
    const vx = dragRef.current.velX;
    const vy = dragRef.current.velY;

    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Safe fallback for synthetic events
    }

    if (moved < 6) {
      flipCard();
      return;
    }

    if (!prefersReducedMotion) {
      const inertiaY = Math.max(-45, Math.min(45, vx * 28));
      const inertiaX = Math.max(-18, Math.min(18, -vy * 18));
      commitRotation(
        Math.max(-75, Math.min(75, rawX.get() + inertiaX)),
        rawY.get() + inertiaY,
      );
    }
  }

  function handlePointerLeave() {
    if (!dragRef.current.active) {
      tiltX.set(0);
      tiltY.set(0);
    }
  }

  const backFacing = isBackSideFacing(rotationState.y);

  return (
    <div
      className={cn("flex w-full flex-col items-center", className)}
      data-testid="physical-card-3d"
      data-side={backFacing ? "back" : "front"}
      data-rotate-x={rotationState.x}
      data-rotate-y={rotationState.y}
      data-finish={appearance.finish}
      data-material={appearance.material}
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
    >
      {/* 3D Perspective Stage */}
      <div
        className={cn(
          "relative flex w-full items-center justify-center py-4 sm:py-6",
          compact ? "max-w-[330px]" : large ? "max-w-[340px] sm:max-w-[500px]" : "max-w-[330px] sm:max-w-[440px]",
        )}
        style={{ perspective: "1400px" }}
      >
        {/* Dynamic floor shadow reacting to angle */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -bottom-1 h-7 w-4/5 rounded-full bg-slate-950/30 blur-xl dark:bg-black/60"
          style={{
            x: prefersReducedMotion ? 0 : dynamicShadowX,
            scaleX: prefersReducedMotion ? 0.92 : dynamicShadowScale,
          }}
        />

        {/* Interactive Rotating Card Slab */}
        <motion.div
          ref={stageRef}
          role="region"
          aria-label={`Interactive 3D business card for ${card.profile.fullName}, currently showing ${backFacing ? "back" : "front"}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              rotateBy(-45);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              rotateBy(45);
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              flipCard();
            }
          }}
          tabIndex={0}
          className={cn(
            "relative aspect-[1.75/1] w-full rounded-[18px] select-none outline-none focus-visible:ring-2 focus-visible:ring-primary",
            isDragging ? "cursor-grabbing" : "cursor-grab",
          )}
          style={{
            touchAction: "pan-y",
            transformStyle: "preserve-3d",
            rotateX: finalRotateX,
            rotateY: finalRotateY,
          }}
        >
          {/* Extruded physical thickness layers & beveled chamfer rim */}
          {CORE_SLAB_LAYERS.map((zOffset, idx) => (
            <div
              key={zOffset}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[18px]"
              style={{
                transform: `translateZ(${zOffset}px)`,
                backgroundColor: idx % 2 === 0 ? appearance.edgeColor : appearance.edgeHighlightColor,
                border: `1px solid ${idx === 0 || idx === CORE_SLAB_LAYERS.length - 1 ? appearance.edgeHighlightColor : appearance.edgeColor}`,
              }}
            />
          ))}

          {/* FRONT SIDE */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "translateZ(3px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              boxShadow: "0 20px 45px -16px rgba(15,23,42,0.4)",
            }}
          >
            <PhysicalCardFrontFace card={card} tokens={tokens} appearance={appearance} />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[18px] mix-blend-screen"
                style={{ backgroundImage: glareBg }}
              />
            )}
          </div>

          {/* BACK SIDE */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "rotateY(180deg) translateZ(3px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              boxShadow: "0 20px 45px -16px rgba(15,23,42,0.4)",
            }}
          >
            <PhysicalCardBackFace
              card={card}
              tokens={tokens}
              appearance={appearance}
              interactive={interactive}
              qrDataUrl={qrDataUrl}
            />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[18px] mix-blend-screen"
                style={{ backgroundImage: glareBg }}
              />
            )}
          </div>
        </motion.div>
      </div>

      {/* Subtle User Guidance & Accessible Controls */}
      {showControls && (
        <div className={cn("mt-2 flex w-full flex-col items-center gap-2.5", large ? "max-w-[500px]" : "max-w-[440px]")}>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div
              role="group"
              aria-label="Card side indicator"
              className="inline-flex items-center rounded-full border border-[#DECAA8] bg-[#FAF6EE] p-0.5 text-xs dark:border-border dark:bg-secondary"
            >
              <button
                type="button"
                onClick={showFront}
                aria-pressed={!backFacing}
                className={cn(
                  "rounded-full px-3 py-1 font-medium transition-colors",
                  !backFacing
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Front
              </button>
              <button
                type="button"
                onClick={showBack}
                aria-pressed={backFacing}
                className={cn(
                  "rounded-full px-3 py-1 font-medium transition-colors",
                  backFacing
                    ? "bg-[#101F3C] text-white dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Back
              </button>
            </div>
            <p className="text-center text-xs font-medium text-muted-foreground">
              Drag to explore your card · Tap to flip
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => rotateBy(-45)}
              aria-label="Rotate left"
            >
              <Undo2 className="size-3.5" /> Rotate Left
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => rotateBy(45)}
              aria-label="Rotate right"
            >
              <RotateCw className="size-3.5" /> Rotate Right
            </Button>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              onClick={flipCard}
              aria-label={backFacing ? "Flip card to front" : "Flip card to back"}
            >
              <FlipHorizontal className="size-3.5" /> Flip Card
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={resetView}
              aria-label="Reset view"
            >
              <RotateCcw className="size-3.5" /> Reset
            </Button>
            {!prefersReducedMotion && (
              <Button
                type="button"
                size="xs"
                variant={effectiveAutoRotate ? "default" : "ghost"}
                aria-pressed={effectiveAutoRotate}
                onClick={() => setAutoRotate((v) => !v)}
              >
                {effectiveAutoRotate ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                {effectiveAutoRotate ? "Pause" : "Auto-Rotate"}
              </Button>
            )}
          </div>

          {showOpenProfileAction && onOpenFullProfile && (
            <Button
              type="button"
              size="sm"
              className="mt-1 shadow-xs"
              onClick={onOpenFullProfile}
            >
              Open Full Profile <ArrowDown className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
