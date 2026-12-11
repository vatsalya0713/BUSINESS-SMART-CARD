"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCircleCheck as CheckCircle2, LuScanLine as ScanLine } from "react-icons/lu";

import { useViewportVisibility } from "../motion-utils";

const QR_STYLES = [
  { id: "navy", label: "Midnight Navy", fg: "#101F3C", bg: "#FFFFFF", accent: "#C69A43" },
  { id: "emerald", label: "Forest Emerald", fg: "#245B48", bg: "#FFFDF8", accent: "#245B48" },
  { id: "obsidian", label: "Obsidian Gold", fg: "#E8C66A", bg: "#101622", accent: "#E8C66A" },
] as const;

// Deterministic stylized matrix cells (no external data fetch needed)
const QR_CELLS = [
  [0, 1], [0, 3], [0, 4], [1, 0], [1, 2], [1, 4], [1, 5], [2, 1], [2, 3], [2, 5],
  [3, 0], [3, 2], [3, 4], [4, 1], [4, 3], [4, 4], [4, 5], [5, 0], [5, 2], [5, 4],
];

export function AnimatedQRDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inView = useViewportVisibility(rootRef);
  const [styleIdx, setStyleIdx] = useState(0);

  const active = QR_STYLES[styleIdx] ?? QR_STYLES[0];

  return (
    <div
      ref={rootRef}
      data-testid="demo-smart-qr"
      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#F1E8D9] p-3.5 sm:flex-row sm:items-center dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Framed Printed QR Card */}
      <div className="relative mx-auto flex w-[166px] shrink-0 flex-col items-center rounded-2xl border border-[#E9DDCC] bg-white p-3 shadow-sm dark:border-border dark:bg-card">
        <div
          className="relative flex size-28 items-center justify-center overflow-hidden rounded-xl border p-2"
          style={{ backgroundColor: active.bg, borderColor: active.accent }}
        >
          <svg viewBox="0 0 100 100" className="size-full" aria-label="Sample custom branded QR preview">
            {/* Three corner finder patterns */}
            <rect x="6" y="6" width="24" height="24" rx="4" fill="none" stroke={active.fg} strokeWidth="4.5" />
            <rect x="13" y="13" width="10" height="10" rx="1.5" fill={active.fg} />

            <rect x="70" y="6" width="24" height="24" rx="4" fill="none" stroke={active.fg} strokeWidth="4.5" />
            <rect x="77" y="13" width="10" height="10" rx="1.5" fill={active.fg} />

            <rect x="6" y="70" width="24" height="24" rx="4" fill="none" stroke={active.fg} strokeWidth="4.5" />
            <rect x="13" y="77" width="10" height="10" rx="1.5" fill={active.fg} />

            {/* Stylized data modules */}
            {QR_CELLS.map(([r, c]) => (
              <rect
                key={`${r}-${c}`}
                x={36 + c * 9}
                y={10 + r * 14}
                width="6.5"
                height="6.5"
                rx="1.5"
                fill={active.fg}
              />
            ))}
            <rect x="38" y="38" width="24" height="24" rx="5" fill={active.bg} stroke={active.accent} strokeWidth="2.5" />
            <text
              x="50"
              y="53.5"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={active.accent}
            >
              BS
            </text>
          </svg>

          {/* Animated scan beam (pauses when scrolled out or reduced-motion) */}
          {!prefersReducedMotion && inView && (
            <motion.div
              aria-hidden
              animate={{ y: [-46, 46, -46] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-1 h-0.5 rounded-full shadow-[0_0_8px_rgba(198,154,67,0.8)]"
              style={{ backgroundColor: "#C69A43" }}
            />
          )}
        </div>

        <p className="mt-2 font-mono text-[9px] font-semibold tracking-wider text-[#101F3C] uppercase dark:text-foreground">
          /v/your-name
        </p>
      </div>

      {/* Style Switcher & Format Info */}
      <div className="flex flex-1 flex-col gap-2.5">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-600/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="size-3" />
          Permanent Short URL · Scan Preview
        </div>

        <div>
          <p className="text-[11px] font-semibold text-[#101F3C] dark:text-foreground">
            QR Colour Preset
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {QR_STYLES.map((preset, idx) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setStyleIdx(idx)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                  styleIdx === idx
                    ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "border-[#E9DDCC] bg-white text-[#252525] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
                }`}
              >
                <span className="size-2.5 rounded-full border border-black/15" style={{ backgroundColor: preset.fg }} />
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#E9DDCC] bg-white/85 px-2.5 py-1.5 text-[10px] text-[#81786D] dark:border-border dark:bg-card">
          <span className="inline-flex items-center gap-1">
            <ScanLine className="size-3 text-[#C69A43]" /> Vector SVG + 1200px PNG
          </span>
          <span className="font-semibold text-[#101F3C] dark:text-foreground">Print Ready</span>
        </div>
      </div>
    </div>
  );
}
