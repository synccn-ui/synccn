"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";

export interface GridItem {
  /** Unique id. */
  id: string;
  /** Column, from 0. */
  x: number;
  /** Row, from 0. */
  y: number;
  /** Width in columns. */
  w: number;
  /** Height in rows. */
  h: number;
  /** Smallest width when resizing. */
  minW?: number;
  /** Smallest height when resizing. */
  minH?: number;
  /** Largest width when resizing. */
  maxW?: number;
  /** Largest height when resizing. */
  maxH?: number;
  /** Name used by the handle's label and announcements. */
  title?: string;
  /** Can't be moved or resized, and other widgets flow around it. */
  static?: boolean;
}

export interface DashboardGridProps {
  /** Controlled layout. */
  layout?: GridItem[];
  /** Initial layout when uncontrolled. */
  defaultLayout?: GridItem[];
  /** Called with the new layout after a move or resize. */
  onLayoutChange?: (layout: GridItem[]) => void;
  /** Renders a widget's content. */
  renderItem: (item: GridItem) => React.ReactNode;
  /**
   * Columns at full width. Layout positions are expressed in these columns.
   * @default 12
   */
  cols?: number;
  /**
   * Container widths (px) mapped to column counts, e.g. { 0: 1, 480: 6, 768: 12 }. Below the widest
   * breakpoint the layout is reflowed into fewer columns and editing pauses.
   * @default { 0: 1, 640: cols }
   */
  breakpoints?: Record<number, number>;
  /** Height of one row in pixels. */
  rowHeight?: number;
  /** Space between widgets in pixels. */
  gap?: number;
  /**
   * Shows the drag handles and resize corners.
   * @default false
   */
  editable?: boolean;
  /** Extra classes for the root element. */
  className?: string;
  /** Extra classes for every widget frame. */
  itemClassName?: string;
}

const overlap = (a: GridItem, b: GridItem) =>
  a.id !== b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const byYX = (a: GridItem, b: GridItem) => a.y - b.y || a.x - b.x;

/** Sinks an item from the top until it clears everything already placed. */
function floatUp(n: GridItem, placed: GridItem[]) {
  n.y = 0;
  let hit: GridItem | undefined;
  while ((hit = placed.find((p) => overlap(n, p)))) n.y = hit.y + hit.h;
}

/** Floats every item to the top of the free space above it, in reading order. */
function compact(items: GridItem[]): GridItem[] {
  const placed = items.filter((i) => i.static).map((i) => ({ ...i }));
  for (const it of items.filter((i) => !i.static).sort(byYX)) {
    const n = { ...it };
    floatUp(n, placed);
    placed.push(n);
  }
  return placed;
}

/**
 * Makes room for `activeId` and compacts everything upward, so no widget leaves a hole above it.
 * Widgets it now overlaps are pushed down; when it moved down from `fromY`, widgets it passed swap up instead.
 */
export function settleLayout(layout: GridItem[], activeId?: string, fromY?: number): GridItem[] {
  const items = layout.map((i) => ({ ...i }));
  const active = items.find((i) => i.id === activeId);
  if (active && fromY != null && active.y > fromY) {
    for (const it of items) if (!it.static && overlap(active, it) && it.y >= fromY) it.y = fromY;
  }
  if (active) {
    const push = (mover: GridItem, seen: Set<string>) => {
      for (const it of items) {
        if (it.static || seen.has(it.id) || !overlap(mover, it)) continue;
        it.y = mover.y + mover.h;
        seen.add(it.id);
        push(it, seen);
      }
    };
    push(active, new Set([active.id]));
  }
  const out = compact(items);
  return layout.map((i) => out.find((o) => o.id === i.id)!);
}

