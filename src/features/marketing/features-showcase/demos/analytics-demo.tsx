"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuChartColumn as BarChart3 } from "react-icons/lu";

import { useViewportVisibility } from "../motion-utils";

const DEMO_KPIS = [
  { label: "Profile Views", value: "1,482", note: "+28%" },
  { label: "QR Scans", value: "418", note: "Dynamic" },
  { label: "vCard Saves", value: "236", note: "Phonebook" },
  { label: "WhatsApp Taps", value: "194", note: "Direct" },
] as const;

const BAR_HEIGHTS = [38, 52, 46, 68, 61, 86, 94];
const BAR_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export function AnalyticsDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inView = useViewportVisibility(rootRef);

  return (
    <div
      ref={rootRef}
      data-testid="demo-analytics"
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EAE0CE] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#101F3C] dark:text-foreground">
          <BarChart3 className="size-3 text-[#C69A43]" />
          7-Day Activity Snapshot
        </span>
        <span className="rounded-full border border-[#C69A43]/40 bg-[#C69A43]/15 px-2 py-0.5 text-[9px] font-semibold text-[#8A5A1A] dark:text-[#E4C57A]">
          Demo Data
        </span>
      </div>

      {/* 4 KPI Tiles */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {DEMO_KPIS.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={inView ? { opacity: 1, y: 0 } : undefined}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.3, delay: idx * 0.05 }}
            className="rounded-lg border border-[#E9DDCC] bg-white px-2 py-1.5 dark:border-border dark:bg-card"
          >
            <p className="truncate text-[8.5px] font-medium text-[#81786D]">{kpi.label}</p>
            <p className="mt-0.5 font-heading text-sm font-semibold text-[#101F3C] dark:text-foreground">
              {kpi.value}
            </p>
            <p className="text-[8.5px] font-semibold text-[#245B48] dark:text-emerald-400">{kpi.note}</p>
          </motion.div>
        ))}
      </div>

      {/* Animated Bar & Channel Breakdown */}
      <div className="grid items-end gap-2.5 rounded-lg border border-[#E9DDCC] bg-white p-2.5 sm:grid-cols-[1.15fr_0.85fr] dark:border-border dark:bg-card">
        <div className="flex h-16 items-end justify-between gap-1.5 px-1">
          {BAR_HEIGHTS.map((pct, i) => (
            <div key={BAR_LABELS[i] + i} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-11 w-full items-end rounded-sm bg-[#F7F4ED] dark:bg-secondary">
                <motion.div
                  initial={prefersReducedMotion ? { height: `${pct}%` } : { height: "8%" }}
                  animate={inView ? { height: `${pct}%` } : undefined}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.55, delay: i * 0.05 }}
                  className="w-full rounded-sm"
                  style={{
                    background:
                      i >= 5
                        ? "linear-gradient(180deg, #C69A43 0%, #A97936 100%)"
                        : "linear-gradient(180deg, #101F3C 0%, #2B4575 100%)",
                  }}
                />
              </div>
              <span className="text-[8px] font-medium text-[#81786D]">{BAR_LABELS[i]}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1 text-[9px]">
          <div className="flex justify-between">
            <span className="text-[#81786D]">QR Scan</span>
            <span className="font-semibold text-[#101F3C] dark:text-foreground">48%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#81786D]">NFC Tap</span>
            <span className="font-semibold text-[#101F3C] dark:text-foreground">31%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#81786D]">Direct URL</span>
            <span className="font-semibold text-[#101F3C] dark:text-foreground">21%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
