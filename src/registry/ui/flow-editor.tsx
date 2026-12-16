"use client";

import type * as React from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Lock, LockOpen, Maximize, Minus, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useControllable, useMediaQuery } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type FlowNodeStatus = "idle" | "running" | "success" | "error";

export interface FlowPort {
  id: string;
  /** Shown inside the node next to the port. Labelled ports get a row each. */
  label?: string;
}

export interface FlowNode {
  id: string;
  /** Top-left corner on the canvas, in canvas pixels. */
  position: { x: number; y: number };
  title: string;
  /** Second line under the title. */
  subtitle?: string;
  /** A lucide icon component shown in a tile before the title. */
  icon?: LucideIcon;
  /** Status dot in the corner. Running also pulses and tints the border. */
  status?: FlowNodeStatus;
  /** Input ports on the left. Defaults to one; pass [] for none. */
  inputs?: FlowPort[];
  /** Output ports on the right. Defaults to one; pass [] for none. */
  outputs?: FlowPort[];
  /** Card width in canvas pixels. Defaults to 220. */
  width?: number;
  /** Anything else you want to keep with the node (read it in renderNode). */
  data?: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  /** Id of the node the edge leaves. */
  source: string;
  /** Output port id on the source. Defaults to its first output. */
  sourcePort?: string;
  /** Id of the node the edge enters. */
  target: string;
  /** Input port id on the target. Defaults to its first input. */
  targetPort?: string;
  /** Small text in the middle of the curve. */
  label?: string;
  /** Draws a dashed stroke that flows towards the target. */
  animated?: boolean;
}

export interface FlowConnection {
  source: string;
  sourcePort: string;
  target: string;
  targetPort: string;
}

export interface FlowSelection {
  nodes: string[];
  edges: string[];
}

export interface FlowViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface FlowEditorProps {
  /** Controlled nodes. */
  nodes?: FlowNode[];
  /** Initial nodes when uncontrolled. */
  defaultNodes?: FlowNode[];
  /** Called with the full node list after a move, nudge or delete. */
  onNodesChange?: (nodes: FlowNode[]) => void;
  /** Controlled edges. */
  edges?: FlowEdge[];
  /** Initial edges when uncontrolled. */
  defaultEdges?: FlowEdge[];
  /** Called with the full edge list after a connect or delete. */
  onEdgesChange?: (edges: FlowEdge[]) => void;
  /** Called when the user connects an output to an input. The edge is added for you as well. */
  onConnect?: (connection: FlowConnection) => void;
  /** Called with the selected node and edge ids whenever the selection changes. */
  onSelectionChange?: (selection: FlowSelection) => void;
  /** Replaces the card content (title, icon, status). Ports are still drawn around it. */
  renderNode?: (node: FlowNode, state: { selected: boolean }) => React.ReactNode;
  /** Snap dragged nodes to the grid. */
  snapToGrid?: boolean;
  /** Grid spacing in canvas pixels, used for the dots, snapping and nudging. */
  gridSize?: number;
  /** Smallest zoom level. */
  minZoom?: number;
  /** Largest zoom level. */
  maxZoom?: number;
  /** Zoom to fit every node once they've been measured. */
  fitView?: boolean;
  /** Show the minimap in the bottom-right corner. */
  showMinimap?: boolean;
  /** Show zoom, fit and lock buttons in the bottom-left corner. */
  showControls?: boolean;
  /** Start locked: nodes can be selected and the canvas panned, but nothing can be moved, connected or deleted. */
  defaultLocked?: boolean;
  /**
   * Accessible name for the canvas.
   * @default "Flow editor"
   */
  "aria-label"?: string;
  /** Extra classes for the root element. Set a height here (defaults to h-[480px]). */
  className?: string;
}

const DEFAULT_IN: FlowPort[] = [{ id: "in" }];
const DEFAULT_OUT: FlowPort[] = [{ id: "out" }];
const NODE_W = 220;
const inputsOf = (n: FlowNode) => n.inputs ?? DEFAULT_IN;
const outputsOf = (n: FlowNode) => n.outputs ?? DEFAULT_OUT;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface Metrics {
  w: number;
  h: number;
  /** Port centre from the node's top, keyed `in:id` / `out:id`. */
  ports: Record<string, number>;
}

type Point = { x: number; y: number };
type PortRef = { node: string; port: string };

type Gesture =
  | { kind: "pan"; id: number; sx: number; sy: number; vx: number; vy: number; moved: boolean; clear: boolean }
  | { kind: "drag"; id: number; sx: number; sy: number; starts: Record<string, Point>; moved: boolean; node: string; collapse: boolean }
  | { kind: "connect"; id: number; sx: number; sy: number; moved: boolean }
  | { kind: "marquee"; id: number; wx: number; wy: number; base: string[] }
  | { kind: "pinch"; d: number; mx: number; my: number; vp: FlowViewport };

