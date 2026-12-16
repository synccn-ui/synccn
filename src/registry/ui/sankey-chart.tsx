"use client";

import type * as React from "react";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface SankeyNode {
  /** Unique id that links refer to. */
  id: string;
  /** Label shown beside the node. Defaults to the id. */
  name?: string;
  /** CSS colour. Picked from the chart palette when not given. */
  color?: string;
}

export interface SankeyLink {
  /** Id of the node the flow leaves. */
  source: string;
  /** Id of the node the flow enters. */
  target: string;
  /** Size of the flow. */
  value: number;
}

export interface SankeyChartProps {
  nodes: SankeyNode[];
  /** Flows between nodes. Links that would form a cycle are ignored. */
  links: SankeyLink[];
  /**
   * Width of the drawing in viewBox units. The chart scales to fit its container.
   * @default 640
   */
  width?: number;
  /**
   * Height of the drawing in viewBox units.
   * @default 320
   */
  height?: number;
  /**
   * Width of each node bar.
   * @default 12
   */
  nodeWidth?: number;
  /**
   * Vertical gap between nodes in the same column.
   * @default 14
   */
  nodePadding?: number;
  /**
   * Colours each link with a gradient from its source to its target node, instead of the source colour.
   * @default true
   */
  gradient?: boolean;
  /** Formats values in labels, tooltips and the table. */
  format?: (value: number) => string;
  /**
   * Accessible name for the chart.
   * @default "Sankey chart"
   */
  title?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["var(--primary)", "oklch(0.7 0.15 230)", "oklch(0.72 0.16 155)", "oklch(0.75 0.15 70)", "oklch(0.66 0.2 15)"];
const LABEL = 110;

interface LaidNode extends SankeyNode {
  col: number;
  x: number;
  y: number;
  h: number;
  value: number;
  out: number;
  color: string;
}
interface LaidLink extends SankeyLink {
  i: number;
  sy: number;
  ty: number;
  w: number;
}

function layout(nodes: SankeyNode[], links: SankeyLink[], W: number, H: number, nw: number, pad: number) {
  const byId = new Map(nodes.map((n, i) => [n.id, i]));
  // Drop unknown ids, self-loops and links that would close a cycle.
  const adj = nodes.map(() => [] as number[]);
  const reach = (from: number, to: number): boolean => {
    const seen = new Set<number>();
    const stack = [from];
    while (stack.length) {
      const n = stack.pop()!;
      if (n === to) return true;
      if (seen.has(n)) continue;
      seen.add(n);
      stack.push(...adj[n]);
    }
    return false;
  };
  const valid: (SankeyLink & { s: number; t: number })[] = [];
  for (const l of links) {
    const s = byId.get(l.source);
    const t = byId.get(l.target);
    if (s === undefined || t === undefined || s === t || !(l.value > 0) || reach(t, s)) continue;
    adj[s].push(t);
    valid.push({ ...l, s, t });
  }
  // Longest path from any source gives the column.
  const col = nodes.map(() => 0);
  const indeg = nodes.map(() => 0);
  valid.forEach((l) => indeg[l.t]++);
  const queue = nodes.map((_, i) => i).filter((i) => indeg[i] === 0);
  while (queue.length) {
    const n = queue.shift()!;
    for (const t of adj[n]) {
      col[t] = Math.max(col[t], col[n] + 1);
      if (--indeg[t] === 0) queue.push(t);
    }
  }
  // Push sinks to the last column so endings line up on the right.
  const last = Math.max(0, ...col);
  nodes.forEach((_, i) => {
    if (adj[i].length === 0 && valid.some((l) => l.t === i)) col[i] = last;
  });
  const inV = nodes.map(() => 0);
  const outV = nodes.map(() => 0);
  valid.forEach((l) => {
    outV[l.s] += l.value;
    inV[l.t] += l.value;
  });
  const value = nodes.map((_, i) => Math.max(inV[i], outV[i]));
  const cols: number[][] = Array.from({ length: last + 1 }, () => []);
  nodes.forEach((_, i) => cols[col[i]].push(i));
  const scale = Math.min(
    ...cols.map((c) => {
      const sum = c.reduce((a, i) => a + value[i], 0);
      return sum ? (H - pad * Math.max(0, c.length - 1)) / sum : Infinity;
    })
  );
  const k = Number.isFinite(scale) ? Math.max(0, scale) : 0;
  const span = W - nw;
  const laid: LaidNode[] = nodes.map((n, i) => ({
    ...n,
    col: col[i],
    x: last ? (col[i] / last) * span : span / 2,
    y: 0,
    h: Math.max(1, value[i] * k),
    value: value[i],
    out: outV[i],
    color: n.color ?? PALETTE[i % PALETTE.length],
  }));
  const center = (i: number) => laid[i].y + laid[i].h / 2;
  const place = (c: number[]) => {
    const total = c.reduce((a, i) => a + laid[i].h, 0) + pad * Math.max(0, c.length - 1);
    let y = (H - total) / 2;
    for (const i of c) {
      laid[i].y = y;
      y += laid[i].h + pad;
    }
  };
  cols.forEach(place);
  // A few relaxation passes: order each column by the weighted centre of its neighbours.
  for (let pass = 0; pass < 4; pass++) {
    for (let c = 1; c <= last; c++) {
      const w = (i: number) => {
        const inc = valid.filter((l) => l.t === i);
        const tot = inc.reduce((a, l) => a + l.value, 0);
        return tot ? inc.reduce((a, l) => a + center(l.s) * l.value, 0) / tot : center(i);
      };
      const m = new Map(cols[c].map((i) => [i, w(i)]));
      cols[c].sort((p, q) => m.get(p)! - m.get(q)!);
      place(cols[c]);
    }
  }
  // Stack links on each node, ordered by the position of the other end so bands don't cross.
  const out: LaidLink[] = valid.map((l, i) => ({ ...l, i, sy: 0, ty: 0, w: l.value * k }));
  const so = nodes.map(() => 0);
  const to = nodes.map(() => 0);
  [...out].sort((p, q) => center(valid[p.i].t) - center(valid[q.i].t)).forEach((l) => {
    const s = valid[l.i].s;
    l.sy = laid[s].y + so[s] + l.w / 2;
    so[s] += l.w;
  });
  [...out].sort((p, q) => center(valid[p.i].s) - center(valid[q.i].s)).forEach((l) => {
    const t = valid[l.i].t;
    l.ty = laid[t].y + to[t] + l.w / 2;
    to[t] += l.w;
  });
  return { nodes: laid, links: out, idx: valid.map((l) => [l.s, l.t] as const), last };
}

/**
 * Flow diagram for funnels and budgets: columns come from the longest path, nodes are sized
 * by flow, and hovering a node or band lights up everything connected with its share of the source.
 */
export function SankeyChart({
  nodes,
  links,
  width = 640,
  height = 320,
  nodeWidth = 12,
  nodePadding = 14,
  gradient = true,
  format = (v) => v.toLocaleString("en-US"),
  title = "Sankey chart",
  className,
}: SankeyChartProps) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<{ kind: "node" | "link"; i: number; x: number; y: number } | null>(null);
  const L = useMemo(() => layout(nodes, links, width - LABEL * 2, height, nodeWidth, nodePadding), [nodes, links, width, height, nodeWidth, nodePadding]);
  const name = (n: SankeyNode) => n.name ?? n.id;

