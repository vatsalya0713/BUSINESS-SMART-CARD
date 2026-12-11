"use client";

import { LuCheck as Check } from "react-icons/lu";
import { useId, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export const DEFAULT_SWATCHES = [
  "#111827",
  "#2563EB",
  "#6366F1",
  "#7C3AED",
  "#DB2777",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#16A34A",
  "#0F766E",
  "#0284C7",
  "#C9A96E",
];

/**
 * Colour picker restricted to hex values (safe for inline styles).
 * Combines swatches, the native colour input and a validated hex field.
 */
export function ColorPicker({
  value,
  onChange,
  label,
  swatches = DEFAULT_SWATCHES,
  className,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  swatches?: string[];
  className?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const displayed = draft ?? value;

  const commit = (v: string) => {
    const next = v.startsWith("#") ? v : `#${v}`;
    if (HEX_RE.test(next)) onChange(next.toUpperCase());
    setDraft(null);
  };

  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <label htmlFor={id} className="type-label">
        {label}
      </label>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-9 items-center gap-2 rounded-lg border bg-card px-2 text-xs font-medium shadow-xs hover:bg-muted"
            aria-label={`${label}: ${value}`}
          >
            <span className="size-5 rounded-md border border-black/10" style={{ background: value }} />
            <span className="font-mono uppercase tabular-nums">{value}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-60 space-y-3">
          <div className="grid grid-cols-6 gap-1.5" role="listbox" aria-label={`${label} swatches`}>
            {swatches.map((s) => {
              const selected = s.toLowerCase() === value.toLowerCase();
              return (
                <button
                  key={s}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  aria-label={s}
                  onClick={() => onChange(s)}
                  className="relative flex aspect-square items-center justify-center rounded-md border border-black/10 transition-transform hover:scale-110"
                  style={{ background: s }}
                >
                  {selected && <Check className="size-3.5 text-white mix-blend-difference" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`${label} custom colour`}
              value={HEX_RE.test(value) && value.length === 7 ? value : "#000000"}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              className="h-9 w-10 cursor-pointer rounded-md border bg-transparent p-0.5"
            />
            <input
              id={id}
              value={displayed}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={(e) => commit(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)}
              className="h-9 w-full rounded-md border bg-card px-2 font-mono text-xs uppercase outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              maxLength={7}
              spellCheck={false}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
