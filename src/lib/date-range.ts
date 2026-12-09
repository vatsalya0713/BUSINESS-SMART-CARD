import { DEMO_NOW } from "@/lib/format";
import type { DateRange, DateRangePreset } from "@/types";

export const DATE_RANGE_PRESETS: { value: Exclude<DateRangePreset, "custom">; label: string; days: number }[] = [
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "90d", label: "Last 90 days", days: 90 },
  { value: "12m", label: "Last 12 months", days: 365 },
];

export function rangeFromPreset(preset: Exclude<DateRangePreset, "custom">, now: Date = DEMO_NOW): DateRange {
  const days = DATE_RANGE_PRESETS.find((p) => p.value === preset)?.days ?? 30;
  const from = new Date(now);
  from.setDate(from.getDate() - (days - 1));
  return { preset, from: from.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
}

export function presetLabel(preset: DateRangePreset) {
  return DATE_RANGE_PRESETS.find((p) => p.value === preset)?.label ?? "Custom range";
}