  // Everything upstream and downstream of the hovered item.
  const lit = useMemo(() => {
    if (!hover) return null;
    const ln = new Set<number>();
    const nn = new Set<number>();
    const walk = (start: number, dir: 0 | 1) => {
      const stack = [start];
      while (stack.length) {
        const n = stack.pop()!;
        L.idx.forEach((st, li) => {
          if (st[dir] === n && !ln.has(li)) {
            ln.add(li);
            nn.add(st[1 - dir]);
            stack.push(st[1 - dir]);
          }
        });
      }
    };
    if (hover.kind === "node") {
      nn.add(hover.i);
      walk(hover.i, 0);
      walk(hover.i, 1);
    } else {
      const [s, t] = L.idx[hover.i];
      ln.add(hover.i);
      nn.add(s).add(t);
    }
    return { ln, nn };
  }, [hover, L]);

  const pct = (v: number, of: number) => (of ? `${((v / of) * 100).toFixed(v / of < 0.1 ? 1 : 0)}%` : "—");
  const path = (l: LaidLink) => {
    const [s, t] = L.idx[l.i];
    const x0 = L.nodes[s].x + nodeWidth;
    const x1 = L.nodes[t].x;
    const xm = (x0 + x1) / 2;
    return `M${x0},${l.sy}C${xm},${l.sy} ${xm},${l.ty} ${x1},${l.ty}`;
  };
  const show = (kind: "node" | "link", i: number) => (e: React.PointerEvent | React.FocusEvent) => {
    const box = (e.currentTarget as SVGElement).ownerSVGElement?.getBoundingClientRect();
    const pe = "clientX" in e ? e : null;
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    setHover({ kind, i, x: (pe ? pe.clientX : r.left + r.width / 2) - (box?.left ?? 0), y: (pe ? pe.clientY : r.top) - (box?.top ?? 0) });
  };

