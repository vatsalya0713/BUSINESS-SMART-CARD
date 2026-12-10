"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import QRCode from "qrcode";

import { publicCardUrl } from "@/config/site";
import { cn } from "@/lib/utils";

import { PhysicalCardBackFace } from "../card-back-face";
import { PhysicalCardFrontFace } from "../card-front-face";
import { CardMaterialRenderer } from "../card-material-renderer";
import {
  INSTANT_SWIPE_LEFT,
  INSTANT_SWIPE_RIGHT,
  INSTANT_SWIPE_UP,
  SWIPE_LEFT_THRESHOLD,
  SWIPE_RIGHT_THRESHOLD,
  SWIPE_UP_THRESHOLD,
  getSlotGeometry,
  type PreparedTemplateEntry,
  type RecyclingState,
  type ViewportBand,
} from "./types";

export interface PhysicalTemplateCard3DProps {
  entry: PreparedTemplateEntry;
  slot: number;
  totalCount: number;
  band: ViewportBand;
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
 * Interactive physical 3D card inside the exhibition parade with realistic bevels,
 * material textures, Chromium-safe `preserve-3d` 180-deg flip, lazy scannable QR,
 * pointer swipe/tilt handling, and visible 3D front-to-back recycling arc.
 */
export function PhysicalTemplateCard3D({
  entry,
  slot,
  totalCount,
  band,
  isFlipped,
  recycling,
  prefersReducedMotion,
  dragOffset,
  onSelectFront,
  onFlipToggle,
  onCycleToBack,
  onCycleToFront,
  onDragDeltaChange,
}: PhysicalTemplateCard3DProps) {
  const isActive = slot === 0;
  const isRecycledToBack =
    !prefersReducedMotion && recycling?.id === entry.tpl.id && recycling.dir === "to-back";
  const isRecycledToFront =
    !prefersReducedMotion && recycling?.id === entry.tpl.id && recycling.dir === "to-front";

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 190, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 190, damping: 24 });

  const tiltY = useTransform(smoothX, [0, 1], [-8, 8]);
  const tiltX = useTransform(smoothY, [0, 1], [7, -7]);
  const specularBg = useTransform(
    [smoothX, smoothY],
    ([lx, ly]: number[]) =>
      `radial-gradient(circle at ${Math.round(lx * 100)}% ${Math.round(ly * 100)}%, rgba(255,255,255,${
        entry.appearance.specularIntensity + 0.16
      }) 0%, rgba(255,255,255,0.05) 44%, transparent 74%)`,
  );

  const [hovered, setHovered] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const qrUrl = useMemo(() => publicCardUrl(entry.card.slug), [entry.card.slug]);

  // Lazily generate real scannable QR only when active card flips to back face
  useEffect(() => {
    if (!isActive || !isFlipped || qrDataUrl) return;
    let mounted = true;
    QRCode.toDataURL(qrUrl, {
      width: 200,
      margin: 1,
      color: { dark: "#101F3C", light: "#FFFFFF" },
    })
      .then((dataUrl) => {
        if (mounted) setQrDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isActive, isFlipped, qrDataUrl, qrUrl]);

  const dragRef = useRef<{
    active: boolean;
    startedOnRear: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    moved: number;
    swiped: boolean;
  }>({
    active: false,
    startedOnRear: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    moved: 0,
    swiped: false,
  });

  const cardW = band === "desktop" ? 416 : band === "tablet" ? 344 : 284;
  const cardH = band === "desktop" ? 256 : band === "tablet" ? 214 : 176;
  const baseTop = band === "desktop" ? 36 : band === "tablet" ? 28 : 20;

  const frontGeom = getSlotGeometry(0, band);
  const targetGeom = getSlotGeometry(slot, band);
  const backGeom = getSlotGeometry(Math.max(0, totalCount - 1), band);
  const normalZIndex = Math.max(4, 62 - slot);

  const positionAnimate = isRecycledToBack
    ? {
        x: [frontGeom.x, frontGeom.x + 104, (frontGeom.x + backGeom.x) * 0.35, targetGeom.x],
        y: [frontGeom.y, frontGeom.y - 52, backGeom.y - 64, targetGeom.y],
        z: [frontGeom.z, frontGeom.z + 65, backGeom.z - 150, targetGeom.z],
        rotateY: [frontGeom.rotateY, frontGeom.rotateY + 20, -30, targetGeom.rotateY],
        rotateX: [frontGeom.rotateX, -6, 6, targetGeom.rotateX],
        rotateZ: [0, 5, -5, 0],
        scale: [1, 1.04, Math.max(0.68, targetGeom.scale * 0.96), targetGeom.scale],
        zIndex: [66, 66, 2, 2],
      }
    : isRecycledToFront
      ? {
          x: [backGeom.x, (frontGeom.x + backGeom.x) * 0.42, frontGeom.x + 90, frontGeom.x],
          y: [backGeom.y, backGeom.y - 62, frontGeom.y - 48, frontGeom.y],
          z: [backGeom.z, backGeom.z - 130, frontGeom.z + 65, frontGeom.z],
          rotateY: [backGeom.rotateY, -28, frontGeom.rotateY + 16, frontGeom.rotateY],
          rotateX: [backGeom.rotateX, 6, -5, frontGeom.rotateX],
          rotateZ: [0, -4, 4, 0],
          scale: [backGeom.scale, Math.max(0.72, backGeom.scale * 0.98), 1.03, 1],
          zIndex: [2, 2, 66, 66],
        }
      : {
          x: targetGeom.x + (isActive ? dragOffset.x : 0),
          y:
            targetGeom.y +
            (isActive ? dragOffset.y : 0) +
            (!isActive && hovered ? -8 : 0),
          z: targetGeom.z + (!isActive && hovered ? 18 : 0),
          rotateY: targetGeom.rotateY + (isActive ? dragOffset.x * 0.12 : 0),
          rotateX: targetGeom.rotateX + (isActive ? -dragOffset.y * 0.08 : 0),
          rotateZ: isActive ? dragOffset.x * 0.035 : 0,
          scale: targetGeom.scale,
          zIndex: normalZIndex,
        };

  const positionTransition = prefersReducedMotion
    ? { duration: 0 }
    : isRecycledToBack || isRecycledToFront
      ? {
          duration: 0.78,
          times: [0, 0.28, 0.7, 1],
          ease: [0.22, 1, 0.36, 1] as const,
        }
      : dragOffset.x !== 0 || dragOffset.y !== 0
        ? { type: "spring" as const, stiffness: 420, damping: 32 }
        : { type: "spring" as const, stiffness: 210, damping: 24, mass: 0.9 };

  function resetPointerTilt() {
    pointerX.set(0.5);
    pointerY.set(0.5);
    setHovered(false);
    onDragDeltaChange({ x: 0, y: 0 });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("a, button")) return;
    dragRef.current = {
      active: isActive,
      startedOnRear: !isActive,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: 0,
      swiped: false,
    };
    if (isActive) {
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic test events lacking native pointer capture
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
      pointerY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    }

    if (!isActive || !dragRef.current.active || dragRef.current.swiped) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.moved = Math.hypot(dx, dy);

    onDragDeltaChange({
      x: Math.max(-90, Math.min(120, dx * 0.65)),
      y: Math.max(-75, Math.min(45, dy * 0.55)),
    });

    if (dx >= INSTANT_SWIPE_RIGHT || dy <= INSTANT_SWIPE_UP) {
      dragRef.current.swiped = true;
      dragRef.current.active = false;
      onDragDeltaChange({ x: 0, y: 0 });
      onCycleToBack();
      return;
    }

    if (dx <= INSTANT_SWIPE_LEFT) {
      dragRef.current.swiped = true;
      dragRef.current.active = false;
      onDragDeltaChange({ x: 0, y: 0 });
      onCycleToFront();
    }
  }

  function finishPointerDrag(e: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    if (dragRef.current.pointerId !== null) {
      try {
        e.currentTarget.releasePointerCapture?.(dragRef.current.pointerId);
      } catch {
        // Ignore synthetic test events lacking native pointer capture
      }
    }

    const {
      active: wasActive,
      startedOnRear,
      swiped: alreadySwiped,
      startX,
      startY,
      moved: prevMoved,
    } = dragRef.current;

    dragRef.current.active = false;
    dragRef.current.startedOnRear = false;
    dragRef.current.pointerId = null;
    dragRef.current.swiped = false;
    dragRef.current.moved = 0;
    onDragDeltaChange({ x: 0, y: 0 });

    if (cancelled || alreadySwiped) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const moved = Math.max(prevMoved, Math.hypot(dx, dy));

    if (startedOnRear) {
      if (moved < 12 && !(e.target as HTMLElement).closest("a, button")) {
        onSelectFront(entry.tpl.id);
      }
      return;
    }

    if (!wasActive || !isActive) return;

    if (dx >= SWIPE_RIGHT_THRESHOLD || dy <= SWIPE_UP_THRESHOLD) {
      onCycleToBack();
      return;
    }

    if (dx <= SWIPE_LEFT_THRESHOLD) {
      onCycleToFront();
      return;
    }

    if (moved < 8 && !(e.target as HTMLElement).closest("a, button")) {
      onFlipToggle();
    }
  }

  return (
    <motion.div
      data-testid={`stacked-3d-card-${entry.tpl.id}`}
      data-active={isActive ? "true" : "false"}
      data-slot={slot}
      aria-label={`${entry.tpl.name} (${entry.tpl.tier}) template card`}
      style={{
        position: "absolute",
        left: "50%",
        top: baseTop,
        width: cardW,
        height: cardH,
        marginLeft: -cardW / 2,
        touchAction: isActive ? "none" : "auto",
      }}
      initial={false}
      animate={positionAnimate}
      transition={positionTransition}
      onPointerEnter={() => setHovered(true)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointerDrag(e, false)}
      onPointerCancel={(e) => finishPointerDrag(e, true)}
      onPointerLeave={resetPointerTilt}
      className={cn(
        "select-none",
        isActive ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
      )}
    >
      {/* Tilt + 3D perspective carrier — NO filter or opacity < 1 allowed here */}
      <motion.div
        style={{
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          rotateX: !prefersReducedMotion && isActive ? tiltX : 0,
          rotateY: !prefersReducedMotion && isActive ? tiltY : 0,
        }}
      >
        {/* Dedicated 180-degree front/back flip wrapper */}
        <motion.div
          initial={false}
          animate={{ rotateY: isActive && isFlipped ? 180 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 240, damping: 24 }
          }
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
          }}
        >
          {/* Physical card thickness edge rim */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[18px]"
            style={{
              transform: "translateZ(0px)",
              border: `2px solid ${entry.appearance.edgeColor}`,
              backgroundColor: entry.appearance.edgeColor,
            }}
          />

          {/* Front Face */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "translateZ(3px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: entry.appearance.frontBackground,
              boxShadow: isActive
                ? "0 24px 44px -12px rgba(16, 31, 60, 0.28), 0 8px 18px -6px rgba(169, 121, 54, 0.16), 0 0 0 1px rgba(16, 31, 60, 0.08)"
                : "0 16px 30px -12px rgba(16, 31, 60, 0.22), 0 0 0 1px rgba(16, 31, 60, 0.07)",
            }}
          >
            <PhysicalCardFrontFace
              card={entry.card}
              tokens={entry.tokens}
              appearance={entry.appearance}
              compactPreview={band === "mobile"}
            />
            <CardMaterialRenderer
              appearance={entry.appearance}
              specularBg={specularBg}
              reducedMotion={prefersReducedMotion}
            />
            {slot > 0 && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[18px] transition-opacity duration-300"
                style={{
                  backgroundColor: `rgba(16, 31, 60, ${Math.min(0.16, slot * 0.011)})`,
                }}
              />
            )}
          </div>

          {/* Back Face */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px]"
            style={{
              transform: "rotateY(180deg) translateZ(3px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: entry.appearance.backBackground,
              boxShadow:
                "0 24px 44px -12px rgba(16, 31, 60, 0.28), 0 0 0 1px rgba(16, 31, 60, 0.08)",
            }}
          >
            <PhysicalCardBackFace
              card={entry.card}
              tokens={entry.tokens}
              appearance={entry.appearance}
              interactive={isActive}
              qrDataUrl={qrDataUrl}
              compactPreview={band === "mobile"}
            />
            <CardMaterialRenderer
              appearance={entry.appearance}
              specularBg={specularBg}
              reducedMotion={prefersReducedMotion}
            />
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
