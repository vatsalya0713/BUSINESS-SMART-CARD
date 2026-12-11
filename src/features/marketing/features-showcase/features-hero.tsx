"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { LuArrowRight as ArrowRight, LuAward as Award, LuLayers as Layers, LuRotateCcw as RotateCcw, LuRotateCw as RotateCw, LuShieldCheck as ShieldCheck } from "react-icons/lu";
import QRCode from "qrcode";

import { Button } from "@/components/ui/button";
import { publicCardUrl } from "@/config/site";
import { PhysicalCardBackFace } from "@/features/card-3d/card-back-face";
import { PhysicalCardFrontFace } from "@/features/card-3d/card-front-face";
import { CardMaterialRenderer } from "@/features/card-3d/card-material-renderer";
import { resolvePhysicalCardAppearance } from "@/features/card-3d/materials";
import { getMarketplaceSampleCard } from "@/features/card-3d/sample-preview-data";
import { TitaniumSmartphonePreview } from "@/features/card-3d/titanium-smartphone-preview";
import { resolveTokens } from "@/features/templates/tokens";
import type { CardPublicView, TemplateDefinition } from "@/types";

import { LUXURY_EASE, useViewportVisibility } from "./motion-utils";

const HERO_ANCHORS = [
  { href: "#cards", label: "Digital Cards" },
  { href: "#templates", label: "16+ Templates" },
  { href: "#qr", label: "Smart QR" },
  { href: "#leads", label: "Lead Inbox" },
  { href: "#analytics", label: "Analytics" },
  { href: "#teams", label: "Teams" },
  { href: "#nfc", label: "NFC Cards" },
] as const;

const EDGE_LAYERS = [-2.4, -1.2, 0, 1.2, 2.4] as const;

export interface ProductShowcase3DProps {
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}

const SHOWCASE_TEMPLATE_OPTIONS = [
  { id: "noir-luxe", label: "Noir Luxe · Gold Foil" },
  { id: "clinic-care", label: "Clinic Care · Pearl" },
  { id: "estate-prime", label: "Estate Prime · Ivory" },
] as const;

/**
 * Interactive hero product composition combining a physical 3D visiting card on a
 * Calacatta marble + champagne-gold pedestal alongside the live Titanium smartphone profile.
 */
