"use client";

import type * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/hooks";

export interface SunburstDatum {
  name: string;
  /** Own size. Parents add their children's values to this. */
  value?: number;
  /** Child segments, drawn on the next ring out. */
  children?: SunburstDatum[];
  /** CSS colour. Top-level segments pick from the chart palette when not given; children inherit. */
  color?: string;
}

export interface SunburstChartProps {
  /** Root of the hierarchy. Shown in the centre. */
  data: SunburstDatum;
  /**
   * Rings visible at once. Deeper levels appear as you zoom in.
   * @default 3
   */
  rings?: number;
  /**
   * Width and height in pixels.
   * @default 320
   */
  size?: number;
  /** Formats values in the centre, tooltip and table. */
  format?: (value: number) => string;
  /** Called with the path of names when the zoomed segment changes. */
  onZoom?: (path: string[]) => void;
  /**
   * Accessible name for the chart.
   * @default "Sunburst chart"
   */
  title?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["var(--primary)", "oklch(0.7 0.15 230)", "oklch(0.72 0.16 155)", "oklch(0.75 0.15 70)", "oklch(0.66 0.2 15)"];
const TAU = Math.PI * 2;
const GAP = 2;

interface Arc {
  id: string;
  name: string;
  value: number;
  depth: number;
  x0: number;
  x1: number;
  color: string;
  parent: number;
  children: number[];
  path: string[];
}

function partition(root: SunburstDatum): Arc[] {
  const out: Arc[] = [];
  const total = (d: SunburstDatum): number => Math.max(0, d.value ?? 0) + (d.children ?? []).reduce((a, c) => a + total(c), 0);
  const visit = (d: SunburstDatum, depth: number, x0: number, x1: number, color: string, parent: number, path: string[]) => {
    const i = out.length;
    const v = total(d);
    const p = [...path, d.name];
    out.push({ id: p.join("/"), name: d.name, value: v, depth, x0, x1, color, parent, children: [], path: p });
    let x = x0;
    (d.children ?? []).forEach((c, k) => {
      const cv = total(c);
      const w = v ? ((x1 - x0) * cv) / v : 0;
      if (cv > 0) {
        out[i].children.push(out.length);
        visit(c, depth + 1, x, x + w, c.color ?? (depth === 0 ? PALETTE[k % PALETTE.length] : color), i, p);
      }
      x += w;
    });
  };
  visit(root, 0, 0, 1, root.color ?? "var(--muted)", -1, []);
  return out;
}

function arcPath(a0: number, a1: number, r0: number, r1: number, c: number) {
  const pt = (a: number, r: number) => `${c + Math.sin(a) * r},${c - Math.cos(a) * r}`;
  const sweep = a1 - a0;
  // Full circles need two halves; SVG can't draw a 360° arc in one command.
  if (sweep >= TAU - 1e-6) {
    const m = a0 + Math.PI;
    return `M${pt(a0, r1)}A${r1},${r1} 0 1 1 ${pt(m, r1)}A${r1},${r1} 0 1 1 ${pt(a0, r1)}M${pt(a0, r0)}A${r0},${r0} 0 1 0 ${pt(m, r0)}A${r0},${r0} 0 1 0 ${pt(a0, r0)}Z`;
  }
  const large = sweep > Math.PI ? 1 : 0;
  // Pad angle that keeps a constant pixel gap between neighbours.
  const p1 = Math.min(sweep / 2, GAP / 2 / r1);
  const p0 = Math.min(sweep / 2, GAP / 2 / Math.max(r0, 1));
  return `M${pt(a0 + p1, r1)}A${r1},${r1} 0 ${large} 1 ${pt(a1 - p1, r1)}L${pt(a1 - p0, r0)}A${r0},${r0} 0 ${large} 0 ${pt(a0 + p0, r0)}Z`;
}

type View = { x0: number; x1: number; depth: number };

/**
 * Concentric rings for nested breakdowns (bundle size, cloud spend). Click a segment to zoom
 * into it; the centre and breadcrumb take you back up, and hovering shows each segment's share.
 */
export function SunburstChart({ data, rings = 3, size = 320, format = (v) => v.toLocaleString("en-US"), onZoom, title = "Sunburst chart", className }: SunburstChartProps) {
  const uid = useId();
  const arcs = useMemo(() => partition(data), [data]);
  const [focus, setFocus] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const target: View = { x0: arcs[focus]?.x0 ?? 0, x1: arcs[focus]?.x1 ?? 1, depth: arcs[focus]?.depth ?? 0 };
  const [view, setView] = useState<View>(target);
  const viewRef = useRef(view);
  const figRef = useRef<HTMLElement>(null);
  viewRef.current = view;

  // Reset when the data changes shape and the focused index no longer exists.
  useEffect(() => {
    if (focus >= arcs.length) setFocus(0);
  }, [arcs, focus]);

  // Tween the visible window between zoom levels.
  useEffect(() => {
    const from = viewRef.current;
    if (reduce || (from.x0 === target.x0 && from.x1 === target.x1 && from.depth === target.depth)) {
      setView(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 450);
      const e = 1 - (1 - t) ** 3;
      setView({ x0: from.x0 + (target.x0 - from.x0) * e, x1: from.x1 + (target.x1 - from.x1) * e, depth: from.depth + (target.depth - from.depth) * e });
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target.x0, target.x1, target.depth, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const node = arcs[focus] ?? arcs[0];
  const c = size / 2;
  const hole = size * 0.18;
  const ringW = (c - 4 - hole) / rings;
  const span = Math.max(1e-9, view.x1 - view.x0);
  const angle = (x: number) => Math.max(0, Math.min(1, (x - view.x0) / span)) * TAU;

  const zoom = (i: number) => {
    if (i < 0 || !arcs[i]) return;
    setFocus(i);
    setHover(null);
    onZoom?.(arcs[i].path);
  };
  const up = () => node.parent >= 0 && zoom(node.parent);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === "Escape" || e.key === "Backspace") && node.parent >= 0) {
      e.preventDefault();
      const left = focus;
      up();
      // Keep focus inside the chart: land on the segment we just left.
      requestAnimationFrame(() => figRef.current?.querySelector<SVGElement>(`[data-arc="${left}"]`)?.focus());
    }
  };

  const share = (i: number) => {
    const a = arcs[i];
    const p = arcs[a.parent];
    const pct = (v: number, of: number) => `${of ? ((v / of) * 100).toFixed(1) : "0"}%`;
    return { ofParent: p ? pct(a.value, p.value) : "100%", ofTotal: pct(a.value, arcs[0].value), parent: p?.name };
  };
  const h = hover !== null ? arcs[hover] : null;
  const hs = hover !== null ? share(hover) : null;

  // Rows for the hidden table: every node below the root, indented by path.
  const tableRows = arcs.slice(1);

  return (
    <figure ref={figRef} className={cn("grid w-fit max-w-full justify-items-center gap-3", className)} onKeyDown={onKeyDown}>
      <nav aria-label="Sunburst path" className="flex max-w-full flex-wrap items-center gap-0.5 text-xs">
        {node.path.map((p, k) => {
          let idx = 0;
          for (let j = 1; j <= k; j++) idx = arcs[idx].children.find((ch) => arcs[ch].name === node.path[j]) ?? idx;
          const current = k === node.path.length - 1;
          return (
            <span key={k} className="inline-flex items-center gap-0.5">
              {k > 0 && <ChevronRight className="size-3 text-muted-foreground" aria-hidden />}
              <button
                type="button"
                aria-current={current ? "location" : undefined}
                disabled={current}
                onClick={() => zoom(idx)}
                className={cn("rounded-md px-1.5 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring", current ? "font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
              >
                {p}
              </button>
            </span>
          );
        })}
      </nav>
      <div className="relative max-w-full" style={{ width: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="h-auto max-w-full" role="group" aria-label={`${title}, showing ${node.name}`} aria-describedby={`${uid}-t`} onPointerLeave={() => setHover(null)}>
          {arcs.map((a, i) => {
            const d = a.depth - view.depth;
            if (i === 0 || d <= 0.001 || d > rings + 0.999) return null;
            const a0 = angle(a.x0);
            const a1 = angle(a.x1);
            if (a1 - a0 < 0.002) return null;
            const r0 = hole + (d - 1) * ringW;
            const r1 = Math.min(c - 4, r0 + ringW);
            const settled = a.depth - node.depth >= 1 && a.depth - node.depth <= rings && a.x0 >= node.x0 && a.x1 <= node.x1;
            const canZoom = a.children.length > 0;
            const s = share(i);
            const dim = hover !== null && hover !== i && !arcs[i].id.startsWith(arcs[hover].id + "/");
            const op = Math.max(0.35, 1 - (a.depth - 1) * 0.2);
            return (
              <path
                key={a.id}
                data-arc={i}
                d={arcPath(a0, a1, r0, r1, c)}
                fill={a.color}
                fillOpacity={dim ? op * 0.35 : op}
                tabIndex={settled ? 0 : -1}
                role={canZoom ? "button" : "img"}
                aria-label={`${a.name}: ${format(a.value)}, ${s.ofParent} of ${s.parent}${canZoom ? ". Press Enter to zoom in" : ""}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => canZoom && zoom(i)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && canZoom) {
                    e.preventDefault();
                    zoom(i);
                    requestAnimationFrame(() => figRef.current?.querySelector<HTMLElement>("[data-center]")?.focus());
                  }
                }}
                className={cn(
                  "stroke-card outline-none transition-[fill-opacity] duration-150 motion-reduce:transition-none focus-visible:stroke-ring focus-visible:[stroke-width:2]",
                  canZoom ? "cursor-pointer" : "cursor-default"
                )}
                strokeWidth={0.5}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <button
            type="button"
            data-center
            onClick={up}
            aria-label={node.parent >= 0 ? `${node.name}, ${format(node.value)}. Back to ${arcs[node.parent].name}` : `${node.name}, ${format(node.value)}`}
            aria-disabled={node.parent < 0 || undefined}
            className={cn(
              "pointer-events-auto grid place-items-center justify-items-center gap-0.5 rounded-full text-center outline-none focus-visible:ring-2 focus-visible:ring-ring",
              node.parent >= 0 ? "cursor-pointer hover:bg-muted/60" : "cursor-default"
            )}
            style={{ width: hole * 2 - 8, height: hole * 2 - 8, maxWidth: "36%", maxHeight: "36%" }}
          >
            {node.parent >= 0 && <ArrowLeft className="size-3.5 text-muted-foreground" aria-hidden />}
            <span className="max-w-full truncate px-1 text-xs font-medium">{node.name}</span>
            <span className="text-[11px] tabular-nums text-muted-foreground">{format(node.value)}</span>
          </button>
        </div>
        {h && hs && (
          <div className="pointer-events-none absolute left-1/2 top-2 z-10 grid min-w-40 -translate-x-1/2 animate-in gap-1 rounded-lg border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg backdrop-blur">
            <p className="flex items-center gap-2 font-medium">
              <span className="size-2 rounded-full" style={{ background: h.color }} />
              {h.name}
            </p>
            <p className="flex justify-between gap-4">
              <span className="text-muted-foreground">Value</span>
              <span className="tabular-nums">{format(h.value)}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span className="text-muted-foreground">Of {hs.parent}</span>
              <span className="tabular-nums">{hs.ofParent}</span>
            </p>
            {h.depth > 1 && (
              <p className="flex justify-between gap-4">
                <span className="text-muted-foreground">Of total</span>
                <span className="tabular-nums">{hs.ofTotal}</span>
              </p>
            )}
          </div>
        )}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Segment</th>
            <th scope="col">Value</th>
            <th scope="col">Share of parent</th>
          </tr>
        </thead>
        <tbody>
          {tableRows.map((a, k) => (
            <tr key={a.id}>
              <th scope="row">{a.path.slice(1).join(" / ")}</th>
              <td>{format(a.value)}</td>
              <td>{share(k + 1).ofParent}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
