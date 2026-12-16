"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface MonthValue {
  year: number;
  /** 0 = January. */
  month: number;
}

export interface MonthPickerProps {
  value?: MonthValue | null;
  defaultValue?: MonthValue | null;
  onValueChange?: (value: MonthValue) => void;
  /** Earliest month that can be picked. */
  min?: MonthValue;
  /** Latest month that can be picked. */
  max?: MonthValue;
  /** Year shown first when nothing is picked. */
  defaultYear?: number;
  /** BCP 47 locale for month names. @default "en-US" */
  locale?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const key = (v: MonthValue) => v.year * 12 + v.month;

/**
 * Pick a month and year, for billing periods, card expiry, reports and "since" filters. Arrow
 * keys move between months, Page Up and Down change the year.
 */
export function MonthPicker({ value, defaultValue = null, onValueChange, min, max, defaultYear, locale = "en-US", className }: MonthPickerProps) {
  const [sel, setSel] = useControllable<MonthValue | null>({ value, defaultValue, onChange: (v) => v && onValueChange?.(v) });
  const [year, setYear] = useState(sel?.year ?? defaultYear ?? 2026);
  const [focus, setFocus] = useState(sel?.month ?? 0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const names = Array.from({ length: 12 }, (_, m) => new Date(2000, m, 1).toLocaleString(locale, { month: "short" }));
  const off = (m: number, y = year) => (min && key({ year: y, month: m }) < key(min)) || (max && key({ year: y, month: m }) > key(max));

  const move = (m: number) => {
    let y = year;
    while (m < 0) (m += 12), y--;
    while (m > 11) (m -= 12), y++;
    setYear(y);
    setFocus(m);
    requestAnimationFrame(() => refs.current[m]?.focus());
  };

  return (
    <div className={cn("grid w-64 gap-3 rounded-xl border bg-card p-3", className)}>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous year" disabled={!!min && year <= min.year} onClick={() => setYear((y) => y - 1)} className="grid size-8 place-items-center rounded-md hover:bg-accent disabled:opacity-30">
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-sm font-semibold tabular-nums" aria-live="polite">
          {year}
        </span>
        <button type="button" aria-label="Next year" disabled={!!max && year >= max.year} onClick={() => setYear((y) => y + 1)} className="grid size-8 place-items-center rounded-md hover:bg-accent disabled:opacity-30">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div
        role="grid"
        aria-label={`Months of ${year}`}
        className="grid grid-cols-3 gap-1.5"
        onKeyDown={(e) => {
          const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3, PageDown: 12, PageUp: -12 }[e.key];
          if (d === undefined) return;
          e.preventDefault();
          move(focus + d);
        }}
      >
        {names.map((n, m) => {
          const on = sel?.year === year && sel.month === m;
          return (
            <button
              key={n}
              ref={(el) => {
                refs.current[m] = el;
              }}
              type="button"
              role="gridcell"
              aria-selected={on}
              aria-label={new Date(year, m, 1).toLocaleString(locale, { month: "long", year: "numeric" })}
              tabIndex={m === focus ? 0 : -1}
              disabled={!!off(m)}
              onClick={() => (setSel({ year, month: m }), setFocus(m))}
              className={cn("h-10 rounded-lg text-sm transition-colors disabled:opacity-30", on ? "bg-primary font-medium text-primary-foreground" : "hover:bg-accent")}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
