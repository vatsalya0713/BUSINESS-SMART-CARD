"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { LuArrowRight as ArrowRight, LuCheck as Check, LuCircleCheck as CheckCircle2, LuDownload as Download, LuLayers as Layers, LuQrCode as QrCode, LuWifi as Wifi } from "react-icons/lu";

import { WhatsAppIcon } from "@/components/shared/social-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StepIdx = 0 | 1 | 2;

const MINI_TEMPLATES = [
  {
    id: "meridian",
    label: "Meridian",
    sub: "Corporate Navy",
    bg: "linear-gradient(135deg, #0D1E3A 0%, #16325C 60%, #091324 100%)",
    accent: "#93C5FD",
    border: "rgba(147, 197, 253, 0.35)",
  },
  {
    id: "noir-luxe",
    label: "Noir Luxe",
    sub: "24K Gold Foil",
    bg: "linear-gradient(135deg, #1E2430 0%, #0B0E14 65%, #171A24 100%)",
    accent: "#E5C158",
    border: "rgba(229, 193, 88, 0.52)",
  },
  {
    id: "aurora",
    label: "Aurora",
    sub: "Violet Metallic",
    bg: "linear-gradient(135deg, #2E1065 0%, #4C1D95 55%, #312E81 100%)",
    accent: "#DDD6FE",
    border: "rgba(196, 181, 253, 0.48)",
  },
] as const;

const EDITOR_PRESETS = [
  {
    id: "obsidian",
    swatch: "#111827",
    bg: "linear-gradient(135deg, #1D232E 0%, #0B0E14 100%)",
    accent: "#E5C158",
    label: "Gold Foil",
  },
  {
    id: "emerald",
    swatch: "#173D30",
    bg: "linear-gradient(135deg, #245B48 0%, #113025 100%)",
    accent: "#E4C57A",
    label: "Emerald Matte",
  },
  {
    id: "aurora",
    swatch: "#4C1D95",
    bg: "linear-gradient(135deg, #3B1780 0%, #24124D 100%)",
    accent: "#C4B5FD",
    label: "Violet Metallic",
  },
] as const;

const TYPING_NAME = "Aarav Mehta";
const TYPING_ROLE = "Product Designer · Aurora Studio";

