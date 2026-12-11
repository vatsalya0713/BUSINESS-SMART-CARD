"use client";

import { LuArrowDownRight as ArrowDownRight, LuArrowUpRight as ArrowUpRight } from "react-icons/lu";
import { motion } from "framer-motion";
import type { IconType } from "react-icons";

import { formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  change,
  icon: Icon,
  hint,
  format = "number",
  className,
  index = 0,
}: {
  label: string;
  value: number | string;
  change?: number;
  icon?: IconType;
  hint?: string;
  format?: "number" | "compact" | "raw";
  className?: string;
  index?: number;
}) {
  const display =
    typeof value === "string" || format === "raw" ? value : formatNumber(value, { compact: format === "compact" });
  const positive = (change ?? 0) >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className={cn("rounded-xl border bg-card p-5 shadow-xs", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="type-label text-muted-foreground">{label}</p>
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/8 text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-3 text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums">{display}</p>
      {(change !== undefined || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {change !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium tabular-nums",
                positive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
              )}
            >
              {positive ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
              {formatPercent(change)}
            </span>
          )}
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </div>
      )}
    </motion.div>
  );
}
