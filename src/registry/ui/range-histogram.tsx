"use client";

import { useId, useMemo } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Slider } from "@/registry/ui/slider";

export interface RangeHistogramProps {
  /** Every value in the data set, e.g. each listing's price. */
  values: number[];
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  /**
   * Number of bars.
   * @default 32
   */
  bins?: number;
  /** Controlled [low, high]. */
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
  /** Formats the inputs' values. */
  format?: (v: number) => string;
  /** Label above, e.g. "Price per night". */
  label?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A range filter with a histogram above it, like Airbnb's price filter: people see where
 * the results bunch up before they drag, and how many fall inside their range.
 */
export function RangeHistogram({ values, min, max, step = 1, bins = 32, value, defaultValue, onValueChange, format = (v) => String(v), label, className }: RangeHistogramProps) {
  const [range, setRange] = useControllable<[number, number]>({ value, defaultValue: defaultValue ?? [min, max], onChange: onValueChange });
  const id = useId();
  const counts = useMemo(() => {
    const c = new Array(bins).fill(0);
    for (const v of values) c[Math.min(bins - 1, Math.max(0, Math.floor(((v - min) / (max - min)) * bins)))]++;
    return c;
  }, [values, bins, min, max]);
  const top = Math.max(1, ...counts);
  const inside = values.filter((v) => v >= range[0] && v <= range[1]).length;
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));

  return (
    <div className={cn("grid w-full gap-3", className)}>
      {label && (
        <div className="flex items-baseline justify-between">
          <span id={id} className="text-sm font-medium">
            {label}
          </span>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {inside.toLocaleString("en-US")} of {values.length.toLocaleString("en-US")}
          </span>
        </div>
      )}
      <div className="flex h-16 items-end gap-px px-2.5" aria-hidden>
        {counts.map((c, i) => {
          const lo = min + ((max - min) * i) / bins;
          const hi = min + ((max - min) * (i + 1)) / bins;
          const on = hi > range[0] && lo < range[1];
          return <span key={i} className={cn("flex-1 rounded-t-sm transition-colors", on ? "bg-primary/70" : "bg-muted")} style={{ height: `${Math.max(4, (c / top) * 100)}%` }} />;
        })}
      </div>
      <Slider min={min} max={max} step={step} value={range} onValueChange={(v) => setRange([v[0], v[1]])} aria-label={label ?? "Range"} className="-mt-3" />
      <div className="grid grid-cols-2 gap-3">
        {(["Minimum", "Maximum"] as const).map((l, i) => (
          <label key={l} className="grid gap-1 rounded-lg border px-3 py-1.5 focus-within:ring-3 focus-within:ring-ring/20">
            <span className="text-[11px] text-muted-foreground">{l}</span>
            <input
              inputMode="numeric"
              value={format(range[i])}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/[^\d.-]/g, ""));
                if (Number.isNaN(n)) return;
                const next: [number, number] = [...range];
                next[i] = clamp(n);
                if (next[0] > next[1]) next[i === 0 ? 1 : 0] = next[i];
                setRange(next);
              }}
              className="bg-transparent text-sm font-medium tabular-nums outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