function StageChooseTemplate({
  isActive,
  reducedMotion,
}: {
  isActive: boolean;
  reducedMotion: boolean;
}) {
  const [featuredIdx, setFeaturedIdx] = useState(2);

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    const timer = window.setInterval(() => {
      setFeaturedIdx((prev) => (prev + 1) % MINI_TEMPLATES.length);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isActive, reducedMotion]);

  return (
    <div
      className="relative flex h-48 items-center justify-center overflow-hidden rounded-xl border border-[#E9DDCC]/80 bg-gradient-to-br from-[#FFFCF7] via-[#F7EFE2] to-[#EDE1CF] p-3 dark:border-border dark:from-[#0F1A30] dark:to-[#091224]"
      style={{ perspective: "900px" }}
    >
      {/* Subtle studio plinth glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-8 bottom-3 h-4 rounded-[100%] bg-[#101F3C]/12 blur-sm dark:bg-black/45"
      />

      <div className="relative flex h-32 w-full max-w-[260px] items-center justify-center">
        {MINI_TEMPLATES.map((tpl, idx) => {
          const offset = (idx - featuredIdx + MINI_TEMPLATES.length) % MINI_TEMPLATES.length;
          // offset 0 = front highlighted, 1 = middle behind left, 2 = back behind right
          const isSelected = offset === 0;
          const x = isSelected ? 10 : offset === 1 ? -34 : -66;
          const y = isSelected ? -2 : offset === 1 ? 4 : 8;
          const z = isSelected ? 40 : offset === 1 ? 0 : -35;
          const rotateY = isSelected ? -8 : -18;
          const scale = isSelected ? 1 : offset === 1 ? 0.91 : 0.83;

          return (
            <motion.div
              key={tpl.id}
              initial={false}
              animate={{ x, y, z, rotateY, scale }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 230, damping: 24 }
              }
              style={{
                zIndex: isSelected ? 30 : 20 - offset * 5,
                background: tpl.bg,
                borderColor: tpl.border,
                boxShadow: isSelected
                  ? "0 18px 34px -10px rgba(16, 31, 60, 0.42)"
                  : "0 10px 20px -10px rgba(16, 31, 60, 0.35)",
              }}
              className="absolute flex h-[106px] w-[176px] flex-col justify-between overflow-hidden rounded-xl border p-3 text-white"
            >
              {/* Animated metallic specular foil sheen on selected card */}
              {isSelected && !reducedMotion && (
                <motion.div
                  aria-hidden
                  initial={{ x: "-130%" }}
                  animate={{ x: "180%" }}
                  transition={{ repeat: Infinity, repeatDelay: 2.2, duration: 1.2, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-y-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                />
              )}

              <div className="flex items-center justify-between">
                <span
                  className="rounded border px-1.5 py-0.5 text-[8px] font-semibold tracking-wider uppercase"
                  style={{ borderColor: tpl.border, color: tpl.accent }}
                >
                  {tpl.label}
                </span>
                <Wifi className="size-3 rotate-90 opacity-75" style={{ color: tpl.accent }} />
              </div>

              <div>
                <p className="text-[11px] font-semibold tracking-tight text-white">
                  {tpl.sub}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="h-1 w-10 rounded-full bg-white/35" />
                  {isSelected && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C69A43] px-1.5 py-0.5 text-[8px] font-bold text-[#101F3C]">
                      <Check className="size-2.5" /> Selected
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function StageAddDetails({
  isActive,
  reducedMotion,
}: {
  isActive: boolean;
  reducedMotion: boolean;
}) {
  const [charCount, setCharCount] = useState(TYPING_NAME.length);
  const [presetIdx, setPresetIdx] = useState(0);

  useEffect(() => {
    if (reducedMotion || !isActive) return;
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      if (frame <= TYPING_NAME.length + 4) {
        setCharCount(Math.min(TYPING_NAME.length, frame));
      } else if (frame === TYPING_NAME.length + 7) {
        setPresetIdx((prev) => (prev + 1) % EDITOR_PRESETS.length);
      } else if (frame > TYPING_NAME.length + 14) {
        frame = 1;
        setCharCount(1);
      }
    }, 130);
    return () => window.clearInterval(timer);
  }, [isActive, reducedMotion]);

  const displayedName = reducedMotion || !isActive ? TYPING_NAME : TYPING_NAME.slice(0, charCount);
  const activePreset = EDITOR_PRESETS[presetIdx];

  return (
    <div className="relative flex h-48 items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-[#E9DDCC]/80 bg-gradient-to-br from-[#FFFCF7] via-[#F7EFE2] to-[#EDE1CF] p-3 dark:border-border dark:from-[#0F1A30] dark:to-[#091224]">
      {/* Left Miniature Studio Editor Controls */}
      <div className="flex h-full min-w-0 flex-1 flex-col justify-between rounded-lg border border-[#E9DDCC] bg-white/95 p-2.5 shadow-2xs dark:border-border dark:bg-card">
        <div className="flex items-center justify-between border-b border-[#E9DDCC]/70 pb-1.5 dark:border-border">
          <span className="text-[9px] font-semibold tracking-wider text-[#101F3C] uppercase dark:text-foreground">
            Card Editor
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-700 dark:text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Saved
          </span>
        </div>

        <div className="space-y-1.5">
          <div>
            <p className="text-[8px] font-medium text-[#81786D]">Full Name</p>
            <div className="mt-0.5 flex h-5 items-center rounded border border-[#C69A43]/60 bg-[#FFFCF7] px-1.5 text-[10px] font-semibold text-[#101F3C] dark:bg-background dark:text-foreground">
              <span className="truncate">{displayedName}</span>
              {isActive && !reducedMotion && (
                <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-[#C69A43]" />
              )}
            </div>
          </div>

          <div>
            <p className="text-[8px] font-medium text-[#81786D]">Finish Material</p>
            <div className="mt-1 flex items-center gap-1.5">
              {EDITOR_PRESETS.map((preset, idx) => (
                <span
                  key={preset.id}
                  className={cn(
                    "size-3.5 rounded-full border transition-transform",
                    idx === presetIdx
                      ? "scale-115 border-[#C69A43] ring-2 ring-[#C69A43]/35"
                      : "border-black/15",
                  )}
                  style={{ backgroundColor: preset.swatch }}
                />
              ))}
              <span className="truncate text-[8px] font-medium text-[#101F3C] dark:text-muted-foreground">
                {activePreset.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5 text-[8px] text-[#81786D]">
          <span>Role synced</span>
          <span className="font-mono text-[#A97936] dark:text-gold-light">Live 3D</span>
        </div>
      </div>

      {/* Right Synchronized Live Physical Card Preview */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { rotateY: isActive ? -8 : -12, y: isActive ? -2 : 0 }
        }
        transition={{ type: "spring", stiffness: 200, damping: 22 }}
        style={{
          background: activePreset.bg,
          transformStyle: "preserve-3d",
          boxShadow: "0 16px 28px -10px rgba(16, 31, 60, 0.38)",
        }}
        className="flex h-[112px] w-[144px] shrink-0 flex-col justify-between rounded-xl border border-[#E5C158]/45 p-2.5 text-white"
      >
        <div className="flex items-center justify-between">
          <div className="flex size-5 items-center justify-center rounded-md bg-white/15 text-[8px] font-bold text-[#E5C158]">
            AM
          </div>
          <span
            className="text-[7px] font-semibold tracking-widest uppercase"
            style={{ color: activePreset.accent }}
          >
            Preview
          </span>
        </div>

        <div>
          <p className="truncate font-serif text-[12px] font-semibold text-white">
            {displayedName || "Aarav"}
          </p>
          <p className="truncate text-[8px] text-slate-300">{TYPING_ROLE}</p>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-1 text-[7px] text-[#E5C158]">
          <span>+91 98201 44120</span>
          <CheckCircle2 className="size-2.5" />
        </div>
      </motion.div>
    </div>
  );
}

function StagePublishShare({
  isActive,
  reducedMotion,
}: {
  isActive: boolean;
  reducedMotion: boolean;
}) {
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    const timer = window.setInterval(() => {
      setShowBack((prev) => !prev);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [isActive, reducedMotion]);

  return (
    <div
      className="relative flex h-48 flex-col items-center justify-between overflow-hidden rounded-xl border border-[#E9DDCC]/80 bg-gradient-to-br from-[#FFFCF7] via-[#F7EFE2] to-[#EDE1CF] p-3 dark:border-border dark:from-[#0F1A30] dark:to-[#091224]"
      style={{ perspective: "950px" }}
    >
      {/* Top Permanent Share Link Bar */}
      <div className="flex w-full items-center justify-between rounded-full border border-[#E9DDCC] bg-white/95 px-2.5 py-1 text-[9px] shadow-2xs dark:border-border dark:bg-card">
        <span className="truncate font-mono font-medium text-[#101F3C] dark:text-foreground">
          businesssmartcard.in/v/aarav-mehta
        </span>
        <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[8px] font-bold text-emerald-700 dark:text-emerald-400">
          LIVE
        </span>
      </div>

      {/* Center Chromium-Safe 3D Flipping Physical Card + Pulsing NFC Waves */}
      <div className="relative flex items-center justify-center py-1">
        {!reducedMotion && (
          <motion.div
            aria-hidden
            animate={{ scale: [0.95, 1.18, 0.95], opacity: [0.35, 0.08, 0.35] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-4 size-12 rounded-full border border-[#C69A43]/60"
          />
        )}

        <motion.div
          initial={false}
          animate={{ rotateY: !reducedMotion && isActive && showBack ? 180 : 0 }}
          transition={
            reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 22 }
          }
          style={{
            position: "relative",
            width: 174,
            height: 98,
            transformStyle: "preserve-3d",
          }}
        >
          {/* Front Face */}
          <div
            className="absolute inset-0 flex flex-col justify-between rounded-xl border border-[#E5C158]/55 p-2.5 text-white"
            style={{
              transform: "translateZ(2px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: "linear-gradient(135deg, #1E2430 0%, #090C12 100%)",
              boxShadow: "0 16px 28px -10px rgba(16, 31, 60, 0.45)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[8px] font-semibold tracking-widest text-[#E5C158] uppercase">
                Aurora Studio
              </span>
              <Wifi className="size-3 rotate-90 text-[#E5C158]" />
            </div>
            <div>
              <p className="font-serif text-sm font-semibold text-white">Aarav Mehta</p>
              <p className="text-[9px] text-slate-300">Principal Product Designer</p>
            </div>
            <div className="flex items-center justify-between text-[8px] text-[#E5C158]">
              <span>NFC + QR Ready</span>
              <span>/aarav-mehta</span>
            </div>
          </div>

          {/* Back Face with Scannable QR Plate */}
          <div
            className="absolute inset-0 flex items-center justify-between gap-2.5 rounded-xl border border-[#E5C158]/55 p-2.5 text-white"
            style={{
              transform: "rotateY(180deg) translateZ(2px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: "linear-gradient(155deg, #090C12 0%, #1D232E 100%)",
              boxShadow: "0 16px 28px -10px rgba(16, 31, 60, 0.45)",
            }}
          >
            <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-white p-1.5 text-[#101F3C]">
              <QrCode className="size-12" />
            </div>
            <div className="min-w-0 flex-1 space-y-1 text-[8px]">
              <p className="font-semibold text-[#E5C158]">SCAN &amp; SAVE</p>
              <p className="truncate text-slate-200">+91 98201 44120</p>
              <p className="truncate text-slate-300">aarav@aurorastudio.in</p>
              <span className="inline-block rounded bg-[#C69A43] px-1.5 py-0.5 text-[7px] font-bold text-[#101F3C]">
                Save Contact
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Action Pills */}
      <div className="flex w-full items-center justify-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E9DDCC] bg-white px-2 py-0.5 text-[8px] font-semibold text-[#101F3C] dark:border-border dark:bg-card dark:text-foreground">
          <QrCode className="size-2.5 text-[#C69A43]" /> QR Code
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E9DDCC] bg-white px-2 py-0.5 text-[8px] font-semibold text-[#101F3C] dark:border-border dark:bg-card dark:text-foreground">
          <WhatsAppIcon className="size-2.5 text-emerald-600" /> WhatsApp
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E9DDCC] bg-white px-2 py-0.5 text-[8px] font-semibold text-[#101F3C] dark:border-border dark:bg-card dark:text-foreground">
          <Download className="size-2.5 text-[#C69A43]" /> vCard
        </span>
      </div>
    </div>
  );
}

const STEPS = [
  {
    step: "01",
    title: "Choose a Template",
    body: "Pick from 16 professionally crafted physical & digital identities built for doctors, founders, advisors, studios, and corporate teams.",
    highlights: ["16 bespoke material finishes", "Instant light & dark themes"],
  },
  {
    step: "02",
    title: "Add Your Details",
    body: "Enter your name, company, WhatsApp, portfolio, services, and brand colors with real-time live preview and automatic draft saving.",
    highlights: ["Live no-code studio editor", "Safe URLs & instant draft sync"],
  },
  {
    step: "03",
    title: "Publish & Share",
    body: "Go live on a permanent branded URL (/v/your-name) complete with high-res QR download, one-tap vCard save, and NFC card pairing.",
    highlights: ["Dynamic QR & one-tap vCard", "Built-in enquiry & analytics tracking"],
  },
] as const;

/**
 * Tactile, animated 3-step "How It Works" showcase featuring realistic interactive
 * mini product dioramas (fanned template stack, live typing card editor, and
 * 3D front/back flipping NFC & QR business card).
 */
export function HowItWorksShowcase() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(true);

  const [activeStep, setActiveStep] = useState<StepIdx>(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((e) => e.isIntersecting));
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || paused || !inView) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => ((prev + 1) % 3) as StepIdx);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, paused, inView]);

  const progressWidthPct = activeStep === 0 ? "18%" : activeStep === 1 ? "52%" : "100%";

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      data-testid="how-it-works-section"
      data-active-step={activeStep + 1}
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-x-clip bg-background py-16 sm:py-22"
    >
      <div className="container-page">
        {/* Centered Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="type-overline inline-flex items-center gap-1.5 text-[#8C6821] dark:text-gold-light">
            <Layers className="size-3.5" />
            How It Works
          </p>
          <h2 className="type-h1 mt-2 text-foreground">
            Create &amp; Share Your Smart Card in 3 Simple Steps
          </h2>
          <p className="type-body-sm mt-2.5 text-muted-foreground">
            Go from selecting a designer finish to sharing a live, lead-capturing digital identity
            in under two minutes.
          </p>
        </div>

        {/* Interactive 3-Card Stage Grid */}
        <div className="relative mt-12">
          {/* Desktop Animated Champagne-Gold Progress Connector Behind Step Badges */}
          <div
            aria-hidden
            className="pointer-events-none absolute top-[1.45rem] right-[16%] left-[16%] hidden h-[2px] overflow-hidden rounded-full bg-[#E9DDCC] md:block dark:bg-border"
          >
            <motion.div
              className="h-full bg-gradient-to-r from-[#C69A43] via-[#E5C158] to-[#101F3C]"
              initial={false}
              animate={{ width: progressWidthPct }}
              transition={
                prefersReducedMotion ? { duration: 0 } : { duration: 0.55, ease: "easeOut" }
              }
            />
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((item, idx) => {
              const stepNum = idx as StepIdx;
              const isActive = activeStep === stepNum;
              const isCompleted = activeStep > stepNum;

              return (
                <motion.div
                  key={item.step}
                  data-testid={`how-it-works-card-${item.step}`}
                  data-active={isActive ? "true" : "false"}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveStep(stepNum)}
                  onFocus={() => {
                    setPaused(true);
                    setActiveStep(stepNum);
                  }}
                  onBlur={() => setPaused(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveStep(stepNum);
                    }
                  }}
                  initial={false}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: isActive ? -4 : 0 }
                  }
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  className={cn(
                    "group relative flex cursor-pointer flex-col rounded-2xl border p-5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A43]",
                    isActive
                      ? "border-[#C69A43] bg-card shadow-[0_22px_48px_-22px_rgba(16,31,60,0.22)]"
                      : "border-border bg-card/90 shadow-xs hover:border-[#C69A43]/60 hover:bg-card",
                  )}
                >
                  {/* Step Number Pill + Live Status Tag */}
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "relative z-10 inline-flex size-10 items-center justify-center rounded-full font-editorial text-sm font-bold transition-colors",
                        isActive
                          ? "bg-[#101F3C] text-white ring-4 ring-[#C69A43]/25 dark:bg-gold dark:text-navy"
                          : isCompleted
                            ? "border border-[#C69A43] bg-[#F8F2E9] text-[#101F3C] dark:bg-secondary dark:text-gold-light"
                            : "border border-gold/40 bg-ivory text-navy dark:bg-secondary dark:text-gold-light",
                      )}
                    >
                      {isCompleted ? <Check className="size-4" /> : item.step}
                    </span>

                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase transition-colors",
                        isActive
                          ? "bg-[#C69A43]/18 text-[#8C6821] dark:text-gold-light"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {isActive ? "Active Step" : isCompleted ? "Completed" : `Step ${item.step}`}
                    </span>
                  </div>

                  {/* Realistic Animated Product Stage Inside Each Card */}
                  {idx === 0 && (
                    <StageChooseTemplate
                      isActive={isActive}
                      reducedMotion={prefersReducedMotion}
                    />
                  )}
                  {idx === 1 && (
                    <StageAddDetails
                      isActive={isActive}
                      reducedMotion={prefersReducedMotion}
                    />
                  )}
                  {idx === 2 && (
                    <StagePublishShare
                      isActive={isActive}
                      reducedMotion={prefersReducedMotion}
                    />
                  )}

                  {/* Step Title, Description & Highlights */}
                  <h3 className="font-editorial mt-5 text-xl font-semibold text-foreground">
                    {item.step} — {item.title}
                  </h3>
                  <p className="type-body-sm mt-2 text-muted-foreground">{item.body}</p>

                  <ul className="mt-4 space-y-1.5 border-t border-border/70 pt-3">
                    {item.highlights.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-center gap-2 text-xs font-medium text-foreground/85"
                      >
                        <CheckCircle2 className="size-3.5 shrink-0 text-[#C69A43]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Action Strip */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="gold" size="lg" className="gap-2 shadow-sm">
            <Link href="/dashboard/cards/create">
              Create Your Free Card
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="gap-2">
            <Link href="/templates">
              <Layers className="size-4 text-[#C69A43]" />
              Browse All 16 Templates
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
