"use client";

import { motion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Lightweight, dependency-free SVG charts.
 * - Responsive (ResizeObserver), keyboard + pointer accessible tooltips.
 * - Each chart renders an sr-only data table for screen readers.
 */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(v: number) {
  if (v <= 0) return 10;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * exp;
}

export interface ChartDatum {
  label: string;
  value: number;
  secondary?: number;
}

function SrTable({ data, caption, secondaryLabel }: { data: ChartDatum[]; caption: string; secondaryLabel?: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th>Label</th>
          <th>Value</th>
          {secondaryLabel && <th>{secondaryLabel}</th>}
        </tr>
      </thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.label}>
            <td>{d.label}</td>
            <td>{d.value}</td>
            {secondaryLabel && <td>{d.secondary}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------- AreaChart */
export function AreaChart({
  data,
  height = 240,
  caption,
  valueLabel = "Views",
  secondaryLabel,
  className,
}: {
  data: ChartDatum[];
  height?: number;
  caption: string;
  valueLabel?: string;
  secondaryLabel?: string;
  className?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const gid = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);
  const pad = { top: 12, right: 8, bottom: 26, left: 40 };
  const w = Math.max(width - pad.left - pad.right, 10);
  const h = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.value, d.secondary ?? 0)), 1));
  const x = (i: number) => (data.length <= 1 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v: number) => h - (v / max) * h;

  const path = (key: "value" | "secondary") =>
    data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y((d[key] ?? 0) as number).toFixed(1)}`).join(" ");
  const line = useMemo(() => path("value"), [data, w, h, max]); // eslint-disable-line react-hooks/exhaustive-deps
  const area = `${line} L${x(data.length - 1)},${h} L0,${h} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 70))));

  return (
    <div ref={ref} className={cn("relative w-full", className)} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={caption} className="overflow-visible">
          <defs>
            <linearGradient id={`area-${gid}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <g transform={`translate(${pad.left},${pad.top})`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={0} x2={w} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray={t === 0 ? undefined : "3 4"} />
                <text x={-10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">
                  {formatNumber(t, { compact: true })}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % labelEvery === 0 ? (
                <text key={d.label} x={x(i)} y={h + 18} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                  {d.label}
                </text>
              ) : null,
            )}
            <motion.path
              d={area}
              fill={`url(#area-${gid})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            />
            {secondaryLabel && (
              <motion.path
                d={path("secondary")}
                fill="none"
                stroke="var(--chart-2)"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            )}
            <motion.path
              d={line}
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth={2.25}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
            {active !== null && data[active] && (
              <g>
                <line x1={x(active)} x2={x(active)} y1={0} y2={h} className="stroke-foreground/20" />
                <circle cx={x(active)} cy={y(data[active].value)} r={4.5} fill="var(--chart-1)" className="stroke-card" strokeWidth={2} />
              </g>
            )}
            <rect
              width={w}
              height={h}
              fill="transparent"
              tabIndex={0}
              aria-label={`${caption}: use arrow keys to inspect values`}
              className="outline-none focus-visible:stroke-ring"
              onMouseMove={(e) => {
                const rect = (e.currentTarget as SVGRectElement).getBoundingClientRect();
                const rel = (e.clientX - rect.left) / rect.width;
                setActive(Math.round(rel * (data.length - 1)));
              }}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") setActive((a) => Math.min((a ?? -1) + 1, data.length - 1));
                if (e.key === "ArrowLeft") setActive((a) => Math.max((a ?? data.length) - 1, 0));
              }}
            />
          </g>
        </svg>
      )}
      {active !== null && data[active] && width > 0 && (
        <div
          className="pointer-events-none absolute z-10 min-w-28 -translate-x-1/2 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
          style={{ left: Math.min(Math.max(pad.left + x(active), 60), width - 60), top: 0 }}
          aria-live="polite"
        >
          <p className="font-medium">{data[active].label}</p>
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-chart-1" /> {valueLabel}
            <span className="ml-auto font-semibold text-foreground tabular-nums">{formatNumber(data[active].value)}</span>
          </p>
          {secondaryLabel && (
            <p className="mt-0.5 flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-chart-2" /> {secondaryLabel}
              <span className="ml-auto font-semibold text-foreground tabular-nums">{formatNumber(data[active].secondary ?? 0)}</span>
            </p>
          )}
        </div>
      )}
      <SrTable data={data} caption={caption} secondaryLabel={secondaryLabel} />
    </div>
  );
}

