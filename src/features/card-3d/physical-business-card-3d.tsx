"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { LuArrowDown as ArrowDown, LuFlipHorizontal as FlipHorizontal, LuMaximize2 as Maximize2, LuPause as Pause, LuPlay as Play, LuRepeat as Repeat, LuRotateCcw as RotateCcw, LuRotateCw as RotateCw, LuUndo2 as Undo2, LuX as X, LuZoomIn as ZoomIn, LuZoomOut as ZoomOut } from "react-icons/lu";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { usePublicCardUrl } from "@/hooks/use-public-card-url";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { PhysicalCardBackFace } from "./card-back-face";
import { PhysicalCardFrontFace } from "./card-front-face";
import { CardMaterialRenderer } from "./card-material-renderer";
import { resolvePhysicalCardAppearance } from "./materials";

const CORE_SLAB_LAYERS = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5];
const MIN_CARD_ZOOM = 0.85;
const MAX_CARD_ZOOM = 1.4;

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

export interface PhysicalCardExternalPose {
  x: number;
  y: number;
  zoom: number;
  autoRotate: boolean;
  nonce: number;
}

export function PhysicalBusinessCard3D({
  card,
  template: providedTemplate,
  interactive = true,
  compact = false,
  large = false,
  showControls = true,
  showOpenProfileAction = false,
  variant = "default",
  externalPose,
  onOpenExpandedView,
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
  variant?: "default" | "luxury";
  externalPose?: PhysicalCardExternalPose;
  onOpenExpandedView?: () => void;
  onOpenFullProfile?: () => void;
  className?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [fetchedTemplate, setFetchedTemplate] = useState<TemplateDefinition | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const [rotationState, setRotationState] = useState({ x: 6, y: -10 });
  const [zoomLevel, setZoomLevel] = useState(1);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [expandedOpen, setExpandedOpen] = useState(false);
  const [modalPose, setModalPose] = useState<PhysicalCardExternalPose>({
    x: 6,
    y: -10,
    zoom: 1,
    autoRotate: false,
    nonce: 0,
  });
  const [isStageVisible, setIsStageVisible] = useState(true);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);

  const activeTouchPointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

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
  const rawZoom = useMotionValue(1);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const glarePctX = useMotionValue(35);
  const glarePctY = useMotionValue(25);

  const springConfig = { stiffness: 175, damping: 24, mass: 0.78 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothZoom = useSpring(rawZoom, { stiffness: 200, damping: 24, mass: 0.7 });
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

  const effectiveAutoRotate =
    (externalPose && externalPose.nonce > 0 ? externalPose.autoRotate : autoRotate) &&
    !prefersReducedMotion &&
    isStageVisible &&
    !isDocumentHidden;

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

  const commitZoom = useCallback(
    (nextZoom: number) => {
      const clamped = Math.round(Math.max(MIN_CARD_ZOOM, Math.min(MAX_CARD_ZOOM, nextZoom)) * 100) / 100;
      rawZoom.set(clamped);
      setZoomLevel(clamped);
    },
    [rawZoom],
  );

  // Sync motion values directly when driven by external modal controls (no synchronous setState in effect)
  useEffect(() => {
    if (!externalPose || externalPose.nonce === 0) return;
    const clampedZoom = Math.round(
      Math.max(MIN_CARD_ZOOM, Math.min(MAX_CARD_ZOOM, externalPose.zoom)) * 100,
    ) / 100;
    const clampedX = Math.max(-180, Math.min(180, prefersReducedMotion ? 0 : externalPose.x));
    rawZoom.set(clampedZoom);
    rawX.set(clampedX);
    rawY.set(externalPose.y);
  }, [externalPose, prefersReducedMotion, rawX, rawY, rawZoom]);

  const rotateBy = useCallback(
    (deltaY: number, deltaX = 0) => {
      setAutoRotate(false);
      commitRotation(rawX.get() + deltaX, rawY.get() + deltaY);
    },
    [commitRotation, rawX, rawY],
  );

  const resetView = useCallback(() => {
    setAutoRotate(false);
    tiltX.set(0);
    tiltY.set(0);
    glarePctX.set(35);
    glarePctY.set(25);
    commitZoom(1);
    commitRotation(prefersReducedMotion ? 0 : 6, prefersReducedMotion ? 0 : -10);
  }, [commitRotation, commitZoom, glarePctX, glarePctY, prefersReducedMotion, tiltX, tiltY]);

  // Pointer & touch gesture handlers (drag + pinch-to-zoom)
  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.pointerType === "touch") {
      activeTouchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchPointersRef.current.size === 2) {
        const pts = Array.from(activeTouchPointersRef.current.values());
        pinchStartRef.current = {
          dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
          zoom: rawZoom.get(),
        };
        dragRef.current.active = false;
        return;
      }
    }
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
    if (e.pointerType === "touch" && activeTouchPointersRef.current.has(e.pointerId)) {
      activeTouchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchPointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(activeTouchPointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (pinchStartRef.current.dist > 10) {
          commitZoom(pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist));
        }
        return;
      }
    }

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
    if (e.pointerType === "touch") {
      activeTouchPointersRef.current.delete(e.pointerId);
      if (activeTouchPointersRef.current.size < 2) {
        pinchStartRef.current = null;
      }
    }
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
  const isLuxury = variant === "luxury";
  const isAtelierIvoryStudio = matchedTemplate.id === "atelier" && !appearance.isDark;
  const isAuroraGoldStudio = matchedTemplate.id === "aurora" && appearance.isDark;
  const edgeColors = appearance.materialConfig.edgeLayerColors;

  function handleOpen3DInspector() {
    if (onOpenExpandedView) {
      onOpenExpandedView();
      return;
    }
    setModalPose({
      x: prefersReducedMotion ? 0 : rotationState.x,
      y: rotationState.y,
      zoom: 1.06,
      autoRotate: false,
      nonce: Date.now(),
    });
    setExpandedOpen(true);
  }

  return (
    <div
      className={cn("flex w-full flex-col items-center", className)}
      data-testid="physical-card-3d"
      data-variant={variant}
      data-side={backFacing ? "back" : "front"}
      data-rotate-x={rotationState.x}
      data-rotate-y={rotationState.y}
      data-zoom={zoomLevel}
      data-finish={appearance.finish}
      data-material={appearance.material}
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
    >
      {/* 3D Perspective Stage */}
      <div
        className={cn(
          "relative flex w-full items-center justify-center py-4 sm:py-6",
          compact ? "max-w-[330px]" : large ? "max-w-[340px] sm:max-w-[520px]" : "max-w-[330px] sm:max-w-[440px]",
        )}
        style={{ perspective: "1400px" }}
      >
        {/* Dynamic floor shadow reacting to angle */}
        <motion.div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -bottom-1 h-8 w-4/5 rounded-full blur-xl",
            isLuxury
              ? "bg-[radial-gradient(ellipse_at_center,rgba(198,161,90,0.28),rgba(0,0,0,0.85)_65%,transparent_85%)]"
              : "bg-slate-950/30 dark:bg-black/60",
          )}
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
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              rotateBy(0, 20);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              rotateBy(0, -20);
            } else if (e.key === "+" || e.key === "=") {
              e.preventDefault();
              commitZoom(zoomLevel + 0.15);
            } else if (e.key === "-") {
              e.preventDefault();
              commitZoom(zoomLevel - 0.15);
            } else if (e.key === "0") {
              e.preventDefault();
              resetView();
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              flipCard();
            }
          }}
          tabIndex={0}
          className={cn(
            "relative aspect-[1.75/1] w-full rounded-[18px] select-none outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15A]",
            isDragging ? "cursor-grabbing" : "cursor-grab",
          )}
          style={{
            touchAction: "pan-y",
            transformStyle: "preserve-3d",
            rotateX: finalRotateX,
            rotateY: finalRotateY,
            scale: prefersReducedMotion ? zoomLevel : smoothZoom,
          }}
        >
          {/* Extruded physical thickness layers & beveled chamfer rim */}
          {CORE_SLAB_LAYERS.map((zOffset, idx) => {
            const layerColor =
              edgeColors[idx % edgeColors.length] ??
              (idx % 2 === 0 ? appearance.edgeColor : appearance.edgeHighlightColor);
            const isOuterRim = idx === 0 || idx === CORE_SLAB_LAYERS.length - 1;
            return (
              <div
                key={zOffset}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[18px]"
                style={{
                  transform: `translateZ(${zOffset}px)`,
                  backgroundColor: layerColor,
                  border: `1px solid ${isOuterRim ? appearance.edgeHighlightColor : appearance.edgeColor}`,
                }}
              />
            );
          })}

          {/* FRONT SIDE */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "translateZ(5px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              boxShadow: isAtelierIvoryStudio
                ? "0 22px 46px -18px rgba(56,39,25,0.42)"
                : "0 24px 52px -18px rgba(0,0,0,0.65)",
            }}
          >
            <PhysicalCardFrontFace card={card} tokens={tokens} appearance={appearance} />
            <CardMaterialRenderer
              appearance={appearance}
              reducedMotion={prefersReducedMotion}
            />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-[18px]",
                  isAtelierIvoryStudio ? "mix-blend-soft-light" : "mix-blend-screen",
                )}
                style={{ backgroundImage: glareBg }}
              />
            )}
          </div>

          {/* BACK SIDE */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "rotateY(180deg) translateZ(5px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              boxShadow: isAtelierIvoryStudio
                ? "0 22px 46px -18px rgba(56,39,25,0.42)"
                : "0 24px 52px -18px rgba(0,0,0,0.65)",
            }}
          >
            <PhysicalCardBackFace
              card={card}
              tokens={tokens}
              appearance={appearance}
              interactive={interactive}
              qrDataUrl={qrDataUrl}
            />
            <CardMaterialRenderer
              appearance={appearance}
              reducedMotion={prefersReducedMotion}
            />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-[18px]",
                  isAtelierIvoryStudio ? "mix-blend-soft-light" : "mix-blend-screen",
                )}
                style={{ backgroundImage: glareBg }}
              />
            )}
          </div>
        </motion.div>
      </div>

      {/* Subtle User Guidance & Accessible Controls */}
      {showControls &&
        (isLuxury ? (
          <div className={cn("mt-1 flex w-full flex-col items-center gap-3", large ? "max-w-[520px]" : "max-w-[440px]")}>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <div
                role="group"
                aria-label="Card side indicator"
                className={cn(
                  "inline-flex items-center rounded-full border p-0.5 text-xs",
                  isAtelierIvoryStudio
                    ? "border-[#C6A46A]/65 bg-[#FAF7F0] shadow-2xs"
                    : "border-[#C6A15A]/40 bg-[#15171D]",
                )}
              >
                <button
                  type="button"
                  onClick={showFront}
                  aria-pressed={!backFacing}
                  className={cn(
                    "rounded-full px-3 py-1 font-medium transition-colors",
                    !backFacing
                      ? isAtelierIvoryStudio
                        ? "bg-[#382719] text-[#FAF7F0]"
                        : "bg-[#C6A15A] text-[#090B10]"
                      : isAtelierIvoryStudio
                        ? "text-[#827464] hover:text-[#382719]"
                        : "text-[#A7A7A7] hover:text-white",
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
                      ? isAtelierIvoryStudio
                        ? "bg-[#382719] text-[#FAF7F0]"
                        : "bg-[#C6A15A] text-[#090B10]"
                      : isAtelierIvoryStudio
                        ? "text-[#827464] hover:text-[#382719]"
                        : "text-[#A7A7A7] hover:text-white",
                  )}
                >
                  Back
                </button>
              </div>
              <p className={cn("text-center text-xs", isAtelierIvoryStudio ? "text-[#827464]" : "text-[#A7A7A7]")}>
                Drag to rotate · Pinch or zoom · Tap to flip
              </p>
            </div>

            {/* 3 Compact Primary Luxury Controls */}
            <div className="grid w-full max-w-[390px] grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={resetView}
                aria-label="Reset view"
                className={cn(
                  "h-9 px-3 text-xs font-medium",
                  isAtelierIvoryStudio
                    ? "border-[#C6A46A]/70 bg-[#FAF7F0] text-[#382719] shadow-xs hover:border-[#B18A4A] hover:bg-white hover:text-[#241A14]"
                    : "border-[#C6A15A]/40 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white",
                )}
              >
                <RotateCcw className={cn("size-3.5", isAtelierIvoryStudio ? "text-[#B18A4A]" : "text-[#C6A15A]")} />
                <span>Reset</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={flipCard}
                aria-label={backFacing ? "Flip card to front" : "Flip card to back"}
                className={cn(
                  "h-9 px-3 text-xs font-medium",
                  isAtelierIvoryStudio
                    ? "border-[#C6A46A] bg-[#F2E7D4] text-[#382719] shadow-xs hover:border-[#B18A4A] hover:bg-[#FAF7F0] hover:text-[#241A14]"
                    : "border-[#C6A15A]/55 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white",
                )}
              >
                <Repeat className={cn("size-3.5", isAtelierIvoryStudio ? "text-[#B18A4A]" : "text-[#E8C982]")} />
                <span>Flip Card</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleOpen3DInspector}
                aria-label="Open 3D view"
                className={cn(
                  "h-9 px-3 text-xs font-medium",
                  isAtelierIvoryStudio
                    ? "border-[#C6A46A]/70 bg-[#FAF7F0] text-[#382719] shadow-xs hover:border-[#B18A4A] hover:bg-white hover:text-[#241A14]"
                    : "border-[#C6A15A]/40 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white",
                )}
              >
                <Maximize2 className={cn("size-3.5", isAtelierIvoryStudio ? "text-[#B18A4A]" : "text-[#C6A15A]")} />
                <span>{isAtelierIvoryStudio || isAuroraGoldStudio ? "3D Live" : "3D View"}</span>
              </Button>
            </div>

            {showOpenProfileAction && onOpenFullProfile && (
              <Button
                type="button"
                size="sm"
                className="mt-1 bg-[#C6A15A] text-[#090B10] hover:bg-[#E8C982]"
                onClick={onOpenFullProfile}
              >
                Open Full Profile <ArrowDown className="size-3.5" />
              </Button>
            )}
          </div>
        ) : (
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
        ))}

      {/* Focused 3D View Inspection Dialog */}
      {isLuxury && !onOpenExpandedView && (
        <Dialog open={expandedOpen} onOpenChange={setExpandedOpen}>
          <DialogContent
            showCloseButton={false}
            data-testid="card-3d-expanded-modal"
            className="max-h-[94vh] overflow-y-auto border-[#C6A15A]/45 bg-[#090B10] p-5 text-white sm:max-w-3xl sm:p-7"
          >
            <DialogHeader className="flex flex-row items-start justify-between gap-4 border-b border-[#C6A15A]/20 pb-4 text-left">
              <div>
                <DialogTitle className="font-editorial text-xl text-white">
                  3D Studio Inspection · {card.profile.fullName}
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs text-[#A7A7A7]">
                  Drag 360° in any direction to inspect card bevels, metallic foil, edge thickness, and reverse QR code.
                </DialogDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setExpandedOpen(false)}
                aria-label="Close 3D studio view"
                className="h-8 shrink-0 border-[#C6A15A]/40 bg-[#15171D] px-2.5 text-xs text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
              >
                <X className="size-3.5 text-[#C6A15A]" /> Close
              </Button>
            </DialogHeader>

            <div className="flex flex-col items-center rounded-2xl border border-[#C6A15A]/25 bg-[radial-gradient(circle_at_50%_40%,#171B24_0%,#0B0D13_72%,#07080C_100%)] px-4 py-6 sm:px-8 sm:py-8">
              <PhysicalBusinessCard3D
                card={card}
                template={matchedTemplate}
                interactive={interactive}
                large
                showControls={false}
                externalPose={modalPose}
              />

              {/* Angle Presets + Zoom + Auto-Rotate */}
              <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setModalPose((prev) => ({
                      x: prefersReducedMotion ? 0 : 6,
                      y: prefersReducedMotion ? 0 : -10,
                      zoom: 1,
                      autoRotate: false,
                      nonce: prev.nonce + 1,
                    }))
                  }
                  className="border-[#C6A15A]/35 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
                >
                  <RotateCcw className="size-3 text-[#C6A15A]" /> Reset
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setModalPose((prev) => ({
                      x: prefersReducedMotion ? 0 : 4,
                      y: isBackSideFacing(prev.y) ? (prefersReducedMotion ? 0 : -8) : 180,
                      zoom: prev.zoom,
                      autoRotate: false,
                      nonce: prev.nonce + 1,
                    }))
                  }
                  className="border-[#C6A15A]/50 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
                >
                  <Repeat className="size-3 text-[#E8C982]" /> Flip Card
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setModalPose((prev) => ({
                      x: 6,
                      y: 78,
                      zoom: prev.zoom,
                      autoRotate: false,
                      nonce: prev.nonce + 1,
                    }))
                  }
                  className="border-[#C6A15A]/35 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
                >
                  Inspect Edge
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setModalPose((prev) => ({
                      x: 16,
                      y: -24,
                      zoom: prev.zoom,
                      autoRotate: false,
                      nonce: prev.nonce + 1,
                    }))
                  }
                  className="border-[#C6A15A]/35 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white"
                >
                  Studio Tilt
                </Button>
                <div className="inline-flex items-center gap-1 rounded-md border border-[#C6A15A]/35 bg-[#15171D] px-1.5 py-0.5 text-xs">
                  <button
                    type="button"
                    aria-label="Zoom out 3D card"
                    onClick={() =>
                      setModalPose((prev) => ({
                        ...prev,
                        zoom: Math.round(Math.max(MIN_CARD_ZOOM, prev.zoom - 0.15) * 100) / 100,
                        nonce: prev.nonce + 1,
                      }))
                    }
                    disabled={modalPose.zoom <= MIN_CARD_ZOOM}
                    className="p-1 text-[#C6A15A] hover:text-[#E8C982] disabled:opacity-40"
                  >
                    <ZoomOut className="size-3.5" />
                  </button>
                  <span className="min-w-10 text-center font-mono text-[11px] text-white">
                    {Math.round(modalPose.zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    aria-label="Zoom in 3D card"
                    onClick={() =>
                      setModalPose((prev) => ({
                        ...prev,
                        zoom: Math.round(Math.min(MAX_CARD_ZOOM, prev.zoom + 0.15) * 100) / 100,
                        nonce: prev.nonce + 1,
                      }))
                    }
                    disabled={modalPose.zoom >= MAX_CARD_ZOOM}
                    className="p-1 text-[#C6A15A] hover:text-[#E8C982] disabled:opacity-40"
                  >
                    <ZoomIn className="size-3.5" />
                  </button>
                </div>
                {!prefersReducedMotion && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    aria-pressed={modalPose.autoRotate}
                    onClick={() =>
                      setModalPose((prev) => ({
                        ...prev,
                        autoRotate: !prev.autoRotate,
                        nonce: prev.nonce + 1,
                      }))
                    }
                    className={cn(
                      "border-[#C6A15A]/35 bg-[#15171D] text-white hover:border-[#E8C982] hover:bg-[#1B1E27] hover:text-white",
                      modalPose.autoRotate && "border-[#E8C982] bg-[#C6A15A] text-[#090B10] hover:bg-[#D8B46A]",
                    )}
                  >
                    {modalPose.autoRotate ? <Pause className="size-3" /> : <Play className="size-3" />}
                    {modalPose.autoRotate ? "Pause" : "Auto-Rotate"}
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
