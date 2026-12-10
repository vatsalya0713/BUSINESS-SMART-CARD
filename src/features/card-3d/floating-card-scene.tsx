"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { RotateCcw, RotateCw, Smartphone } from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { publicCardUrl } from "@/config/site";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { cn } from "@/lib/utils";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { PhysicalCardBackFace } from "./card-back-face";
import { PhysicalCardFrontFace } from "./card-front-face";
import { CardMaterialRenderer } from "./card-material-renderer";
import { CardShadowRenderer } from "./card-shadow-renderer";
import { resolvePhysicalCardAppearance } from "./materials";

const HERO_SLAB_LAYERS = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function isBackSide(degY: number): boolean {
  const m = normalizeDeg(degY);
  return m > 90 && m < 270;
}

function fallbackTemplateFor(card: BusinessCard | CardPublicView): TemplateDefinition {
  return {
    id: card.templateId || "noir-luxe",
    slug: card.templateId || "noir-luxe",
    name: "Noir Luxe",
    category: "luxury",
    version: card.templateVersion ?? "1.0.0",
    baseRendererKey: card.templateId || "noir-luxe",
    tier: "premium",
    layout: "cover-centered",
    recommendedFor: ["consultant", "other"],
    supportedSections: ["about", "contact", "social"],
    tokens: DEFAULT_TEMPLATE_TOKENS,
    preview: {
      sampleCardId: card.id,
      thumbnailAccent: "#C69A43",
      description: "Matte black and gold foil visiting card",
      tags: ["Luxury", "3D"],
    },
    popularity: 95,
    createdAt: "2026-01-01",
    status: "published",
  };
}

/**
 * Photorealistic 3D Hero showcase scene:
 * 1. Matte Black & 24K Gold Foil foreground interactive 3D card (drag + click to flip)
 * 2. Companion rear physical card displaying QR code, NFC wave emblem & contacts
 * 3. Warm Ivory Marble & Champagne Gold pedestal with realistic contact shadows
 * 4. Modern titanium smartphone displaying the live digital profile
 */
