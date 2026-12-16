"use client";

import type * as React from "react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface RadialBarDatum {
  label: string;
  value: number;
  /** CSS colour. Picked from the palette when not given. */
  color?: string;
}

export interface RadialBarChartProps {
  data: RadialBarDatum[];
  /** Full-circle value. Defaults to the largest value. */
  max?: number;
  /**
   * Diameter in pixels.
   * @default 220
   */
  size?: number;
  /**
   * How much of the circle the bars can fill, in degrees.
   * @default 270
   */
  sweep?: number;
  /** Formats values. */
  format?: (value: number) => string;
  /** Content in the middle. */
  center?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["var(--primary)", "oklch(0.7 0.15 230)", "oklch(0.72 0.16 155)", "oklch(0.75 0.15 70)", "oklch(0.66 0.2 15)", "oklch(0.6 0.17 300)"];

/**
 * Concentric progress arcs, one per item: goals by team, usage by plan limit, activity rings.
 * Bars animate in and the legend beside them carries the numbers.
 */
export function RadialBarChart({ data, max, size = 220, sweep = 270, format = (v) => v.toLocaleString("en-US"), center, className }: RadialBarChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId();
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  const gap = 4;
  const thick = Math.max(6, Math.min(16, (size / 2 - 30) / data.length - gap));
  const color = (i: number) => data[i].color ?? PALETTE[i % PALETTE.length];
  const start = -sweep / 2;
  const arc = (r: number, a0: number, a1: number) => {
    const p = (a: number) => [size / 2 + r * Math.sin((a * Math.PI) / 180), size / 2 - r * Math.cos((a * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };

  return (
    <figure className={cn("flex flex-wrap items-center justify-center gap-6", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} role="img" aria-labelledby={`${uid}-t`}>
          {data.map((d, i) => {
            const r = size / 2 - thick / 2 - i * (thick + gap);
            const len = (Math.PI * r * sweep) / 180;
            const t = Math.min(1, Math.max(0, d.value / top));
            return (
              <g key={d.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} className={cn("transition-opacity", hover !== null && hover !== i && "opacity-35")}>
                <path d={arc(r, start, start + sweep)} fill="none" stroke="var(--muted)" strokeWidth={thick} strokeLinecap="round" />
                {t > 0 && (
                  <path
                    d={arc(r, start, start + sweep)}
                    fill="none"
                    stroke={color(i)}
                    strokeWidth={thick}
                    strokeLinecap="round"
                    strokeDasharray={`${len * t} ${len}`}
                    className="motion-safe:animate-[rbc-in_1s_ease-out_both]"
                    style={{ ["--rbc-len" as string]: `${len}`, animationDelay: `${i * 90}ms` }}
                  />
                )}
              </g>
            );
          })}
        </svg>
        <style>{`@keyframes rbc-in{from{stroke-dashoffset:var(--rbc-len)}to{stroke-dashoffset:0}}`}</style>
        {(center || hover !== null) && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            {hover !== null ? (
              <span className="grid leading-tight">
                <span className="text-xl font-semibold tabular-nums">{format(data[hover].value)}</span>
                <span className="text-xs text-muted-foreground">{data[hover].label}</span>
              </span>
            ) : (
              center
            )}
          </div>
        )}
      </div>
      <figcaption>
        <ul className="grid gap-2">
          {data.map((d, i) => (
            <li key={d.label} className="flex items-center gap-2 text-sm" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <span className="size-2.5 rounded-full" style={{ background: color(i) }} aria-hidden />
              <span className="w-24 truncate text-muted-foreground">{d.label}</span>
              <span className="font-medium tabular-nums">{format(d.value)}</span>
            </li>
          ))}
        </ul>
      </figcaption>
      <table id={`${uid}-t`} className="sr-only">
        <caption>Radial bar chart</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
