"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ScatterPoint {
  x: number;
  y: number;
  /** Bubble size. Points are equal size when no point has one. */
  size?: number;
  /** Shown in the tooltip. */
  label?: string;
}

export interface ScatterSeries {
  name: string;
  points: ScatterPoint[];
  /** CSS colour. Picked from the palette when not given. */
  color?: string;
}

export interface ScatterChartProps {
  series: ScatterSeries[];
  /** Axis titles. */
  xLabel?: string;
  yLabel?: string;
  /** Formats x values. */
  formatX?: (v: number) => string;
  /** Formats y values. */
  formatY?: (v: number) => string;
  /**
   * Height in pixels.
   * @default 280
   */
  height?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["var(--primary)", "oklch(0.7 0.15 230)", "oklch(0.72 0.16 155)", "oklch(0.75 0.15 70)", "oklch(0.66 0.2 15)"];
const ticks = (lo: number, hi: number, n = 5) => {
  const span = hi - lo || 1;
  const step0 = span / n;
  const p = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.001; v += step) out.push(Number(v.toFixed(10)));
  if (out[out.length - 1] < hi) out.push(out[out.length - 1] + step);
  return out;
};

/**
 * Plots two measures against each other to show correlation and outliers, such as price vs.
 * conversion. Add a size to make it a bubble chart. Hover for details; click legend items to hide a series.
 */
export function ScatterChart({ series, xLabel, yLabel, formatX = (v) => v.toLocaleString("en-US"), formatY = (v) => v.toLocaleString("en-US"), height = 280, className }: ScatterChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [hover, setHover] = useState<{ s: number; p: number } | null>(null);
  const uid = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const all = series.flatMap((s) => s.points);
  const xt = useMemo(() => ticks(Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x))), [series]); // eslint-disable-line react-hooks/exhaustive-deps
  const yt = useMemo(() => ticks(Math.min(0, ...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))), [series]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxSize = Math.max(0, ...all.map((p) => p.size ?? 0));
  const pad = { l: 44, r: 12, t: 12, b: xLabel ? 40 : 26 };
  const W = Math.max(0, width - pad.l - pad.r);
  const H = height - pad.t - pad.b;
  const sx = (v: number) => pad.l + ((v - xt[0]) / (xt[xt.length - 1] - xt[0] || 1)) * W;
  const sy = (v: number) => pad.t + H - ((v - yt[0]) / (yt[yt.length - 1] - yt[0] || 1)) * H;
  const r = (p: ScatterPoint) => (maxSize ? 4 + Math.sqrt((p.size ?? 0) / maxSize) * 16 : 5);
  const color = (i: number) => series[i].color ?? PALETTE[i % PALETTE.length];
  const hp = hover ? series[hover.s].points[hover.p] : null;

  return (
    <figure className={cn("grid w-full gap-3", className)}>
      {yLabel && <span className="-mb-2 text-[11px] font-medium text-muted-foreground">{yLabel}</span>}
      <div ref={box} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-labelledby={`${uid}-t`} className="overflow-visible" onPointerLeave={() => setHover(null)}>
            {yt.map((t) => (
              <g key={`y${t}`}>
                <line x1={pad.l} x2={pad.l + W} y1={sy(t)} y2={sy(t)} stroke="var(--border)" strokeDasharray="3 3" />
                <text x={pad.l - 8} y={sy(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                  {formatY(t)}
                </text>
              </g>
            ))}
            {xt.map((t) => (
              <text key={`x${t}`} x={sx(t)} y={pad.t + H + 16} textAnchor="middle" className="fill-muted-foreground text-[11px] tabular-nums">
                {formatX(t)}
              </text>
            ))}
            {xLabel && (
              <text x={pad.l + W / 2} y={height - 4} textAnchor="middle" className="fill-muted-foreground text-[11px] font-medium">
                {xLabel}
              </text>
            )}
            {series.map((s, si) =>
              hidden.has(s.name)
                ? null
                : s.points.map((p, pi) => {
                    const on = hover?.s === si && hover.p === pi;
                    return (
                      <circle
                        key={`${si}-${pi}`}
                        cx={sx(p.x)}
                        cy={sy(p.y)}
                        r={r(p) + (on ? 2 : 0)}
                        fill={color(si)}
                        fillOpacity={maxSize ? 0.55 : 0.85}
                        stroke={color(si)}
                        strokeWidth={on ? 2 : 1}
                        className="cursor-pointer transition-[r] duration-150"
                        onPointerEnter={() => setHover({ s: si, p: pi })}
                      />
                    );
                  })
            )}
          </svg>
        )}
        {hp && hover && (
          <div className="pointer-events-none absolute z-10 min-w-32 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg" style={{ left: sx(hp.x), top: sy(hp.y) - r(hp) - 8 }}>
            <p className="flex items-center gap-1.5 font-medium">
              <span className="size-2 rounded-full" style={{ background: color(hover.s) }} />
              {hp.label ?? series[hover.s].name}
            </p>
            <p className="tabular-nums text-muted-foreground">
              {xLabel ?? "x"}: {formatX(hp.x)}
            </p>
            <p className="tabular-nums text-muted-foreground">
              {yLabel ?? "y"}: {formatY(hp.y)}
            </p>
          </div>
        )}
      </div>
      {series.length > 1 && (
        <figcaption className="flex flex-wrap justify-center gap-1.5">
          {series.map((s, i) => (
            <button
              key={s.name}
              type="button"
              aria-pressed={!hidden.has(s.name)}
              onClick={() =>
                setHidden((h) => {
                  const n = new Set(h);
                  n.has(s.name) ? n.delete(s.name) : n.add(s.name);
                  return n;
                })
              }
              className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-opacity", hidden.has(s.name) && "opacity-40")}
            >
              <span className="size-2 rounded-full" style={{ background: color(i) }} aria-hidden />
              {s.name}
            </button>
          ))}
        </figcaption>
      )}
      <table id={`${uid}-t`} className="sr-only">
        <caption>Scatter chart{xLabel && yLabel ? ` of ${yLabel} against ${xLabel}` : ""}</caption>
        <thead>
          <tr>
            <th scope="col">Series</th>
            <th scope="col">Point</th>
            <th scope="col">{xLabel ?? "x"}</th>
            <th scope="col">{yLabel ?? "y"}</th>
          </tr>
        </thead>
        <tbody>
          {series.flatMap((s) =>
            s.points.map((p, i) => (
              <tr key={`${s.name}-${i}`}>
                <td>{s.name}</td>
                <td>{p.label ?? i + 1}</td>
                <td>{formatX(p.x)}</td>
                <td>{formatY(p.y)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </figure>
  );
}
