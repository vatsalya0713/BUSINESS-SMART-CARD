"use client";

import { LuCalendarDays as CalendarDays } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DATE_RANGE_PRESETS, presetLabel, rangeFromPreset } from "@/lib/date-range";
import type { DateRange, DateRangePreset } from "@/types";

export { presetLabel, rangeFromPreset };

/** Date range selector with presets. (Custom calendar ranges are a later enhancement.) */
export function DateRangeSelector({ value, onChange, className }: { value: DateRange; onChange: (range: DateRange) => void; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={className} aria-label={`Date range: ${presetLabel(value.preset)}`}>
          <CalendarDays /> {presetLabel(value.preset)}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Date range</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={value.preset}
          onValueChange={(v) => onChange(rangeFromPreset(v as Exclude<DateRangePreset, "custom">))}
        >
          {DATE_RANGE_PRESETS.map((p) => (
            <DropdownMenuRadioItem key={p.value} value={p.value}>
              {p.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