export function ProductShowcase3D({ templates, sampleCards }: ProductShowcase3DProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);
  const inView = useViewportVisibility(stageRef);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("noir-luxe");
  const [isFlipped, setIsFlipped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? templates[0],
    [templates, selectedTemplateId],
  );

  const resolvedCard = useMemo(
    () => (activeTemplate ? getMarketplaceSampleCard(activeTemplate, sampleCards) : null),
    [activeTemplate, sampleCards],
  );

  const tokens = useMemo(
    () => (activeTemplate && resolvedCard ? resolveTokens(activeTemplate, resolvedCard.theme) : null),
    [activeTemplate, resolvedCard],
  );

  const appearance = useMemo(
    () =>
      activeTemplate && tokens && resolvedCard
        ? resolvePhysicalCardAppearance(activeTemplate.id, tokens, resolvedCard.theme)
        : null,
    [activeTemplate, tokens, resolvedCard],
  );

  useEffect(() => {
    if (!resolvedCard) return;
    let active = true;
    QRCode.toDataURL(publicCardUrl(resolvedCard.slug), {
      width: 180,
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
  }, [resolvedCard]);

  const pointerX = useMotionValue(0.35);
  const pointerY = useMotionValue(0.35);
  const smoothX = useSpring(pointerX, { stiffness: 170, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 170, damping: 24 });

  const tiltY = useTransform(smoothX, [0, 1], [-12, 12]);
  const tiltX = useTransform(smoothY, [0, 1], [8, -8]);
  const specularBg = useTransform([smoothX, smoothY], ([lx, ly]: number[]) => {
    const intensity = appearance?.specularIntensity ?? 0.36;
    return `radial-gradient(circle at ${Math.round(lx * 100)}% ${Math.round(
      ly * 100,
    )}%, rgba(255,255,255,${Math.min(0.62, intensity + 0.14).toFixed(2)}) 0%, transparent 66%)`;
  });

  if (!activeTemplate || !resolvedCard || !tokens || !appearance) {
    return null;
  }

  const [outerEdge, coreEdge, innerEdge] = appearance.materialConfig.edgeLayerColors;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
      pointerY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    }
  }

  return (
    <div
      ref={stageRef}
      data-testid="features-product-showcase-3d"
      className="relative mx-auto w-full min-w-0 max-w-[600px] overflow-hidden rounded-[28px] border border-[#E9DDCC] bg-[#FFFDF9]/95 p-4 shadow-[0_28px_64px_-28px_rgba(16,31,60,0.22)] sm:p-6 dark:border-border dark:bg-card"
    >
      {/* Top studio header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9DDCC]/80 pb-3 dark:border-border">
        <div className="flex flex-wrap items-center gap-1.5">
          {SHOWCASE_TEMPLATE_OPTIONS.map((opt) => {
            const active = selectedTemplateId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedTemplateId(opt.id);
                  setIsFlipped(false);
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "border-[#E9DDCC] bg-[#F7F4ED] text-[#252525] hover:border-[#C69A43] dark:border-border dark:bg-secondary dark:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            aria-label="Flip features hero physical card"
            className="inline-flex items-center gap-1 rounded-full border border-[#E9DDCC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#101F3C] transition hover:border-[#C69A43] dark:border-border dark:bg-secondary dark:text-foreground"
          >
            <RotateCw className="size-3 text-[#C69A43]" />
            {isFlipped ? "Front" : "Flip"}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsFlipped(false);
              pointerX.set(0.35);
              pointerY.set(0.35);
            }}
            aria-label="Reset features hero card"
            className="inline-flex size-7 items-center justify-center rounded-full border border-[#E9DDCC] bg-white text-[#81786D] transition hover:border-[#C69A43] hover:text-[#101F3C] dark:border-border dark:bg-secondary"
          >
            <RotateCcw className="size-3" />
          </button>
        </div>
      </div>

      {/* Two-element Product Composition: Physical 3D Card on Marble + Live Titanium Phone */}
      <div className="mt-4 grid min-w-0 items-center gap-5 sm:grid-cols-[1.06fr_0.94fr]">
        {/* Left: Floating Physical Business Smart Card on Calacatta Marble Pedestal */}
        <div className="relative flex min-w-0 flex-col items-center pt-2">
          <div
            data-testid="features-hero-card-3d"
            data-flipped={isFlipped ? "true" : "false"}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => {
              setHovered(false);
              pointerX.set(0.35);
              pointerY.set(0.35);
            }}
            onPointerMove={handlePointerMove}
            onClick={() => setIsFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            aria-label="Interactive 3D Business Smart Card preview. Click to flip."
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
            style={{ perspective: "1300px" }}
            className="relative z-20 aspect-[1.75/1] w-full max-w-[300px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A43]"
          >
            <motion.div
              animate={
                prefersReducedMotion || !inView
                  ? undefined
                  : { y: [0, -5, 0], transition: { duration: 4.8, repeat: Infinity, ease: "easeInOut" } }
              }
              className="h-full w-full"
            >
              {/* Keep strictly free of CSS filter/opacity so preserve-3d never flattens */}
              <motion.div
                data-preserve-3d-volume="true"
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 220, damping: 24 }
                }
                style={{
                  transformStyle: "preserve-3d",
                  rotateX: prefersReducedMotion ? 0 : tiltX,
                  rotateZ: 0,
                  rotateY: isFlipped ? 180 : prefersReducedMotion ? 0 : tiltY,
                }}
                className="relative h-full w-full"
              >
                {!prefersReducedMotion &&
                  EDGE_LAYERS.map((z, idx) => (
                    <div
                      key={z}
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-[18px]"
                      style={{
                        transform: `translateZ(${z}px)`,
                        border: `2.5px solid ${idx === 2 ? coreEdge : idx === 0 || idx === 4 ? outerEdge : innerEdge}`,
                        backgroundColor: "transparent",
                      }}
                    />
                  ))}

                {/* Front Side */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-[18px]"
                  style={{
                    transform: "translateZ(3.2px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    boxShadow: "0 22px 38px -14px rgba(16, 31, 60, 0.34)",
                  }}
                >
                  <PhysicalCardFrontFace
                    card={resolvedCard}
                    tokens={tokens}
                    appearance={appearance}
                    compactPreview
                    surfaceMode="exhibition"
                  />
                  <CardMaterialRenderer
                    appearance={appearance}
                    specularBg={specularBg}
                    specularActive={hovered}
                    reducedMotion={prefersReducedMotion}
                    roundedClass="rounded-[18px]"
                    insetRoundedClass="rounded-[12px]"
                    insetPaddingClass="inset-[6px]"
                  />
                </div>

                {/* Back Side */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-[18px]"
                  style={{
                    transform: "rotateY(180deg) translateZ(3.2px)",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    boxShadow: "0 22px 38px -14px rgba(16, 31, 60, 0.34)",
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
                  <CardMaterialRenderer
                    appearance={appearance}
                    specularBg={specularBg}
                    specularActive={hovered}
                    reducedMotion={prefersReducedMotion}
                    roundedClass="rounded-[18px]"
                    insetRoundedClass="rounded-[12px]"
                    insetPaddingClass="inset-[6px]"
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Sculpted Marble + Champagne Gold Pedestal */}
          <div aria-hidden className="relative z-10 -mt-3 w-[94%] max-w-[290px]">
            <div
              className="h-8 w-full rounded-[100%] pb-1.5 shadow-[0_18px_30px_-14px_rgba(16,31,60,0.34)]"
              style={{
                background:
                  "linear-gradient(90deg, #9A6D30 0%, #E7C882 22%, #C69A43 50%, #EED492 78%, #9A6D30 100%)",
              }}
            >
              <div
                className="relative h-full w-full overflow-hidden rounded-[100%] border border-white/90"
                style={{
                  background:
                    "radial-gradient(ellipse 75% 88% at 50% 40%, #FFFFFF 0%, #FAF6EF 50%, #EAE0CF 100%)",
                }}
              >
                <div
                  className="mx-auto mt-1 h-2.5 w-[68%] rounded-[100%] blur-[2px]"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(16,31,60,0.32) 0%, transparent 78%)",
                  }}
                />
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-center text-[11px] font-medium text-[#81786D] dark:text-muted-foreground">
            {appearance.finishLabel} · Click card to flip
          </p>
        </div>

        {/* Right: Smartphone displaying matching digital identity */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.55, delay: 0.12, ease: LUXURY_EASE }}
          className="flex justify-center"
        >
          <TitaniumSmartphonePreview
            card={resolvedCard}
            template={activeTemplate}
            qrDataUrl={qrDataUrl}
            prefersReducedMotion={prefersReducedMotion}
            className="max-w-[232px]"
          />
        </motion.div>
      </div>
    </div>
  );
}