/** Fits a layout made for `from` columns into `to` columns. */
function reflow(layout: GridItem[], from: number, to: number): GridItem[] {
  if (to >= from) return layout;
  const scaled = [...layout].sort(byYX).map((i) => {
    const w = Math.min(to, Math.max(1, Math.round((i.w * to) / from)));
    return { ...i, w, x: Math.min(to - w, Math.floor((i.x * to) / from)), static: false };
  });
  const placed: GridItem[] = [];
  for (const it of scaled) {
    const n = { ...it };
    floatUp(n, placed);
    placed.push(n);
  }
  return layout.map((i) => placed.find((p) => p.id === i.id)!);
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface Drag {
  id: string;
  mode: "move" | "resize";
  pointerId: number;
  sx: number;
  sy: number;
  dx: number;
  dy: number;
  start: GridItem[];
  origin: GridItem;
}

/**
 * Draggable, resizable widget grid in the style of react-grid-layout. Drag a widget by its handle,
 * resize it from the corner, or focus the handle and use the arrow keys; other widgets make room and settle upward.
 */
export function DashboardGrid({
  layout: layoutProp,
  defaultLayout,
  onLayoutChange,
  renderItem,
  cols = 12,
  breakpoints,
  rowHeight = 80,
  gap = 12,
  editable = false,
  className,
  itemClassName,
}: DashboardGridProps) {
  const [layout, setLayout] = useControllable({ value: layoutProp, defaultValue: defaultLayout ?? [], onChange: onLayoutChange });
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [preview, setPreview] = useState<GridItem[] | null>(null);
  const [live, setLive] = useState("");

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bps = breakpoints ?? { 0: 1, 640: cols };
  const activeCols = width
    ? Object.entries(bps)
        .map(([k, v]) => [Number(k), v] as const)
        .sort((a, b) => a[0] - b[0])
        .reduce((c, [min, v]) => (width >= min ? v : c), cols)
    : cols;
  const reduced = activeCols < cols;
  const canEdit = editable && !reduced;
  const shown = preview ?? (reduced ? reflow(layout, cols, activeCols) : layout);
  const colStep = width ? (width - gap * (cols - 1)) / cols + gap : 0;
  const rowStep = rowHeight + gap;
  const rows = shown.reduce((m, i) => Math.max(m, i.y + i.h), 0);
  const height = Math.max(0, rows * rowStep - gap);
  const c = reduced ? activeCols : cols;

  const name = (it: GridItem) => it.title || it.id;
  const say = (it: GridItem) => `${name(it)}: column ${it.x + 1}, row ${it.y + 1}, ${it.w} by ${it.h}.`;

  const place = (items: GridItem[], id: string, patch: Partial<GridItem>) => {
    const next = items.map((i) => (i.id === id ? { ...i, ...patch } : i));
    return settleLayout(next, id, items.find((i) => i.id === id)?.y);
  };

  const sizeOf = (it: GridItem, w: number, h: number) => ({
    w: clamp(w, Math.max(1, it.minW ?? 1), Math.min(cols - it.x, it.maxW ?? cols)),
    h: clamp(h, Math.max(1, it.minH ?? 1), it.maxH ?? Infinity),
  });

  const onDown = (e: React.PointerEvent<HTMLElement>, it: GridItem, mode: Drag["mode"]) => {
    if (!canEdit || it.static || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === "move") e.currentTarget.focus({ preventScroll: true });
    setDrag({ id: it.id, mode, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, start: layout, origin: it });
    setPreview(layout);
  };

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag || e.pointerId !== drag.pointerId || !colStep) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    const o = drag.origin;
    let next: GridItem[];
    if (drag.mode === "move") {
      const x = clamp(o.x + Math.round(dx / colStep), 0, cols - o.w);
      const y = Math.max(0, o.y + Math.round(dy / rowStep));
      next = place(drag.start, o.id, { x, y });
    } else {
      next = place(drag.start, o.id, sizeOf(o, o.w + Math.round(dx / colStep), o.h + Math.round(dy / rowStep)));
    }
    setDrag({ ...drag, dx, dy });
    setPreview(next);
  };

  const finish = (commit: boolean) => {
    if (!drag) return;
    const end = preview;
    setDrag(null);
    setPreview(null);
    if (!commit || !end) return;
    const changed = end.some((i, k) => {
      const s = drag.start[k];
      return !s || s.x !== i.x || s.y !== i.y || s.w !== i.w || s.h !== i.h;
    });
    if (changed) {
      setLayout(end);
      const it = end.find((i) => i.id === drag.id);
      if (it) setLive(`${drag.mode === "move" ? "Moved" : "Resized"} ${say(it)}`);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLButtonElement>, it: GridItem) => {
    if (e.key === "Escape" && drag) {
      e.preventDefault();
      finish(false);
      setLive("Cancelled.");
      return;
    }
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!d || !canEdit || it.static || drag) return;
    e.preventDefault();
    let next: GridItem[] | null = null;
    if (e.shiftKey) {
      const s = sizeOf(it, it.w + d[0], it.h + d[1]);
      if (s.w === it.w && s.h === it.h) return setLive(`${name(it)} can't be resized further that way.`);
      next = place(layout, it.id, s);
    } else if (d[1] > 0) {
      // Step down until the widget actually lands somewhere new (compaction may pull it back).
      for (let step = 1; step <= rows + 1 && !next; step++) {
        const cand = place(layout, it.id, { y: it.y + step });
        if (cand.find((i) => i.id === it.id)!.y !== it.y) next = cand;
      }
    } else {
      const x = clamp(it.x + d[0], 0, cols - it.w);
      const y = Math.max(0, it.y + d[1]);
      if (x !== it.x || y !== it.y) next = place(layout, it.id, { x, y });
    }
    const moved = next?.find((i) => i.id === it.id);
    if (!next || !moved || (moved.x === it.x && moved.y === it.y && moved.w === it.w && moved.h === it.h)) {
      return setLive(`${name(it)} can't move further that way.`);
    }
    setLayout(next);
    setLive(`${e.shiftKey ? "Resized" : "Moved"} ${say(moved)}`);
  };

  const rect = (it: GridItem, cc: number) => ({
    left: `calc((100% + ${gap}px) * ${it.x / cc})`,
    width: `calc((100% + ${gap}px) * ${it.w / cc} - ${gap}px)`,
    top: it.y * rowStep,
    height: it.h * rowStep - gap,
  });

  const active = drag ? shown.find((i) => i.id === drag.id) : undefined;

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="dashboard grid"
      aria-label="Dashboard"
      className={cn("relative w-full", drag && "select-none", className)}
      style={{ height }}
    >
      {active && (
        <div
          aria-hidden
          className="absolute rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 transition-[left,top,width,height] duration-150"
          style={rect(active, c)}
        />
      )}
      {shown.map((it) => {
        const dragging = drag?.id === it.id;
        const base = dragging ? drag.origin : it;
        const style: React.CSSProperties = rect(base, c);
        if (dragging && drag.mode === "move") style.transform = `translate(${drag.dx}px, ${drag.dy}px)`;
        if (dragging && drag.mode === "resize") {
          style.width = `calc((100% + ${gap}px) * ${base.w / c} - ${gap}px + ${drag.dx}px)`;
          style.height = Math.max(rowHeight, base.h * rowStep - gap + drag.dy);
        }
        return (
          <div
            key={it.id}
            data-grid-item={it.id}
            className={cn(
              "group/widget absolute flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
              dragging
                ? "z-20 shadow-xl shadow-black/15 ring-2 ring-primary/40"
                : "transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none",
              canEdit && !it.static && "ring-offset-background",
              itemClassName
            )}
            style={style}
          >
            <div className="min-h-0 flex-1 overflow-hidden">{renderItem(it)}</div>
            {canEdit && !it.static && (
              <>
                <button
                  type="button"
                  aria-label={`Move ${name(it)}. Arrow keys move, Shift and arrow keys resize.`}
                  onPointerDown={(e) => onDown(e, it, "move")}
                  onPointerMove={onMove}
                  onPointerUp={() => finish(true)}
                  onPointerCancel={() => finish(false)}
                  onKeyDown={(e) => onKey(e, it)}
                  className={cn(
                    "absolute right-2 top-2 z-10 grid size-7 touch-none place-items-center rounded-md border bg-background/90 text-muted-foreground shadow-xs backdrop-blur",
                    "cursor-grab hover:bg-accent hover:text-foreground active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                  )}
                >
                  <GripVertical className="size-4" />
                </button>
                <span
                  aria-hidden
                  onPointerDown={(e) => onDown(e, it, "resize")}
                  onPointerMove={onMove}
                  onPointerUp={() => finish(true)}
                  onPointerCancel={() => finish(false)}
                  className="absolute bottom-0 right-0 z-10 size-5 cursor-se-resize touch-none"
                >
                  <svg viewBox="0 0 10 10" className="absolute bottom-1 right-1 size-2.5 text-muted-foreground" fill="none">
                    <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  </svg>
                </span>
              </>
            )}
          </div>
        );
      })}
      <span className="sr-only" aria-live="assertive">
        {live}
      </span>
    </div>
  );
}
