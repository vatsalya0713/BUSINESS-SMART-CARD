"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCircleCheck as CheckCircle2, LuSmartphone as Smartphone, LuWifi as Wifi } from "react-icons/lu";

import { useViewportVisibility } from "../motion-utils";

const NFC_MATERIALS = [
  {
    id: "metal",
    label: "Metal",
    finish: "Brushed Obsidian Alloy · 24K Gold Foil",
    bg: "linear-gradient(135deg, #1E2430 0%, #090C12 100%)",
    text: "#F8FAFC",
    accent: "#E5C158",
  },
  {
    id: "pvc",
    label: "PVC",
    finish: "Midnight Navy Matte PVC",
    bg: "linear-gradient(135deg, #101F3C 0%, #1E3A68 100%)",
    text: "#FFFFFF",
    accent: "#93C5FD",
  },
  {
    id: "bamboo",
    label: "Bamboo",
    finish: "Sustainably Sourced Engraved Bamboo",
    bg: "linear-gradient(135deg, #DFC298 0%, #B8915E 100%)",
    text: "#2A1B0A",
    accent: "#4A2C0E",
  },
] as const;

export function NFCTapDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inView = useViewportVisibility(rootRef);
  const [materialId, setMaterialId] = useState<(typeof NFC_MATERIALS)[number]["id"]>("metal");

  const active = NFC_MATERIALS.find((m) => m.id === materialId) ?? NFC_MATERIALS[0];

  return (
    <div
      ref={rootRef}
      data-testid="demo-nfc-tap"
      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EBE0CE] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Tap Stage: Physical NFC Card approaching Smartphone + NFC Wave */}
      <div className="relative flex h-[118px] items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#E9DDCC] bg-white/75 px-2 sm:h-[126px] sm:gap-3 sm:px-3 dark:border-border dark:bg-card/80">
        {/* Approaching Physical Card */}
        <motion.div
          animate={
            prefersReducedMotion || !inView
              ? { x: 0 }
              : { x: [0, 10, 0], transition: { duration: 3.4, repeat: Infinity, ease: "easeInOut" } }
          }
          className="relative z-10 flex h-[76px] w-[124px] shrink-0 flex-col justify-between rounded-xl border border-white/20 p-2 shadow-[0_12px_22px_-10px_rgba(16,31,60,0.45)] sm:h-[84px] sm:w-[144px] sm:p-2.5"
          style={{ background: active.bg, color: active.text }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[7.5px] font-semibold uppercase tracking-widest sm:text-[8px]" style={{ color: active.accent }}>
              SmartCard NFC
            </span>
            <Wifi className="size-3 rotate-90 sm:size-3.5" style={{ color: active.accent }} />
          </div>
          <div>
            <p className="text-[10px] font-bold sm:text-[10.5px]">Devika Oberoi</p>
            <p className="text-[7.5px] opacity-80 sm:text-[8px]">{active.label} Edition</p>
          </div>
        </motion.div>

        {/* Concentric NFC wave indicator */}
        <div className="relative flex size-7 shrink-0 items-center justify-center sm:size-8">
          <Wifi className="size-3.5 rotate-90 text-[#C69A43] sm:size-4" />
          {!prefersReducedMotion && inView && (
            <motion.span
              aria-hidden
              animate={{ scale: [0.8, 1.55], opacity: [0.65, 0] }}
              transition={{ duration: 1.7, repeat: Infinity, ease: "easeOut" }}
              className="absolute inset-0 rounded-full border border-[#C69A43]"
            />
          )}
        </div>

        {/* Receiver Smartphone */}
        <div className="flex h-[88px] w-[78px] shrink-0 flex-col justify-between rounded-2xl border-2 border-[#101F3C] bg-[#F7F4ED] p-1.5 shadow-sm sm:h-[96px] sm:w-[90px] sm:p-2 dark:border-slate-500 dark:bg-secondary">
          <div className="mx-auto h-1 w-6 rounded-full bg-[#101F3C]/30" />
          <div className="flex flex-col items-center text-center">
            <Smartphone className="size-3.5 text-[#101F3C] sm:size-4 dark:text-foreground" />
            <span className="mt-1 inline-flex items-center gap-0.5 text-[7px] font-semibold text-[#245B48] sm:text-[7.5px] dark:text-emerald-400">
              <CheckCircle2 className="size-2.5" /> Card Ready
            </span>
          </div>
          <span className="rounded bg-[#101F3C] py-0.5 text-center text-[6.5px] font-medium text-white sm:text-[7px]">
            Browser Opens
          </span>
        </div>
      </div>

      {/* Material Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {NFC_MATERIALS.map((mat) => (
            <button
              key={mat.id}
              type="button"
              onClick={() => setMaterialId(mat.id)}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition ${
                materialId === mat.id
                  ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                  : "border-[#E9DDCC] bg-white text-[#252525] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
              }`}
            >
              {mat.label}
            </button>
          ))}
        </div>
        <span className="text-[9.5px] text-[#81786D]">{active.finish}</span>
      </div>
    </div>
  );
}
