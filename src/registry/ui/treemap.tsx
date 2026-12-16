"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TreemapDatum {
  label: string;
  value: number;
  /** CSS colour. Picked from the palette when not given. */
  color?: string;
}

export interface TreemapProps {
  data: TreemapDatum[];
  /**
   * Height in pixels.
   * @default 280
   */
  height?: number;
  /** Formats values in labels and the tooltip. */
  format?: (value: number) => string;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["oklch(0.62 0.17 255)", "oklch(0.66 0.15 165)", "oklch(0.72 0.15 75)", "oklch(0.63 0.19 20)", "oklch(0.6 0.17 300)", "oklch(0.68 0.12 210)", "oklch(0.7 0.14 120)"];

interface Box {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Squarified treemap layout: rows of boxes kept as close to square as possible. */
function squarify(values: number[], W: number, H: number): Box[] {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const items = values.map((v, i) => ({ i, a: (v / total) * W * H })).sort((a, b) => b.a - a.a);
  const out: Box[] = [];
  let x = 0;
  let y = 0;
  let w = W;
  let h = H;
  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0);
    const mx = Math.max(...row);
    const mn = Math.min(...row);
    return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
  };
  let row: typeof items = [];
  const layout = () => {
    const s = row.reduce((a, b) => a + b.a, 0);
    if (w >= h) {
      const rw = s / h;
      let yy = y;
      for (const r of row) {
        out.push({ i: r.i, x, y: yy, w: rw, h: r.a / rw });
        yy += r.a / rw;
      }
      x += rw;
      w -= rw;
    } else {
      const rh = s / w;
      let xx = x;
      for (const r of row) {
        out.push({ i: r.i, x: xx, y, w: r.a / rh, h: rh });
        xx += r.a / rh;
      }
      y += rh;
      h -= rh;
    }
    row = [];
  };
  for (const it of items) {
    if (it.a <= 0) continue;
    const side = Math.min(w, h);
    if (!row.length || worst([...row.map((r) => r.a), it.a], side) <= worst(row.map((r) => r.a), side)) row.push(it);
    else {
      layout();
      row.push(it);
    }
  }
  if (row.length) layout();
  return out;
}

/**
 * Shows how a total splits up (spend by service, storage by folder) as nested rectangles
 * sized by value. Hover or focus a box for its share.
 */
export function Treemap({ data, height = 280, format = (v) => v.toLocaleString("en-US"), className }: TreemapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const total = data.reduce((a, d) => a + d.value, 0);
  const boxes = useMemo(() => (width ? squarify(data.map((d) => Math.max(0, d.value)), width, height) : []), [data, width, height]);

  return (
    <figure className={cn("grid w-full gap-2", className)}>
      <div ref={ref} className="relative w-full overflow-hidden rounded-xl" style={{ height }} role="img" aria-labelledby={`${uid}-t`}>
        {boxes.map((b) => {
          const d = data[b.i];
          const share = total ? (d.value / total) * 100 : 0;
          const roomy = b.w > 70 && b.h > 40;
          return (
            <div
              key={d.label}
              tabIndex={0}
              aria-label={`${d.label}: ${format(d.value)}, ${share.toFixed(1)}%`}
              onPointerEnter={() => setHover(b.i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(b.i)}
              onBlur={() => setHover(null)}
              className={cn("absolute overflow-hidden border-2 border-background p-2 text-white outline-none transition-[opacity,filter] duration-200 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring", hover !== null && hover !== b.i && "opacity-60")}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h, background: d.color ?? PALETTE[b.i % PALETTE.length], borderRadius: 10 }}
            >
              {roomy && (
                <span className="grid leading-tight [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]" aria-hidden>
                  <span className="truncate text-[13px] font-semibold">{d.label}</span>
                  <span className="truncate text-xs opacity-85">{format(d.value)}</span>
                </span>
              )}
            </div>
          );
        })}
        {hover !== null && (
          <div className="pointer-events-none absolute left-2 top-2 z-20 animate-in rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg" aria-hidden>
            <p className="font-medium">{data[hover].label}</p>
            <p className="tabular-nums text-muted-foreground">
              {format(data[hover].value)} · {total ? ((data[hover].value / total) * 100).toFixed(1) : 0}%
            </p>
          </div>
        )}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>Treemap</caption>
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