/**
 * Editorial luxury two-column hero for the Business Smart Card Features page.
 */
export function FeaturesHero({ templates, sampleCards }: ProductShowcase3DProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section className="relative overflow-x-clip border-b border-[#E9DDCC] bg-gradient-to-b from-[#F7F4ED] via-[#FFF9F1] to-[#F7F4ED] pt-10 pb-14 sm:pt-14 sm:pb-18 dark:border-border dark:from-background dark:via-background dark:to-background">
      {/* Subtle architectural curved wave lines */}
      <svg
        aria-hidden
        viewBox="0 0 1440 480"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55 dark:opacity-15"
      >
        <path
          d="M-60,340 C260,210 610,410 1020,220 C1210,130 1350,150 1500,190"
          fill="none"
          stroke="#C69A43"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        <path
          d="M-80,410 C310,300 680,450 1120,295 C1280,240 1390,260 1500,280"
          fill="none"
          stroke="#E2D2BA"
          strokeWidth="1.1"
        />
      </svg>

      <div className="container-page relative z-10 grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        {/* Left: Editorial Copy & Capabilities Overview */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, ease: LUXURY_EASE }}
          className="min-w-0 max-w-xl"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C69A43]/50 bg-[#FFFCF7] px-3.5 py-1 text-[11px] font-semibold tracking-[0.18em] text-[#101F3C] uppercase shadow-2xs dark:bg-card dark:text-gold-light">
            <Layers className="size-3.5 text-[#C69A43]" />
            Platform Capabilities
          </div>

          <h1 className="font-heading mt-4 text-4xl leading-[1.08] font-medium tracking-tight text-[#101F3C] sm:text-5xl dark:text-foreground">
            Built for every step of{" "}
            <span className="text-[#C69A43] italic underline decoration-[#C69A43]/55 underline-offset-8">
              modern networking
            </span>
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#252525]/85 sm:text-lg dark:text-muted-foreground">
            From individual consultants to 500-person enterprises, Business Smart Card connects
            your physical and digital touchpoints.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              asChild
              size="lg"
              className="bg-[#101F3C] text-white shadow-sm hover:bg-[#182D56] dark:bg-[#C69A43] dark:text-[#101F3C] dark:hover:bg-[#D6AD63]"
            >
              <Link href="/signup">
                Create Your Free Card
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-card dark:text-foreground"
            >
              <Link href="/templates">Explore All 16 Templates</Link>
            </Button>
          </div>

          {/* Trust Signals */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#81786D] dark:text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#C69A43]" />
              10 Integrated Capabilities
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Award className="size-3.5 text-[#C69A43]" />
              No App Required for Recipients
            </span>
          </div>

          {/* Quick Jump Index */}
          <div className="mt-6 flex flex-wrap gap-1.5" aria-label="Jump to capability section">
            {HERO_ANCHORS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-[#E9DDCC] bg-white/90 px-3 py-1 text-[11px] font-medium text-[#101F3C] transition hover:border-[#C69A43] hover:bg-[#FFF9F1] dark:border-border dark:bg-card dark:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </div>
        </motion.div>

        {/* Right: 3D Physical + Digital Product Showcase */}
        <ProductShowcase3D templates={templates} sampleCards={sampleCards} />
      </div>
    </section>
  );
}
