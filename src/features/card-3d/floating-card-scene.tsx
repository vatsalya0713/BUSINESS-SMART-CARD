"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { LuRotateCcw as RotateCcw, LuRotateCw as RotateCw } from "react-icons/lu";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { publicCardUrl } from "@/config/site";
import { DEFAULT_TEMPLATE_TOKENS, resolveTokens } from "@/features/templates/tokens";
import { cn } from "@/lib/utils";
import type { BusinessCard, CardPublicView, TemplateDefinition } from "@/types";

import { PhysicalCardBackFace } from "./card-back-face";
import { PhysicalCardFrontFace } from "./card-front-face";
import { CardMaterialRenderer } from "./card-material-renderer";
import { CardShadowRenderer } from "./card-shadow-renderer";
import { resolvePhysicalCardAppearance } from "./materials";
import { TitaniumSmartphonePreview } from "./titanium-smartphone-preview";

const HERO_SLAB_LAYERS = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5];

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
  const [specularActive, setSpecularActive] = useState(false);

  const matchedTemplate = useMemo(
    () => template ?? fallbackTemplateFor(card),
    [template, card],
  );

  // Ultra-premium studio finish: deep obsidian matte black + luminous 24K champagne-gold foil & bevels,
  // while preserving each preset's bespoke medical / estate / atelier emblem & engraved layout geometry.
  const physicalTokens = useMemo(
    () => resolveTokens(matchedTemplate, card.theme),
    [matchedTemplate, card.theme],
  );

  const cardAppearance = useMemo(() => {
    const base = resolvePhysicalCardAppearance(matchedTemplate.id, physicalTokens, card.theme);
    const obsidianGold = resolvePhysicalCardAppearance("noir-luxe", physicalTokens, {
      ...card.theme,
      cardFinish: "gold-foil",
      cardMaterialPreset: "matte-black",
    });
    return {
      ...obsidianGold,
      layoutVariant: base.layoutVariant,
      badgeTag: base.badgeTag,
      isDark: true,
      textColor: "#FFFFFF",
      mutedTextColor: "#B9C0CC",
      accentColor: "#E8C66A",
      innerBorderColor: "rgba(232, 198, 106, 0.42)",
      edgeColor: "#0B0D12",
      edgeHighlightColor: "#E5C158",
      qrPlateBg: "#FFFFFF",
      qrPlateBorder: "rgba(232, 198, 106, 0.72)",
      materialConfig: {
        ...obsidianGold.materialConfig,
        foilColor: "#E8C66A",
      },
    };
  }, [matchedTemplate.id, physicalTokens, card.theme]);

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
    setSpecularActive(true);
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
    setSpecularActive(false);
    parallaxX.set(0);
    parallaxY.set(0);
    glareX.set(34);
    glareY.set(24);
  }

  function handleCardPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a")) return;
    setSpecularActive(true);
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
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Live Studio Showcase
            </p>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C69A43]/40 bg-[#101F3C] px-2.5 py-0.5 text-[9.5px] font-semibold text-[#E8C66A]">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
              {matchedTemplate.name} · 24K Gold
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{card.name}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={flipFrontBack}
            aria-label="Flip hero physical card"
            className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-2xs transition-colors hover:border-gold hover:bg-ivory dark:hover:bg-secondary"
          >
            <RotateCw className="size-3 text-gold" />
            <span>{isFlipped ? "Front" : "Flip Card"}</span>
          </button>
          <button
            type="button"
            onClick={resetAngle}
            aria-label="Reset hero 3D card angle"
            className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-2xs transition-colors hover:border-gold/60 hover:text-foreground"
          >
            <RotateCcw className="size-3" />
          </button>
        </div>
      </div>

      {/* Interactive Stage: 3D Cards + Pedestal + Smartphone */}
      <div className="relative grid w-full items-center gap-6 sm:grid-cols-[1.16fr_0.84fr]">
        {/* Left: Marble Pedestal + Template Physical 3D Card Pair */}
        <div className="relative flex min-h-[305px] min-w-0 flex-col items-center justify-end pb-2 sm:min-h-[355px]">
          {/* Rear companion back-face physical card (positioned cleanly at upper-right to show QR + Phone + WhatsApp) */}
          <motion.div
            aria-hidden
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -4, 0], transition: { duration: 5.5, repeat: Infinity, ease: "easeInOut" } }
            }
            className="pointer-events-none absolute top-0 right-0 z-10 aspect-[1.75/1] w-[66%] max-w-[235px] overflow-hidden rounded-[15px] shadow-[0_18px_36px_-14px_rgba(16,31,60,0.28)]"
            style={{
              transform: "perspective(1050px) rotateX(8deg) rotateY(15deg) rotateZ(4deg)",
              border: `1.5px solid ${cardAppearance.edgeHighlightColor}`,
            }}
          >
            <PhysicalCardBackFace
              card={card}
              tokens={physicalTokens}
              appearance={cardAppearance}
              interactive={false}
              qrDataUrl={qrDataUrl}
              compactPreview
            />
          </motion.div>

          {/* Foreground interactive physical 3D card */}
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
            className="relative z-20 mt-10 mb-5 aspect-[1.75/1] w-[95%] max-w-[326px] cursor-grab select-none active:cursor-grabbing"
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
                data-preserve-3d-volume="true"
                style={{
                  transformStyle: "preserve-3d",
                  rotateX,
                  rotateY,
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
                        border: `2px solid ${i % 2 === 0 ? cardAppearance.edgeColor : cardAppearance.edgeHighlightColor}`,
                        backgroundColor: i % 2 === 0 ? cardAppearance.edgeColor : cardAppearance.edgeHighlightColor,
                      }}
                    />
                  ))}

                {/* Front face */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-[18px]"
                  style={{
                    transform: "translateZ(5px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    boxShadow: "0 24px 44px -14px rgba(16, 31, 60, 0.36)",
                  }}
                >
                  <PhysicalCardFrontFace
                    card={card}
                    tokens={physicalTokens}
                    appearance={cardAppearance}
                    compactPreview
                  />
                  <CardMaterialRenderer
                    appearance={cardAppearance}
                    specularBg={specularBg}
                    specularActive={specularActive}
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
                    transform: "rotateY(180deg) translateZ(5px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    boxShadow: "0 24px 44px -14px rgba(16, 31, 60, 0.36)",
                  }}
                >
                  <PhysicalCardBackFace
                    card={card}
                    tokens={physicalTokens}
                    appearance={cardAppearance}
                    interactive={false}
                    qrDataUrl={qrDataUrl}
                    compactPreview
                  />
                  <CardMaterialRenderer
                    appearance={cardAppearance}
                    specularBg={specularBg}
                    specularActive={specularActive}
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
          <div aria-hidden className="relative z-10 w-[94%] max-w-[320px]">
            <div
              className="h-7 w-full rounded-[100%] border border-white/85 shadow-[inset_0_2px_8px_rgba(16,31,60,0.08)]"
              style={{
                background:
                  "radial-gradient(ellipse at 42% 32%, #FFFFFF 0%, #F7F2E8 56%, #E2D8C4 100%)",
              }}
            />
            <div
              className="-mt-3.5 h-4 w-full rounded-b-[100%] border-t border-gold/55 shadow-md"
              style={{
                background:
                  "linear-gradient(90deg, #8B6520 0%, #E7CA82 26%, #C69A43 52%, #8B6520 78%, #E0C177 100%)",
              }}
            />
            <CardShadowRenderer variant="pedestal" className="-mt-1" />
          </div>

          <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
            Drag to rotate · Click card to flip
          </p>
        </div>

        {/* Right: Brushed Titanium Smartphone displaying the complete Digital Profile */}
        <TitaniumSmartphonePreview
          card={card}
          template={matchedTemplate}
          qrDataUrl={qrDataUrl}
          prefersReducedMotion={prefersReducedMotion}
          ultraPremium
        />
      </div>
    </div>
  );
}