/** Smooth left-to-right bezier between two points. */
function bezier(s: Point, t: Point) {
  const c = Math.max(48, Math.abs(t.x - s.x) * 0.5, s.x > t.x ? Math.abs(t.y - s.y) * 0.4 : 0);
  return `M ${s.x} ${s.y} C ${s.x + c} ${s.y}, ${t.x - c} ${t.y}, ${t.x} ${t.y}`;
}

/** Offset of `el` from the top of `root`, ignoring transforms. */
function relTop(el: HTMLElement, root: HTMLElement) {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return y;
}

const STATUS: Record<FlowNodeStatus, { dot: string; label: string }> = {
  idle: { dot: "bg-muted-foreground/40", label: "Idle" },
  running: { dot: "bg-primary animate-pulse", label: "Running" },
  success: { dot: "bg-success", label: "Succeeded" },
  error: { dot: "bg-destructive", label: "Failed" },
};

/**
 * A node and workflow editor with no dependencies: pan and zoom an infinite canvas, drag nodes
 * on a grid, connect ports with bezier edges, marquee-select, and get around with a minimap.
 */
export function FlowEditor({
  nodes: nodesProp,
  defaultNodes,
  onNodesChange,
  edges: edgesProp,
  defaultEdges,
  onEdgesChange,
  onConnect,
  onSelectionChange,
  renderNode,
  snapToGrid = true,
  gridSize = 16,
  minZoom = 0.25,
  maxZoom = 2,
  fitView = true,
  showMinimap = true,
  showControls = true,
  defaultLocked = false,
  "aria-label": ariaLabel = "Flow editor",
  className,
}: FlowEditorProps) {
  const [nodes, setNodes] = useControllable({ value: nodesProp, defaultValue: defaultNodes ?? [], onChange: onNodesChange });
  const [edges, setEdges] = useControllable({ value: edgesProp, defaultValue: defaultEdges ?? [], onChange: onEdgesChange });
  const [vp, setVp] = useState<FlowViewport>({ x: 0, y: 0, zoom: 1 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [metrics, setMetrics] = useState<Record<string, Metrics>>({});
  const [sel, setSel] = useState<FlowSelection>({ nodes: [], edges: [] });
  const [link, setLink] = useState<{ from: PortRef; to: Point | null } | null>(null);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [locked, setLocked] = useState(defaultLocked);
  const [ready, setReady] = useState(!fitView);
  const [smooth, setSmooth] = useState(false);
  const [space, setSpace] = useState(false);
  const [mode, setMode] = useState<"pan" | "drag" | null>(null);
  const [live, setLive] = useState("");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const uid = useId();

  const root = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const pointerFocus = useRef(false);
  const vpRef = useRef(vp);
  vpRef.current = vp;
  const smoothTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const sizeOf = (n: FlowNode): Metrics => metrics[n.id] ?? { w: n.width ?? NODE_W, h: 64, ports: {} };
  const titleOf = (id: string) => byId.get(id)?.title ?? id;

  /** Where a port sits on the canvas. */
  const portPoint = (n: FlowNode, side: "in" | "out", portId?: string): Point => {
    const m = sizeOf(n);
    const list = side === "in" ? inputsOf(n) : outputsOf(n);
    const i = Math.max(0, portId ? list.findIndex((p) => p.id === portId) : 0);
    const y = m.ports[`${side}:${list[i]?.id}`] ?? (m.h * (i + 1)) / (list.length + 1);
    return { x: n.position.x + (side === "out" ? m.w : 0), y: n.position.y + y };
  };

  // ---------- measuring ----------
  const ro = useRef<ResizeObserver | null>(null);
  const refs = useRef(new Map<string, (el: HTMLDivElement | null) => void>());
  const measure = useCallback((el: HTMLElement) => {
    const id = el.dataset.nodeId!;
    const ports: Record<string, number> = {};
    el.querySelectorAll<HTMLElement>("[data-port]").forEach((p) => {
      ports[`${p.dataset.port}:${p.dataset.portId}`] = relTop(p, el) + p.offsetHeight / 2;
    });
    const next = { w: el.offsetWidth, h: el.offsetHeight, ports };
    setMetrics((m) => {
      const prev = m[id];
      if (prev && prev.w === next.w && prev.h === next.h && JSON.stringify(prev.ports) === JSON.stringify(ports)) return m;
      return { ...m, [id]: next };
    });
  }, []);
  const getRO = () => {
    if (!ro.current) ro.current = new ResizeObserver((entries) => entries.forEach((e) => measure(e.target as HTMLElement)));
    return ro.current;
  };
  const refFor = (id: string) => {
    let fn = refs.current.get(id);
    if (!fn) {
      let current: HTMLDivElement | null = null;
      fn = (el) => {
        if (current) getRO().unobserve(current);
        current = el;
        if (el) getRO().observe(el);
      };
      refs.current.set(id, fn);
    }
    return fn;
  };
  useEffect(() => () => ro.current?.disconnect(), []);

  useEffect(() => {
    const el = root.current!;
    const obs = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // ---------- viewport ----------
  const animate = () => {
    setSmooth(true);
    clearTimeout(smoothTimer.current);
    smoothTimer.current = setTimeout(() => setSmooth(false), 260);
  };
  useEffect(() => () => clearTimeout(smoothTimer.current), []);

  /** Zoom by `factor` keeping the screen point (px, py) still. */
  const zoomAt = useCallback(
    (px: number, py: number, factor: number) =>
      setVp((v) => {
        const zoom = clamp(v.zoom * factor, minZoom, maxZoom);
        const k = zoom / v.zoom;
        return { zoom, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
      }),
    [minZoom, maxZoom]
  );
  const zoomBy = (factor: number) => {
    animate();
    zoomAt(size.w / 2, size.h / 2, factor);
  };

  const bounds = (list: FlowNode[]) => {
    if (!list.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of list) {
      const m = sizeOf(n);
      x0 = Math.min(x0, n.position.x);
      y0 = Math.min(y0, n.position.y);
      x1 = Math.max(x1, n.position.x + m.w);
      y1 = Math.max(y1, n.position.y + m.h);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  const fit = (smoothly = true) => {
    const b = bounds(nodes);
    const w = root.current?.clientWidth ?? size.w;
    const h = root.current?.clientHeight ?? size.h;
    if (!b || !w || !h) return;
    const pad = Math.min(48, w * 0.08);
    const zoom = clamp(Math.min((w - pad * 2) / b.w, (h - pad * 2) / b.h), minZoom, Math.min(1, maxZoom));
    if (smoothly) animate();
    setVp({ zoom, x: w / 2 - (b.x + b.w / 2) * zoom, y: h / 2 - (b.y + b.h / 2) * zoom });
  };

  const fitted = useRef(false);
  useEffect(() => {
    if (!fitView || fitted.current || !size.w) return;
    if (nodes.some((n) => !metrics[n.id])) return;
    fitted.current = true;
    fit(false);
    setReady(true);
  }, [metrics, size]); // eslint-disable-line react-hooks/exhaustive-deps

  // Wheel pans, Ctrl/⌘+wheel and trackpad pinch zoom. Needs a non-passive listener to stop page scroll.
  useEffect(() => {
    const el = root.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 16 : 1;
      if (e.ctrlKey || e.metaKey) {
        zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-clamp(e.deltaY * unit, -40, 40) * 0.01));
      } else {
        const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit;
        const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit;
        setVp((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // ---------- selection ----------
  const firstSel = useRef(true);
  useEffect(() => {
    if (firstSel.current) return void (firstSel.current = false);
    onSelectionChange?.(sel);
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  const toWorld = (cx: number, cy: number): Point => {
    const r = root.current!.getBoundingClientRect();
    return { x: (cx - r.left - vp.x) / vp.zoom, y: (cy - r.top - vp.y) / vp.zoom };
  };
  const snap = (v: number) => (snapToGrid ? Math.round(v / gridSize) * gridSize : Math.round(v));

  const connect = (from: PortRef, to: PortRef) => {
    if (from.node === to.node) return;
    const sp = (e: FlowEdge) => e.sourcePort ?? outputsOf(byId.get(e.source) ?? ({} as FlowNode))[0]?.id;
    const tp = (e: FlowEdge) => e.targetPort ?? inputsOf(byId.get(e.target) ?? ({} as FlowNode))[0]?.id;
    if (edges.some((e) => e.source === from.node && e.target === to.node && sp(e) === from.port && tp(e) === to.port)) return setLive("Already connected");
    const c: FlowConnection = { source: from.node, sourcePort: from.port, target: to.node, targetPort: to.port };
    setEdges([...edges, { id: `e-${from.node}-${to.node}-${Date.now().toString(36)}`, ...c }]);
    onConnect?.(c);
    setLive(`Connected ${titleOf(from.node)} to ${titleOf(to.node)}`);
  };

  /** The input port a connection would land on at this screen point: a port, the nearest port, or the node under it. */
  const findTarget = (cx: number, cy: number, from: PortRef): PortRef | null => {
    const hit = document.elementFromPoint(cx, cy) as HTMLElement | null;
    const port = hit?.closest<HTMLElement>("[data-port='in']");
    if (port && port.dataset.nodeId !== from.node) return { node: port.dataset.nodeId!, port: port.dataset.portId! };
    const p = toWorld(cx, cy);
    let best: PortRef | null = null;
    let bestD = 28 / vp.zoom;
    for (const n of nodes) {
      if (n.id === from.node) continue;
      for (const ip of inputsOf(n)) {
        const q = portPoint(n, "in", ip.id);
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < bestD) (bestD = d), (best = { node: n.id, port: ip.id });
      }
    }
    if (best) return best;
    const nodeEl = hit?.closest<HTMLElement>("[data-node-id]");
    const n = nodeEl && byId.get(nodeEl.dataset.nodeId!);
    if (n && n.id !== from.node && inputsOf(n).length) return { node: n.id, port: inputsOf(n)[0].id };
    return null;
  };

  const removeSelected = () => {
    if (locked || (!sel.nodes.length && !sel.edges.length)) return;
    const ns = new Set(sel.nodes);
    const es = new Set(sel.edges);
    if (ns.size) setNodes(nodes.filter((n) => !ns.has(n.id)));
    setEdges(edges.filter((e) => !es.has(e.id) && !ns.has(e.source) && !ns.has(e.target)));
    setSel({ nodes: [], edges: [] });
    setLive(`Deleted ${[ns.size && `${ns.size} node${ns.size > 1 ? "s" : ""}`, es.size && `${es.size} edge${es.size > 1 ? "s" : ""}`].filter(Boolean).join(" and ")}`);
    root.current?.focus({ preventScroll: true });
  };

  const nudge = (dx: number, dy: number) => {
    const ids = new Set(sel.nodes);
    setNodes(nodes.map((n) => (ids.has(n.id) ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n)));
  };

  /** Pans just enough to bring a node into view (for keyboard focus). */
  const reveal = (n: FlowNode) => {
    const m = sizeOf(n);
    const pad = 24;
    const sx = n.position.x * vp.zoom + vp.x;
    const sy = n.position.y * vp.zoom + vp.y;
    const sw = m.w * vp.zoom;
    const sh = m.h * vp.zoom;
    let x = vp.x;
    let y = vp.y;
    if (sx < pad) x += pad - sx;
    else if (sx + sw > size.w - pad) x -= Math.min(sx - pad, sx + sw - (size.w - pad));
    if (sy < pad) y += pad - sy;
    else if (sy + sh > size.h - pad) y -= Math.min(sy - pad, sy + sh - (size.h - pad));
    if (x !== vp.x || y !== vp.y) {
      animate();
      setVp({ ...vp, x, y });
    }
  };

  // ---------- pointer ----------
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest("[data-flow-ui]")) return;
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) return;
    const el = root.current!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vp };
      setMarquee(null);
      setMode(null);
      return;
    }
    if (pointers.current.size > 2) return;

    const start = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    const nodeEl = t.closest<HTMLElement>("[data-node-id]");

    // Waiting for the second half of a click-to-connect.
    if (link && !(space || e.button === 1)) {
      const target = findTarget(e.clientX, e.clientY, link.from);
      if (target) connect(link.from, target);
      else setLive("Connection cancelled");
      setLink(null);
      return;
    }

    if (space || e.button === 1) {
      gesture.current = { kind: "pan", ...start, vx: vp.x, vy: vp.y, clear: false };
      setMode("pan");
      return;
    }

    const port = t.closest<HTMLElement>("[data-port='out']");
    if (port && !locked) {
      gesture.current = { kind: "connect", ...start };
      setLink({ from: { node: port.dataset.nodeId!, port: port.dataset.portId! }, to: toWorld(e.clientX, e.clientY) });
      return;
    }

    if (nodeEl) {
      const id = nodeEl.dataset.nodeId!;
      pointerFocus.current = true;
      nodeEl.focus({ preventScroll: true });
      const was = sel.nodes.includes(id);
      const next = e.shiftKey ? (was ? sel.nodes.filter((x) => x !== id) : [...sel.nodes, id]) : was ? sel.nodes : [id];
      setSel({ nodes: next, edges: e.shiftKey ? sel.edges : [] });
      if (locked || !next.includes(id)) return;
      const starts: Record<string, Point> = {};
      for (const nid of next) {
        const n = byId.get(nid);
        if (n) starts[nid] = n.position;
      }
      gesture.current = { kind: "drag", ...start, starts, node: id, collapse: !e.shiftKey && was && sel.nodes.length > 1 };
      return;
    }

    const edgeEl = t.closest<HTMLElement>("[data-edge-id]");
    if (edgeEl) {
      const id = edgeEl.dataset.edgeId!;
      pointerFocus.current = true;
      (el.querySelector<SVGGElement>(`g[data-edge-id="${CSS.escape(id)}"]`) ?? el).focus({ preventScroll: true });
      const was = sel.edges.includes(id);
      setSel(e.shiftKey ? { nodes: sel.nodes, edges: was ? sel.edges.filter((x) => x !== id) : [...sel.edges, id] } : { nodes: [], edges: [id] });
      return;
    }

    el.focus({ preventScroll: true });
    if (e.shiftKey) {
      const p = toWorld(e.clientX, e.clientY);
      gesture.current = { kind: "marquee", id: e.pointerId, wx: p.x, wy: p.y, base: sel.nodes };
      setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    } else {
      gesture.current = { kind: "pan", ...start, vx: vp.x, vy: vp.y, clear: true };
      setMode("pan");
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) {
      if (link && e.pointerType === "mouse") setLink({ ...link, to: toWorld(e.clientX, e.clientY) });
      return;
    }
    if (g.kind === "pinch") {
      if (pointers.current.size < 2) return;
      const [a, b] = [...pointers.current.values()];
      const r = root.current!.getBoundingClientRect();
      const zoom = clamp((g.vp.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.d, minZoom, maxZoom);
      const wx = (g.mx - r.left - g.vp.x) / g.vp.zoom;
      const wy = (g.my - r.top - g.vp.y) / g.vp.zoom;
      setVp({ zoom, x: (a.x + b.x) / 2 - r.left - wx * zoom, y: (a.y + b.y) / 2 - r.top - wy * zoom });
      return;
    }
    if (g.id !== e.pointerId) return;
    if (g.kind === "marquee") {
      const p = toWorld(e.clientX, e.clientY);
      setMarquee({ x0: g.wx, y0: g.wy, x1: p.x, y1: p.y });
      const x0 = Math.min(g.wx, p.x), x1 = Math.max(g.wx, p.x), y0 = Math.min(g.wy, p.y), y1 = Math.max(g.wy, p.y);
      const hits = nodes.filter((n) => {
        const m = sizeOf(n);
        return n.position.x < x1 && n.position.x + m.w > x0 && n.position.y < y1 && n.position.y + m.h > y0;
      });
      setSel({ nodes: [...new Set([...g.base, ...hits.map((n) => n.id)])], edges: [] });
      return;
    }
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) < 3) return;
    g.moved = true;
    if (g.kind === "pan") setVp({ ...vp, x: g.vx + dx, y: g.vy + dy });
    else if (g.kind === "drag") {
      setMode("drag");
      setNodes(nodes.map((n) => {
        const s = g.starts[n.id];
        return s ? { ...n, position: { x: snap(s.x + dx / vp.zoom), y: snap(s.y + dy / vp.zoom) } } : n;
      }));
    } else if (g.kind === "connect") setLink((l) => l && { ...l, to: toWorld(e.clientX, e.clientY) });
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    if (root.current?.hasPointerCapture(e.pointerId)) root.current.releasePointerCapture(e.pointerId);
    const g = gesture.current;
    pointerFocus.current = false;
    if (!g) return;
    if (g.kind === "pinch") {
      if (!pointers.current.size) gesture.current = null;
      return;
    }
    if (g.id !== e.pointerId) return;
    gesture.current = null;
    setMode(null);
    if (g.kind === "marquee") return setMarquee(null);
    if (cancelled) return g.kind === "connect" ? setLink(null) : undefined;
    if (g.kind === "pan" && !g.moved && g.clear) setSel({ nodes: [], edges: [] });
    if (g.kind === "drag" && !g.moved && g.collapse) setSel({ nodes: [g.node], edges: [] });
    if (g.kind === "connect" && link) {
      const target = findTarget(e.clientX, e.clientY, link.from);
      if (target) {
        connect(link.from, target);
        setLink(null);
      } else if (!g.moved) setLive(`Connecting from ${titleOf(link.from.node)}. Tap or click an input to finish.`);
      else setLink(null);
    }
  };

  // ---------- keyboard ----------
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest("input,textarea,select,[contenteditable='true'],[data-flow-ui]")) return;
    const mod = e.ctrlKey || e.metaKey;
    const focusedNode = t.closest<HTMLElement>("[data-node-id]")?.dataset.nodeId;
    const arrows: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
    if (e.key === " ") {
      e.preventDefault();
      if (!e.repeat) setSpace(true);
    } else if (e.key === "Escape") {
      if (link) setLink(null), setLive("Connection cancelled");
      else setSel({ nodes: [], edges: [] });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removeSelected();
    } else if (arrows[e.key]) {
      e.preventDefault();
      const d = arrows[e.key];
      if (sel.nodes.length && !locked) {
        const step = (snapToGrid ? gridSize : 8) * (e.shiftKey ? 4 : 1);
        nudge(d.x * step, d.y * step);
      } else {
        animate();
        setVp({ ...vp, x: vp.x - d.x * 60, y: vp.y - d.y * 60 });
      }
    } else if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setSel({ nodes: nodes.map((n) => n.id), edges: edges.map((x) => x.id) });
    } else if (!mod && (e.key === "+" || e.key === "=")) zoomBy(1.25);
    else if (!mod && (e.key === "-" || e.key === "_")) zoomBy(0.8);
    else if (!mod && e.key.toLowerCase() === "f") fit();
    else if (!mod && e.key.toLowerCase() === "c" && focusedNode && !locked) {
      const out = outputsOf(byId.get(focusedNode)!)[0];
      if (!out) return setLive(`${titleOf(focusedNode)} has no outputs`);
      setLink({ from: { node: focusedNode, port: out.id }, to: null });
      setLive(`Connecting from ${titleOf(focusedNode)}. Focus another node and press Enter, or Escape to cancel.`);
    } else if (e.key === "Enter" && link && focusedNode) {
      e.preventDefault();
      const n = byId.get(focusedNode)!;
      if (n.id !== link.from.node && inputsOf(n).length) connect(link.from, { node: n.id, port: inputsOf(n)[0].id });
      else setLive(`${n.title} can't take this connection`);
      setLink(null);
    } else if (e.key === "Enter" && focusedNode) {
      e.preventDefault();
      const was = sel.nodes.includes(focusedNode);
      setSel({ nodes: was ? sel.nodes.filter((x) => x !== focusedNode) : e.shiftKey ? [...sel.nodes, focusedNode] : [focusedNode], edges: e.shiftKey ? sel.edges : [] });
    }
  };

  // ---------- render ----------
  const worldBox = useMemo(() => {
    const b = bounds(nodes) ?? { x: 0, y: 0, w: 0, h: 0 };
    const pad = 400;
    return { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
  }, [nodes, metrics]); // eslint-disable-line react-hooks/exhaustive-deps

  let gap = gridSize * vp.zoom;
  while (gap < 10) gap *= 2;

  const selNodes = new Set(sel.nodes);
  const selEdges = new Set(sel.edges);
  const linkSource = link && byId.get(link.from.node);
  const linkStart = linkSource ? portPoint(linkSource, "out", link!.from.port) : null;

  const edgeGeo = edges.flatMap((ed) => {
    const s = byId.get(ed.source);
    const t = byId.get(ed.target);
    if (!s || !t) return [];
    const a = portPoint(s, "out", ed.sourcePort);
    const b = portPoint(t, "in", ed.targetPort);
    return [{ ed, a, b, d: bezier(a, b), s, t }];
  });

  // Minimap geometry: the union of every node and the visible area.
  const view = { x: -vp.x / vp.zoom, y: -vp.y / vp.zoom, w: size.w / vp.zoom, h: size.h / vp.zoom };
  const mapFrozen = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const nb = bounds(nodes);
  const liveMap = (() => {
    const x0 = Math.min(view.x, nb?.x ?? view.x), y0 = Math.min(view.y, nb?.y ?? view.y);
    const x1 = Math.max(view.x + view.w, nb ? nb.x + nb.w : view.x + view.w), y1 = Math.max(view.y + view.h, nb ? nb.y + nb.h : view.y + view.h);
    const p = Math.max(x1 - x0, y1 - y0) * 0.06;
    return { x: x0 - p, y: y0 - p, w: x1 - x0 + p * 2, h: y1 - y0 + p * 2 };
  })();
  const map = mapFrozen.current ?? liveMap;
  const mapPan = (e: React.PointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    setVp((v) => ({ ...v, x: size.w / 2 - p.x * v.zoom, y: size.h / 2 - p.y * v.zoom }));
  };

  const ctrlBtn = "grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";

  return (
    <div
      ref={root}
      role="application"
      aria-roledescription="flow editor"
      aria-label={ariaLabel}
      aria-describedby={`${uid}-help`}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
      onKeyDown={onKeyDown}
      onKeyUp={(e) => e.key === " " && setSpace(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setSpace(false)}
      className={cn(
        "relative h-[480px] w-full touch-none select-none overflow-clip rounded-2xl border bg-background text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        mode === "pan" ? "cursor-grabbing" : space ? "cursor-grab" : link ? "cursor-crosshair" : "cursor-default",
        className
      )}
    >
      <p id={`${uid}-help`} className="sr-only">
        Drag the background or use the arrow keys to pan, Ctrl and scroll or plus and minus to zoom, F to fit. Tab to reach nodes. Arrow keys move selected nodes, Delete removes them. Press C on a node to start a connection, then Enter on another node to finish it.
      </p>

      {/* Dotted grid */}
      <div
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 text-muted-foreground/35", smooth && "transition-[background-size,background-position] duration-200 ease-out")}
        style={{
          backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1.5px)",
          backgroundSize: `${gap}px ${gap}px`,
          backgroundPosition: `${vp.x - gap / 2}px ${vp.y - gap / 2}px`,
        }}
      />

      {/* Canvas */}
      <div
        className={cn("absolute left-0 top-0 origin-top-left transition-opacity duration-200", !ready && "opacity-0", smooth && "transition-[transform,opacity] ease-out")}
        style={{ transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` }}
      >
        <svg className="absolute overflow-visible" style={{ left: worldBox.x, top: worldBox.y, pointerEvents: "none" }} width={worldBox.w} height={worldBox.h} aria-hidden={edges.length ? undefined : true}>
          <g transform={`translate(${-worldBox.x} ${-worldBox.y})`}>
            {edgeGeo.map(({ ed, d, s, t }) => {
              const selected = selEdges.has(ed.id);
              return (
                <g
                  key={ed.id}
                  data-edge-id={ed.id}
                  tabIndex={0}
                  role="button"
                  aria-pressed={selected}
                  aria-roledescription="edge"
                  aria-label={`${s.title} to ${t.title}${ed.label ? `, ${ed.label}` : ""}`}
                  onFocus={() => {
                    if (!pointerFocus.current && !selected) setSel({ nodes: [], edges: [ed.id] });
                  }}
                  className="cursor-pointer outline-none"
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={16 / Math.max(vp.zoom, 0.5)} style={{ pointerEvents: "stroke" }} />
                  <path
                    d={d}
                    fill="none"
                    strokeLinecap="round"
                    strokeWidth={selected ? 2.5 : 1.75}
                    strokeDasharray={ed.animated ? "6 6" : undefined}
                    className={cn("transition-[stroke]", selected ? "stroke-primary" : ed.animated ? "stroke-primary/70" : "stroke-muted-foreground/45")}
                  >
                    {ed.animated && !reduced && <animate attributeName="stroke-dashoffset" from="24" to="0" dur="0.8s" repeatCount="indefinite" />}
                  </path>
                </g>
              );
            })}
            {linkStart && link?.to && (
              <path d={bezier(linkStart, link.to)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-primary" strokeLinecap="round" />
            )}
            {linkStart && link?.to && <circle cx={link.to.x} cy={link.to.y} r={4} className="fill-primary" />}
          </g>
        </svg>

        {edgeGeo.map(({ ed, a, b }) =>
          ed.label ? (
            <div
              key={ed.id}
              data-edge-id={ed.id}
              aria-hidden
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-md border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground shadow-xs",
                selEdges.has(ed.id) && "border-primary text-foreground"
              )}
              style={{ left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 }}
            >
              {ed.label}
            </div>
          ) : null
        )}

        {nodes.map((n) => {
          const selected = selNodes.has(n.id);
          const status = n.status ?? "idle";
          const ins = inputsOf(n);
          const outs = outputsOf(n);
          const rows = [...ins, ...outs].some((p) => p.label) ? Math.max(ins.length, outs.length) : 0;
          const canTarget = !!link && link.from.node !== n.id && ins.length > 0;
          const port = (side: "in" | "out", p: FlowPort, top: string) => (
            <span
              key={`${side}:${p.id}`}
              data-port={side}
              data-port-id={p.id}
              data-node-id={n.id}
              aria-hidden
              className={cn(
                "absolute z-10 size-3 rounded-full border-2 border-card bg-muted-foreground/70 ring-1 ring-border transition-[transform,background-color] before:absolute before:-inset-2.5 before:content-['']",
                side === "in" ? "-left-1.5" : "-right-1.5",
                side === "out" && !locked && "cursor-crosshair hover:scale-125 hover:bg-primary",
                side === "in" && canTarget && "scale-125 bg-primary ring-primary/40",
                link?.from.node === n.id && link.from.port === p.id && side === "out" && "scale-125 bg-primary"
              )}
              style={{ top }}
            />
          );
          return (
            <div
              key={n.id}
              ref={refFor(n.id)}
              data-node-id={n.id}
              tabIndex={0}
              role="button"
              aria-roledescription="node"
              aria-pressed={selected}
              aria-label={`${n.title}${n.subtitle ? `, ${n.subtitle}` : ""}, ${STATUS[status].label}`}
              onFocus={() => {
                if (pointerFocus.current) return;
                if (!selected) setSel({ nodes: [n.id], edges: [] });
                reveal(n);
              }}
              className={cn(
                "absolute left-0 top-0 rounded-xl border bg-card text-card-foreground shadow-sm outline-none transition-[box-shadow,border-color]",
                "focus-visible:ring-2 focus-visible:ring-ring/60",
                status === "running" && "border-primary/50",
                status === "error" && "border-destructive/50",
                selected && "border-primary ring-2 ring-primary/25",
                selected && mode === "drag" && "shadow-xl shadow-black/10",
                canTarget && "ring-2 ring-primary/30",
                !locked && "cursor-grab",
                mode === "drag" && selected && "cursor-grabbing"
              )}
              style={{ transform: `translate(${n.position.x}px, ${n.position.y}px)`, width: n.width ?? NODE_W }}
            >
              {renderNode ? (
                renderNode(n, { selected })
              ) : (
                <div className="flex items-center gap-2.5 p-3">
                  {n.icon && (
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-foreground",
                        status === "running" && "bg-brand-soft text-primary",
                        status === "success" && "bg-success/10 text-success",
                        status === "error" && "bg-destructive/10 text-destructive"
                      )}
                    >
                      <n.icon className="size-4" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-tight">{n.title}</p>
                    {n.subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{n.subtitle}</p>}
                  </div>
                  <span title={STATUS[status].label} aria-hidden className={cn("size-2 shrink-0 self-start rounded-full", STATUS[status].dot)} />
                </div>
              )}
              {rows > 0 ? (
                <div className="grid border-t py-1">
                  {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className="relative flex h-6 items-center justify-between gap-2 px-3 text-[11px] text-muted-foreground">
                      <span className="truncate">{ins[i]?.label}</span>
                      <span className="truncate text-right">{outs[i]?.label}</span>
                      {ins[i] && port("in", ins[i], "calc(50% - 6px)")}
                      {outs[i] && port("out", outs[i], "calc(50% - 6px)")}
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {ins.map((p, i) => port("in", p, `calc(${((i + 1) / (ins.length + 1)) * 100}% - 6px)`))}
                  {outs.map((p, i) => port("out", p, `calc(${((i + 1) / (outs.length + 1)) * 100}% - 6px)`))}
                </>
              )}
            </div>
          );
        })}

        {marquee && (
          <div
            aria-hidden
            className="pointer-events-none absolute rounded-sm border border-primary/60 bg-primary/10"
            style={{
              left: Math.min(marquee.x0, marquee.x1),
              top: Math.min(marquee.y0, marquee.y1),
              width: Math.abs(marquee.x1 - marquee.x0),
              height: Math.abs(marquee.y1 - marquee.y0),
            }}
          />
        )}
      </div>

      {!nodes.length && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">No nodes yet</p>
      )}

      {link && (
        <p data-flow-ui className="absolute left-1/2 top-3 -translate-x-1/2 animate-in rounded-full border bg-popover px-3 py-1 text-xs text-popover-foreground shadow-md">
          Pick an input to connect · <kbd className="font-sans text-muted-foreground">Esc</kbd> to cancel
        </p>
      )}

      {showControls && (
        <div
          data-flow-ui
          role="toolbar"
          aria-label="Canvas controls"
          aria-orientation="vertical"
          className="absolute bottom-3 left-3 flex flex-col gap-0.5 rounded-xl border bg-popover/95 p-1 shadow-md backdrop-blur"
        >
          <button type="button" className={ctrlBtn} aria-label="Zoom in" title="Zoom in (+)" disabled={vp.zoom >= maxZoom} onClick={() => zoomBy(1.25)}>
            <Plus className="size-4" />
          </button>
          <button type="button" className={ctrlBtn} aria-label="Zoom out" title="Zoom out (−)" disabled={vp.zoom <= minZoom} onClick={() => zoomBy(0.8)}>
            <Minus className="size-4" />
          </button>
          <button type="button" className={ctrlBtn} aria-label="Fit view" title="Fit view (F)" onClick={() => fit()}>
            <Maximize className="size-4" />
          </button>
          <button
            type="button"
            className={cn(ctrlBtn, locked && "bg-accent text-foreground")}
            aria-label="Lock editing"
            aria-pressed={locked}
            title={locked ? "Unlock editing" : "Lock editing"}
            onClick={() => {
              setLocked((l) => !l);
              setLink(null);
            }}
          >
            {locked ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
          </button>
          <span className="py-0.5 text-center text-[10px] tabular-nums text-muted-foreground" aria-live="polite">
            {Math.round(vp.zoom * 100)}%
          </span>
        </div>
      )}

      {showMinimap && size.w > 0 && (
        <div data-flow-ui aria-hidden className="absolute bottom-3 right-3 h-20 w-28 overflow-hidden rounded-xl border bg-popover/95 shadow-md backdrop-blur sm:h-28 sm:w-44">
          <svg
            viewBox={`${map.x} ${map.y} ${map.w} ${map.h}`}
            className="size-full cursor-pointer touch-none"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              mapFrozen.current = liveMap;
              mapPan(e);
            }}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && mapPan(e)}
            onPointerUp={() => (mapFrozen.current = null)}
            onPointerCancel={() => (mapFrozen.current = null)}
          >
            {nodes.map((n) => {
              const m = sizeOf(n);
              return (
                <rect
                  key={n.id}
                  x={n.position.x}
                  y={n.position.y}
                  width={m.w}
                  height={m.h}
                  rx={8}
                  className={cn(selNodes.has(n.id) ? "fill-primary" : n.status === "running" ? "fill-primary/50" : "fill-muted-foreground/30")}
                />
              );
            })}
            <rect x={view.x} y={view.y} width={view.w} height={view.h} rx={4} vectorEffect="non-scaling-stroke" strokeWidth={1.5} className="fill-primary/5 stroke-primary" />
          </svg>
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        {live}
      </span>
    </div>
  );
}