/* -------------------------------------------------------------- BarChart */
export function BarChart({
  data,
  height = 220,
  caption,
  className,
  horizontal = false,
}: {
  data: ChartDatum[];
  height?: number;
  caption: string;
  className?: string;
  horizontal?: boolean;
}) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));

  if (horizontal) {
    return (
      <div className={cn("space-y-3", className)} role="img" aria-label={caption}>
        {data.map((d, i) => (
          <div key={d.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="truncate">{d.label}</span>
              <span className="font-medium tabular-nums">{formatNumber(d.value)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-chart-1"
                initial={{ width: 0 }}
                whileInView={{ width: `${(d.value / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        ))}
        <SrTable data={data} caption={caption} />
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-end gap-1.5 sm:gap-2.5" style={{ height }} role="img" aria-label={caption}>
        {data.map((d, i) => (
          <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className="text-[10px] font-medium text-muted-foreground opacity-0 tabular-nums transition-opacity group-hover:opacity-100">
              {formatNumber(d.value, { compact: true })}
            </span>
            <motion.div
              className="w-full max-w-10 rounded-t-md bg-chart-1/85 transition-colors group-hover:bg-chart-1"
              initial={{ height: 0 }}
              whileInView={{ height: `${(d.value / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2.5">
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-[10px] text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>
      <SrTable data={data} caption={caption} />
    </div>
  );
}

/* ------------------------------------------------------------ DonutChart */
const DONUT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function DonutChart({ data, caption, size = 168, className }: { data: ChartDatum[]; caption: string; size?: number; className?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 15.9155; // circumference = 100
  const segments = data.reduce<{ label: string; value: number; pct: number; offset: number; color: string }[]>((acc, d, i) => {
    const prev = acc[i - 1];
    const offset = prev ? prev.offset - prev.pct : 25;
    const pct = (d.value / total) * 100;
    acc.push({ label: d.label, value: d.value, pct, offset, color: DONUT_COLORS[i % DONUT_COLORS.length] });
    return acc;
  }, []);
  return (
    <div className={cn("flex flex-col items-center gap-5 sm:flex-row", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 42 42" width={size} height={size} role="img" aria-label={caption} className="-rotate-0">
          <circle cx="21" cy="21" r={r} fill="none" className="stroke-muted" strokeWidth="5" />
          {segments.map((seg, i) => (
            <motion.circle
              key={seg.label}
              cx="21"
              cy="21"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="5"
              strokeDashoffset={seg.offset}
              initial={{ strokeDasharray: `0 100` }}
              whileInView={{ strokeDasharray: `${Math.max(seg.pct - 0.6, 0)} ${100 - seg.pct + 0.6}` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: i * 0.08 }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold tabular-nums">{formatNumber(total, { compact: true })}</span>
          <span className="text-[11px] text-muted-foreground">Total</span>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2 text-sm">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} aria-hidden />
            <span className="truncate text-muted-foreground">{d.label}</span>
            <span className="ml-auto font-medium tabular-nums">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
      <SrTable data={data} caption={caption} />
    </div>
  );
}

/* ------------------------------------------------------------- Sparkline */
export function Sparkline({ values, className, color = "var(--chart-1)" }: { values: number[]; className?: string; color?: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values
    .map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 28 - 1}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("h-8 w-24", className)} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
