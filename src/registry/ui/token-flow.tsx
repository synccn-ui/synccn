"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FlowNode {
  id: string;
  label: string;
  /** Column, from 0 on the left. */
  column: number;
  color?: string;
}

export interface FlowLink {
  source: string;
  target: string;
  value: number;
}

export interface TokenFlowProps {
  nodes: FlowNode[];
  links: FlowLink[];
  /** Formats values. */
  format?: (v: number) => string;
  /**
   * Height in pixels.
   * @default 300
   */
  height?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["oklch(0.62 0.17 255)", "oklch(0.66 0.15 165)", "oklch(0.72 0.15 75)", "oklch(0.63 0.19 20)", "oklch(0.6 0.17 300)", "oklch(0.68 0.12 210)", "oklch(0.7 0.14 120)"];

/**
 * A Sankey diagram of where tokens (or money, or requests) go: from sources, through models,
 * to outcomes. Band width is the amount. Hover a node or band to trace it.
 */
export function TokenFlow({ nodes, links, format = (v) => v.toLocaleString("en-US"), height = 300, className }: TokenFlowProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<{ node?: string; link?: number } | null>(null);
  const uid = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (!width) return null;
    const cols = Math.max(...nodes.map((n) => n.column)) + 1;
    const NW = 12;
    const GAP = 14;
    const labelRoom = Math.min(120, width * 0.2);
    const val = (id: string) => Math.max(links.filter((l) => l.source === id).reduce((a, l) => a + l.value, 0), links.filter((l) => l.target === id).reduce((a, l) => a + l.value, 0));
    const byCol = Array.from({ length: cols }, (_, c) => nodes.filter((n) => n.column === c));
    const scale = Math.min(...byCol.map((ns) => (height - GAP * (ns.length - 1)) / Math.max(1, ns.reduce((a, n) => a + val(n.id), 0))));
    const pos = new Map<string, { x: number; y: number; h: number; color: string; v: number }>();
    let ci = 0;
    const colX = (c: number) => labelRoom + ((width - labelRoom * 2 - NW) * c) / Math.max(1, cols - 1);
    byCol.forEach((ns, c) => {
      const total = ns.reduce((a, n) => a + val(n.id), 0) * scale + GAP * (ns.length - 1);
      let y = (height - total) / 2;
      ns.forEach((n) => {
        const h = Math.max(2, val(n.id) * scale);
        pos.set(n.id, { x: colX(c), y, h, color: n.color ?? PALETTE[ci++ % PALETTE.length], v: val(n.id) });
        y += h + GAP;
      });
    });
    const outY = new Map<string, number>();
    const inY = new Map<string, number>();
    const bands = links.map((l, i) => {
      const s = pos.get(l.source)!;
      const t = pos.get(l.target)!;
      const w = l.value * scale;
      const y0 = (outY.get(l.source) ?? s.y) + w / 2;
      const y1 = (inY.get(l.target) ?? t.y) + w / 2;
      outY.set(l.source, y0 + w / 2);
      inY.set(l.target, y1 + w / 2);
      const x0 = s.x + NW;
      const x1 = t.x;
      const mx = (x0 + x1) / 2;
      return { i, l, w, color: s.color, d: `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}` };
    });
    return { pos, bands, NW, cols };
  }, [nodes, links, width, height]);

  const lit = (b: { i: number; l: FlowLink }) => !hover || hover.link === b.i || hover.node === b.l.source || hover.node === b.l.target;

  return (
    <figure className={cn("grid w-full gap-2", className)}>
      <div ref={box} className="relative w-full" style={{ height }} onPointerLeave={() => setHover(null)}>
        {layout && (
          <svg width={width} height={height} role="img" aria-labelledby={`${uid}-t`} className="overflow-visible">
            {layout.bands.map((b) => (
              <path key={b.i} d={b.d} fill="none" stroke={b.color} strokeWidth={Math.max(1, b.w)} strokeOpacity={lit(b) ? (hover ? 0.55 : 0.32) : 0.08} className="cursor-pointer transition-[stroke-opacity] duration-200" onPointerEnter={() => setHover({ link: b.i })}>
                <title>{`${nodes.find((n) => n.id === b.l.source)?.label} → ${nodes.find((n) => n.id === b.l.target)?.label}: ${format(b.l.value)}`}</title>
              </path>
            ))}
            {nodes.map((n) => {
              const p = layout.pos.get(n.id)!;
              const left = n.column === 0;
              const right = n.column === layout.cols - 1;
              return (
                <g key={n.id} onPointerEnter={() => setHover({ node: n.id })} className="cursor-pointer">
                  <rect x={p.x} y={p.y} width={layout.NW} height={p.h} rx={3} fill={p.color} opacity={!hover || hover.node === n.id || layout.bands.some((b) => lit(b) && (b.l.source === n.id || b.l.target === n.id)) ? 1 : 0.3} />
                  <text x={left ? p.x - 8 : right ? p.x + layout.NW + 8 : p.x + layout.NW / 2} y={left || right ? p.y + p.h / 2 : p.y - 6} textAnchor={left ? "end" : right ? "start" : "middle"} dy={left || right ? "-0.15em" : 0} className="fill-foreground text-[12px] font-medium [paint-order:stroke] [stroke:var(--background)] [stroke-width:3px] [stroke-linejoin:round]">
                    {n.label}
                  </text>
                  {(left || right) && (
                    <text x={left ? p.x - 8 : p.x + layout.NW + 8} y={p.y + p.h / 2} dy="1em" textAnchor={left ? "end" : "start"} className="fill-muted-foreground text-[11px] tabular-nums">
                      {format(p.v)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>Flow</caption>
        <tbody>
          {links.map((l, i) => (
            <tr key={i}>
              <td>{nodes.find((n) => n.id === l.source)?.label}</td>
              <td>{nodes.find((n) => n.id === l.target)?.label}</td>
              <td>{format(l.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