export function FloatingCardScene({
  card,
  template,
  className,
}: {
  card: BusinessCard | CardPublicView;
  template?: TemplateDefinition | null;
  className?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);

  const matchedTemplate = useMemo(
    () => template ?? fallbackTemplateFor(card),
    [template, card],
  );

  // Foreground physical hero card always uses a signature matte-black + 24K gold foil luxury finish
  const physicalTokens = useMemo(
    () => resolveTokens(matchedTemplate, card.theme),
    [matchedTemplate, card.theme],
  );

  const luxuryAppearance = useMemo(
    () =>
      resolvePhysicalCardAppearance(matchedTemplate.id, physicalTokens, {
        ...card.theme,
        cardFinish: "gold-foil",
        cardMaterialPreset: "matte-black",
      }),
    [matchedTemplate.id, physicalTokens, card.theme],
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(publicCardUrl(card.slug), {
      width: 220,
      margin: 1,
      color: { dark: "#101F3C", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [card.slug]);

  const restX = prefersReducedMotion ? 0 : 7;
  const restY = prefersReducedMotion ? 0 : -14;

  const rawX = useMotionValue(restX);
  const rawY = useMotionValue(restY);
  const parallaxX = useMotionValue(0);
  const parallaxY = useMotionValue(0);
  const glareX = useMotionValue(34);
  const glareY = useMotionValue(24);

  const spring = { stiffness: 165, damping: 24, mass: 0.8 };
  const smoothX = useSpring(rawX, spring);
  const smoothY = useSpring(rawY, spring);
  const smoothPx = useSpring(parallaxX, { stiffness: 180, damping: 26 });
  const smoothPy = useSpring(parallaxY, { stiffness: 180, damping: 26 });

  const rotateX = useTransform([smoothX, smoothPy], ([rx, py]) =>
    prefersReducedMotion ? 0 : Number(rx) + Number(py),
  );
  const rotateY = useTransform([smoothY, smoothPx], ([ry, px]) =>
    Number(ry) + (prefersReducedMotion ? 0 : Number(px)),
  );
  const specularBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,244,214,0.34) 0%, rgba(198,154,67,0.12) 32%, transparent 64%)`;

  const dragRef = useRef({
    active: false,
    pointerId: null as number | null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    baseX: restX,
    baseY: restY,
  });

  const flipFrontBack = useCallback(() => {
    const currY = rawY.get();
    const targetY = isBackSide(currY) ? restY : restY + 180;
    rawX.set(restX);
    rawY.set(targetY);
    setIsFlipped(isBackSide(targetY));
  }, [rawX, rawY, restX, restY]);

  const resetAngle = useCallback(() => {
    parallaxX.set(0);
    parallaxY.set(0);
    rawX.set(restX);
    rawY.set(restY);
    setIsFlipped(false);
  }, [parallaxX, parallaxY, rawX, rawY, restX, restY]);

  function handleScenePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion || dragRef.current.active || e.pointerType === "touch") return;
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    parallaxX.set((nx - 0.5) * 14);
    parallaxY.set((0.5 - ny) * 10);
    glareX.set(Math.round(nx * 100));
    glareY.set(Math.round(ny * 100));
  }

  function handleScenePointerLeave() {
    if (dragRef.current.active) return;
    parallaxX.set(0);
    parallaxY.set(0);
    glareX.set(34);
    glareY.set(24);
  }

  function handleCardPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a")) return;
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
      // ignore in environments lacking pointer capture
    }
  }

  function handleCardPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const stepX = e.clientX - dragRef.current.lastX;
    const stepY = e.clientY - dragRef.current.lastY;
    dragRef.current.movedPx += Math.hypot(stepX, stepY);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    if (prefersReducedMotion || dragRef.current.movedPx < 4) return;

    const totalDx = e.clientX - dragRef.current.startX;
    const totalDy = e.clientY - dragRef.current.startY;
    const nextY = dragRef.current.baseY + totalDx * 0.65;
    const nextX = Math.max(-32, Math.min(32, dragRef.current.baseX - totalDy * 0.42));
    rawX.set(nextX);
    rawY.set(nextY);
    setIsFlipped(isBackSide(nextY));
  }

  function handleCardPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.movedPx;
    dragRef.current.active = false;
    try {
      if (dragRef.current.pointerId !== null) {
        e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
      }
    } catch {
      // ignore
    }
    if (moved < 6) {
      flipFrontBack();
    }
  }

  return (
    <div
      ref={sceneRef}
      data-testid="floating-card-scene"
      onPointerMove={handleScenePointerMove}
      onPointerLeave={handleScenePointerLeave}
      className={cn(
        "relative mx-auto flex w-full max-w-[600px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card via-ivory to-beige/75 p-4 shadow-xl sm:p-6 dark:from-card dark:via-background dark:to-midnight",
        className,
      )}
    >
      {/* Top scene studio header bar */}
      <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Live Studio Showcase
          </p>
          <p className="truncate text-sm font-semibold text-foreground">{card.name}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={flipFrontBack}
            aria-label="Flip hero physical card"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-2xs transition-colors hover:border-gold/70"
          >
            <RotateCw className="size-3 text-gold" />
            <span>{isFlipped ? "Front" : "Flip Card"}</span>
          </button>
          <button
            type="button"
            onClick={resetAngle}
            aria-label="Reset hero 3D card angle"
            className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-2xs transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-3" />
          </button>
        </div>
      </div>

      {/* Interactive Stage: 3D Cards + Pedestal + Smartphone */}
      <div className="relative grid w-full items-center gap-6 sm:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Marble Pedestal + Matte Black & Gold 3D Card Pair */}
        <div className="relative flex min-h-[290px] min-w-0 flex-col items-center justify-end pb-2 sm:min-h-[340px]">
          {/* Rear companion back-face physical card (shows QR + NFC emblem + contact details) */}
          <motion.div
            aria-hidden
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -4, 0], transition: { duration: 5.5, repeat: Infinity, ease: "easeInOut" } }
            }
            className="pointer-events-none absolute top-1 right-1 z-10 aspect-[1.75/1] w-[68%] max-w-[235px] overflow-hidden rounded-[14px] border border-gold/45 shadow-lg sm:right-2"
            style={{
              transform: "perspective(1000px) rotateX(10deg) rotateY(14deg) rotateZ(-4deg)",
            }}
          >
            <PhysicalCardBackFace
              card={card}
              tokens={physicalTokens}
              appearance={luxuryAppearance}
              interactive={false}
              qrDataUrl={qrDataUrl}
              compactPreview
            />
          </motion.div>

          {/* Foreground interactive matte-black 24K gold foil physical card */}
          <div
            data-testid="hero-physical-card-3d"
            data-flipped={isFlipped ? "true" : "false"}
            onPointerDown={handleCardPointerDown}
            onPointerMove={handleCardPointerMove}
            onPointerUp={handleCardPointerUp}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            style={{ perspective: "1200px", touchAction: "pan-y" }}
            className="relative z-20 mb-5 aspect-[1.75/1] w-[92%] max-w-[300px] cursor-grab select-none active:cursor-grabbing"
          >
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -6, 0], transition: { duration: 4.8, repeat: Infinity, ease: "easeInOut" } }
              }
              className="h-full w-full"
            >
              <motion.div
                style={{
                  transformStyle: "preserve-3d",
                  rotateX,
                  rotateY,
                  filter: "drop-shadow(0 22px 26px rgba(16, 31, 60, 0.34))",
                }}
                className="relative h-full w-full"
              >
                {!prefersReducedMotion &&
                  HERO_SLAB_LAYERS.map((z, i) => (
                    <div
                      key={z}
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-[18px]"
                      style={{
                        transform: `translateZ(${z}px)`,
                        backgroundColor: i % 2 === 0 ? "#080A0F" : "#D4AF37",
                        opacity: i === 2 ? 0.95 : 0.72,
                      }}
                    />
                  ))}

                {/* Front face */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-[18px]"
                  style={{
                    transform: "translateZ(3px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                >
                  <PhysicalCardFrontFace
                    card={card}
                    tokens={physicalTokens}
                    appearance={luxuryAppearance}
                    compactPreview
                  />
                  <CardMaterialRenderer
                    appearance={luxuryAppearance}
                    specularBg={specularBg}
                    reducedMotion={prefersReducedMotion}
                    roundedClass="rounded-[18px]"
                    insetRoundedClass="rounded-[12px]"
                    insetPaddingClass="inset-[6px]"
                  />
                </div>

                {/* Back face */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-[18px]"
                  style={{
                    transform: "rotateY(180deg) translateZ(3px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                >
                  <PhysicalCardBackFace
                    card={card}
                    tokens={physicalTokens}
                    appearance={luxuryAppearance}
                    interactive={false}
                    qrDataUrl={qrDataUrl}
                    compactPreview
                  />
                  <CardMaterialRenderer
                    appearance={luxuryAppearance}
                    specularBg={specularBg}
                    reducedMotion={prefersReducedMotion}
                    roundedClass="rounded-[18px]"
                    insetRoundedClass="rounded-[12px]"
                    insetPaddingClass="inset-[6px]"
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>

          <CardShadowRenderer variant="card" className="-mt-4 mb-1" />

          {/* Luxury Ivory Marble & Champagne Gold Pedestal */}
          <div aria-hidden className="relative z-10 w-[94%] max-w-[310px]">
            <div
              className="h-7 w-full rounded-[100%] border border-white/80 shadow-inner"
              style={{
                background:
                  "radial-gradient(ellipse at 45% 35%, #FFFFFF 0%, #F4EFE4 55%, #DFD5C2 100%)",
              }}
            />
            <div
              className="-mt-3.5 h-5 w-full rounded-b-[100%] border-t border-gold/40 shadow-md"
              style={{
                background:
                  "linear-gradient(90deg, #8B6520 0%, #E4C57A 26%, #C69A43 52%, #8B6520 78%, #DFBE72 100%)",
              }}
            />
            <CardShadowRenderer variant="pedestal" className="-mt-1" />
          </div>

          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            Drag to rotate • Click card to flip
          </p>
        </div>

        {/* Right: Sleek Titanium Smartphone displaying the active Digital Profile */}
        <div className="mx-auto w-full max-w-[230px]">
          <div className="overflow-hidden rounded-[2rem] border-[4px] border-[#1D2432] bg-card shadow-2xl ring-1 ring-gold/25">
            <div className="flex items-center justify-between border-b bg-navy px-3 py-1.5 text-[10px] text-white/90">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="size-3 text-gold-light" /> Live Profile
              </span>
              <span className="truncate font-mono text-[9px] text-gold-light">/{card.slug}</span>
            </div>
            <div className="h-[315px] overflow-y-auto scrollbar-none bg-card">
              <BusinessCardRenderer card={card} template={matchedTemplate} interactive={false} compact />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
