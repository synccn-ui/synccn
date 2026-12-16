"use client";

import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ComboSeries {
  /** Field read from each data row. */
  key: string;
  name: string;
  /** "bar" draws bars on the left axis; "line" draws a line, on the right axis when `dualAxis` is on. */
  type: "bar" | "line";
  /** CSS colour. Picked from the chart palette when not given. */
  color?: string;
  /** Puts this series on a specific axis, overriding the default for its type. */
  axis?: "left" | "right";
}

export interface ComboChartProps {
  /** One entry per category: a label plus a value for each series key. */
  data: ({ label: string } & Record<string, number | string>)[];
  series: ComboSeries[];
  /**
   * Height in pixels.
   * @default 280
   */
  height?: number;
  /**
   * Gives lines their own axis on the right.
   * @default true
   */
  dualAxis?: boolean;
  /**
   * Stacks bars on top of each other instead of side by side.
   * @default false
   */
  stacked?: boolean;
  /**
   * Draws lines as smooth curves.
   * @default false
   */
  smooth?: boolean;
  /**
   * Draws horizontal gridlines.
   * @default true
   */
  grid?: boolean;
  /**
   * Formats the left axis and its series in the tooltip.
   * @default toLocaleString
   */
  format?: (value: number) => string;
  /**
   * Formats the right axis and its series in the tooltip.
   * @default the left axis format
   */
  formatRight?: (value: number) => string;
  /**
   * Accessible caption for the chart.
   * @default "Combo chart"
   */
  title?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["var(--primary)", "oklch(0.7 0.15 230)", "oklch(0.72 0.16 155)", "oklch(0.75 0.15 70)", "oklch(0.66 0.2 15)"];

/** Rounded tick values from 0 (or the minimum) up past the maximum. */
function niceTicks(min: number, max: number, count = 5): number[] {
  if (max === min) max = min + 1;
  const raw = (max - min) / (count - 1);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

const smoothPath = (pts: [number, number][]) => {
  if (pts.length < 2) return pts.map(([x, y]) => `M${x},${y}`).join("");
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[Math.max(0, i - 1)];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const [x3, y3] = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${x1 + (x2 - x0) / 6},${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6},${y2 - (y3 - y1) / 6} ${x2},${y2}`;
  }
  return d;
};

/**
 * Bars and lines over the same categories, with an optional second axis on the right for
 * rates or percentages. Hover for every series at once; click legend items to hide a series.
 */
export function ComboChart({
  data,
  series,
  height = 280,
  dualAxis = true,
  stacked = false,
  smooth = false,
  grid = true,
  format = (v) => v.toLocaleString("en-US"),
  formatRight,
  title = "Combo chart",
  className,
}: ComboChartProps) {
  const box = useRef<HTMLDivElement>(null);
  // Fallback width for server rendering; the SVG scales by viewBox until it's measured.
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const uid = useId();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = width || 640;
  const fmtR = formatRight ?? format;
  const color = (s: ComboSeries) => s.color ?? PALETTE[series.indexOf(s) % PALETTE.length];
  const axisOf = (s: ComboSeries) => s.axis ?? (dualAxis && s.type === "line" ? "right" : "left");
  const fmtOf = (s: ComboSeries) => (axisOf(s) === "right" ? fmtR : format);
  const val = (d: ComboChartProps["data"][number], k: string) => Number(d[k]) || 0;
  const active = series.filter((s) => !hidden.has(s.key));
  const bars = active.filter((s) => s.type === "bar");
  const lines = active.filter((s) => s.type === "line");

  const extent = (side: "left" | "right") => {
    const on = active.filter((s) => axisOf(s) === side);
    const sideBars = on.filter((s) => s.type === "bar");
    const vals = on.filter((s) => s.type === "line" || !stacked).flatMap((s) => data.map((d) => val(d, s.key)));
    if (stacked && sideBars.length) data.forEach((d) => vals.push(sideBars.reduce((a, b) => a + val(d, b.key), 0)));
    return niceTicks(Math.min(0, ...vals), Math.max(0, ...vals));
  };
  const lt = extent("left");
  const hasRight = series.some((s) => axisOf(s) === "right");
  const rt = extent("right");

  const narrow = W < 420;
  const pad = { l: narrow ? 40 : 52, r: hasRight ? (narrow ? 40 : 52) : 12, t: 12, b: 28 };
  const iw = Math.max(1, W - pad.l - pad.r);
  const ih = Math.max(1, height - pad.t - pad.b);
  const band = iw / Math.max(1, data.length);
  const cx = (i: number) => pad.l + band * (i + 0.5);
  const scale = (t: number[]) => (v: number) => pad.t + ih - ((v - t[0]) / (t[t.length - 1] - t[0] || 1)) * ih;
  const yl = scale(lt);
  const yr = scale(rt);
  const yOf = (s: ComboSeries) => (axisOf(s) === "right" ? yr : yl);
  const barW = Math.min(48, band * 0.7);
  const step = Math.ceil(data.length / Math.max(1, Math.floor(iw / (narrow ? 48 : 64))));

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const i = Math.floor((x - pad.l) / band);
    setHover(i >= 0 && i < data.length ? i : null);
  };

  const toggle = (k: string) =>
    setHidden((h) => {
      const n = new Set(h);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });

  return (
    <figure className={cn("grid w-full gap-3", className)}>
      <figcaption className="flex flex-wrap justify-center gap-1.5">
        {series.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={!hidden.has(s.key)}
            onClick={() => toggle(s.key)}
            className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-opacity focus-visible:outline-2 focus-visible:outline-ring", hidden.has(s.key) && "opacity-40")}
          >
            {s.type === "bar" ? <span className="size-2.5 rounded-sm" style={{ background: color(s) }} aria-hidden /> : <span className="h-0.5 w-3 rounded-full" style={{ background: color(s) }} aria-hidden />}
            {s.name}
          </button>
        ))}
      </figcaption>
      <div ref={box} className="relative w-full" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={width ? height : undefined} role="img" aria-labelledby={`${uid}-t`} className="block overflow-visible">
          {lt.map((t) => (
            <g key={`l${t}`}>
              {grid && <line x1={pad.l} x2={W - pad.r} y1={yl(t)} y2={yl(t)} className="stroke-border" strokeDasharray={t === 0 ? undefined : "3 4"} />}
              <text x={pad.l - 8} y={yl(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {hasRight &&
            rt.map((t, i) => (
              <text key={`r${t}`} x={W - pad.r + 8} y={pad.t + ih - (i / (rt.length - 1 || 1)) * ih} dy="0.32em" className="fill-muted-foreground text-[11px] tabular-nums">
                {fmtR(t)}
              </text>
            ))}
          {data.map(
            (d, i) =>
              (i % step === 0 || i === data.length - 1) && (
                <text key={d.label} x={cx(i)} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {d.label}
                </text>
              )
          )}
          {hover !== null && <rect x={pad.l + band * hover} y={pad.t} width={band} height={ih} className="fill-muted/60" />}
          {data.map((d, i) => {
            if (stacked) {
              let acc = 0;
              return (
                <g key={d.label} className={cn("transition-opacity", hover !== null && hover !== i && "opacity-60")}>
                  {bars.map((s, bi) => {
                    const v = val(d, s.key);
                    const y0 = yOf(s)(acc);
                    acc += v;
                    const y1 = yOf(s)(acc);
                    const top = bi === bars.length - 1;
                    return <rect key={s.key} x={cx(i) - barW / 2} y={Math.min(y0, y1)} width={barW} height={Math.abs(y0 - y1)} rx={top ? 3 : 0} fill={color(s)} />;
                  })}
                </g>
              );
            }
            const w = barW / Math.max(1, bars.length);
            return (
              <g key={d.label} className={cn("transition-opacity", hover !== null && hover !== i && "opacity-60")}>
                {bars.map((s, bi) => {
                  const y0 = yOf(s)(0);
                  const y1 = yOf(s)(val(d, s.key));
                  return <rect key={s.key} x={cx(i) - barW / 2 + bi * w + 1} y={Math.min(y0, y1)} width={Math.max(1, w - 2)} height={Math.abs(y0 - y1)} rx={3} fill={color(s)} />;
                })}
              </g>
            );
          })}
          {lines.map((s) => {
            const pts = data.map((d, i) => [cx(i), yOf(s)(val(d, s.key))] as [number, number]);
            return (
              <g key={s.key}>
                <path d={smooth ? smoothPath(pts) : pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("")} fill="none" stroke={color(s)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {pts.map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={hover === i ? 4 : 2.5} fill="var(--background)" stroke={color(s)} strokeWidth={2} />
                ))}
              </g>
            );
          })}
          {hover !== null && <line x1={cx(hover)} x2={cx(hover)} y1={pad.t} y2={pad.t + ih} className="stroke-foreground/25" strokeDasharray="3 3" />}
        </svg>
        {hover !== null && data[hover] && (
          <div
            className="pointer-events-none absolute top-2 z-10 grid min-w-40 animate-in gap-1 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
            style={cx(hover) > W / 2 ? { right: `${((W - cx(hover)) / W) * 100}%`, marginRight: 12 } : { left: `${(cx(hover) / W) * 100}%`, marginLeft: 12 }}
          >
            <p className="font-medium">{data[hover].label}</p>
            {active.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span className={s.type === "bar" ? "size-2 rounded-sm" : "h-0.5 w-2.5 rounded-full"} style={{ background: color(s) }} />
                <span className="flex-1 text-muted-foreground">{s.name}</span>
                <span className="tabular-nums">{fmtOf(s)(val(data[hover], s.key))}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              {series.map((s) => (
                <td key={s.key}>{fmtOf(s)(val(d, s.key))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
