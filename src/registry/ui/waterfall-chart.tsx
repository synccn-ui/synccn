"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface WaterfallStep {
  label: string;
  /** Change from the previous step. For a total, ignored, except on the first step where it sets the starting value. */
  value: number;
  /** Draws a full bar from zero showing the running total. */
  total?: boolean;
}

export interface WaterfallChartProps {
  steps: WaterfallStep[];
  format?: (v: number) => string;
  /**
   * Height of the plot in pixels.
   * @default 260
   */
  height?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * How you got from one number to another: each increase or decrease as a floating bar, with
 * totals from zero. For revenue bridges, budget changes or where the time in a request went.
 */
export function WaterfallChart({ steps, format = (v) => v.toLocaleString("en-US"), height = 260, className }: WaterfallChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId();
  let run = 0;
  const bars = steps.map((s) => {
    if (s.total) {
      // A total at the very start sets the starting value.
      if (run === 0 && s.value) run = s.value;
      return { s, from: 0, to: run, kind: "total" as const };
    }
    const from = run;
    run += s.value;
    return { s, from, to: run, kind: s.value >= 0 ? ("up" as const) : ("down" as const) };
  });
  const lo = Math.min(0, ...bars.map((b) => Math.min(b.from, b.to)));
  const hi = Math.max(...bars.map((b) => Math.max(b.from, b.to)));
  const pct = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const color = { up: "bg-success", down: "bg-destructive", total: "bg-primary" };

  return (
    <figure className={cn("grid w-full gap-2", className)}>
      <div className="relative grid items-end gap-2" style={{ height, gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} role="img" aria-labelledby={`${uid}-t`}>
        <span aria-hidden className="absolute inset-x-0 border-t border-dashed" style={{ bottom: `${pct(0)}%` }} />
        {bars.map((b, i) => {
          const bottom = pct(Math.min(b.from, b.to));
          const h = Math.max(0.8, pct(Math.max(b.from, b.to)) - bottom);
          const next = bars[i + 1];
          return (
            <div key={i} className="relative h-full" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <div className={cn("absolute inset-x-[8%] rounded-[4px] transition-opacity", color[b.kind], hover !== null && hover !== i && "opacity-45")} style={{ bottom: `${bottom}%`, height: `${h}%` }}>
                <span className={cn("absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium tabular-nums", b.kind === "down" ? "top-full mt-1" : "bottom-full mb-1")}>
                  {b.kind === "total" ? format(b.to) : `${b.s.value >= 0 ? "+" : "−"}${format(Math.abs(b.s.value))}`}
                </span>
              </div>
              {next && <span aria-hidden className="absolute -right-2 left-[92%] border-t border-muted-foreground/40" style={{ bottom: `${pct(b.to)}%` }} />}
            </div>
          );
        })}
      </div>
      <div className="grid gap-2 text-center text-[11px] text-muted-foreground" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s) => (
          <span key={s.label} className={cn("truncate", s.total && "font-medium text-foreground")}>
            {s.label}
          </span>
        ))}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>Waterfall chart</caption>
        <tbody>
          {bars.map((b) => (
            <tr key={b.s.label}>
              <th scope="row">{b.s.label}</th>
              <td>{b.kind === "total" ? `Total ${format(b.to)}` : `${b.s.value >= 0 ? "Plus" : "Minus"} ${format(Math.abs(b.s.value))}, running total ${format(b.to)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