  const tip = (() => {
    if (!hover) return null;
    if (hover.kind === "node") {
      const n = L.nodes[hover.i];
      const incoming = L.idx.filter(([, t]) => t === hover.i).length > 0;
      return (
        <>
          <p className="flex items-center gap-2 font-medium">
            <span className="size-2 rounded-full" style={{ background: n.color }} />
            {name(n)}
          </p>
          <p className="flex justify-between gap-4">
            <span className="text-muted-foreground">{incoming ? "Inflow" : "Total"}</span>
            <span className="tabular-nums">{format(n.value)}</span>
          </p>
          {n.out > 0 && incoming && (
            <p className="flex justify-between gap-4">
              <span className="text-muted-foreground">Passed on</span>
              <span className="tabular-nums">{pct(n.out, n.value)}</span>
            </p>
          )}
        </>
      );
    }
    const l = L.links[hover.i];
    const [s, t] = L.idx[hover.i];
    return (
      <>
        <p className="font-medium">
          {name(L.nodes[s])} → {name(L.nodes[t])}
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted-foreground">Value</span>
          <span className="tabular-nums">{format(l.value)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted-foreground">Of {name(L.nodes[s])}</span>
          <span className="tabular-nums">{pct(l.value, L.nodes[s].value)}</span>
        </p>
      </>
    );
  })();

  return (
    <figure className={cn("relative w-full", className)}>
      <svg viewBox={`${-LABEL} 0 ${width} ${height}`} className="h-auto w-full overflow-visible" role="group" aria-label={title} aria-describedby={`${uid}-t`} onPointerLeave={() => setHover(null)}>
        {gradient && (
          <defs>
            {L.links.map((l) => {
              const [s, t] = L.idx[l.i];
              return (
                <linearGradient key={l.i} id={`${uid}-g${l.i}`} gradientUnits="userSpaceOnUse" x1={L.nodes[s].x + nodeWidth} x2={L.nodes[t].x}>
                  <stop offset="0%" stopColor={L.nodes[s].color} />
                  <stop offset="100%" stopColor={L.nodes[t].color} />
                </linearGradient>
              );
            })}
          </defs>
        )}
        <g fill="none">
          {L.links.map((l) => {
            const on = lit?.ln.has(l.i);
            return (
              <path
                key={l.i}
                d={path(l)}
                stroke={gradient ? `url(#${uid}-g${l.i})` : L.nodes[L.idx[l.i][0]].color}
                strokeWidth={Math.max(1, l.w)}
                strokeOpacity={lit ? (on ? 0.6 : 0.08) : 0.32}
                className="cursor-pointer transition-[stroke-opacity] duration-200 motion-reduce:transition-none"
                onPointerMove={show("link", l.i)}
              />
            );
          })}
        </g>
        {L.nodes.map((n, i) => {
          if (!n.value) return null;
          const right = n.col === L.last && L.last > 0;
          const dim = lit && !lit.nn.has(i);
          return (
            <g
              key={n.id}
              tabIndex={0}
              role="img"
              aria-label={`${name(n)}: ${format(n.value)}`}
              onPointerMove={show("node", i)}
              onFocus={show("node", i)}
              onBlur={() => setHover(null)}
              className={cn("cursor-pointer outline-none transition-opacity duration-200 motion-reduce:transition-none [&:focus-visible>rect]:stroke-ring [&:focus-visible>rect]:stroke-2", dim && "opacity-30")}
            >
              <rect x={n.x} y={n.y} width={nodeWidth} height={n.h} rx={2} fill={n.color} stroke="transparent" />
              <text x={right ? n.x + nodeWidth + 6 : n.x - 6} y={n.y + n.h / 2} textAnchor={right ? "start" : "end"} dominantBaseline="middle" className="pointer-events-none fill-foreground text-[11px]">
                <tspan className="font-medium">{name(n)}</tspan>
                <tspan x={right ? n.x + nodeWidth + 6 : n.x - 6} dy="1.25em" className="fill-muted-foreground tabular-nums">
                  {format(n.value)}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
      {hover && tip && (
        <div
          className="pointer-events-none absolute z-10 grid min-w-40 -translate-x-1/2 -translate-y-[calc(100%+10px)] animate-in gap-1 rounded-lg border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg backdrop-blur"
          style={{ left: `clamp(80px, ${hover.x}px, calc(100% - 80px))`, top: Math.max(hover.y, 70) }}
        >
          {tip}
        </div>
      )}
      <table id={`${uid}-t`} className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">From</th>
            <th scope="col">To</th>
            <th scope="col">Value</th>
            <th scope="col">Share of source</th>
          </tr>
        </thead>
        <tbody>
          {L.links.map((l) => {
            const [s, t] = L.idx[l.i];
            return (
              <tr key={l.i}>
                <td>{name(L.nodes[s])}</td>
                <td>{name(L.nodes[t])}</td>
                <td>{format(l.value)}</td>
                <td>{pct(l.value, L.nodes[s].value)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </figure>
  );
}
