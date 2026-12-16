"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery, useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type ResourceTimelineTone = "blue" | "violet" | "green" | "amber" | "rose" | "gray";

export interface TimelineResource {
  id: string;
  name: React.ReactNode;
  /** Small text under the name, e.g. capacity or role. */
  description?: React.ReactNode;
}

export interface TimelineEvent {
  id: string;
  /** Id of the resource row it sits on. */
  resourceId: string;
  /** Start time, as a Date or an ISO string. */
  start: Date | string;
  /** End time, as a Date or an ISO string. */
  end: Date | string;
  title: React.ReactNode;
  /** Colour of the block. */
  color?: ResourceTimelineTone;
}

export interface TimelineChange {
  resourceId: string;
  start: Date;
  end: Date;
}

export interface ResourceTimelineProps {
  /** Rows, top to bottom. */
  resources: TimelineResource[];
  /** Blocks to place on the rows. */
  events: TimelineEvent[];
  /** The day shown; in week view, the week (from Monday) that contains it. */
  date: Date | string;
  /**
   * "day" shows hours of one day; "week" shows seven days.
   * @default "day"
   */
  view?: "day" | "week";
  /**
   * First hour shown each day.
   * @default 8
   */
  startHour?: number;
  /**
   * Hour each day ends at.
   * @default 19
   */
  endHour?: number;
  /**
   * Moves, resizes and new blocks snap to this many minutes.
   * @default 15
   */
  snapMinutes?: number;
  /**
   * Width of one hour (day view) or one day (week view), in pixels.
   * @default 80 in day view, 160 in week view
   */
  slotWidth?: number;
  /** Called when a block is moved, resized or moved to another resource. Without it, blocks are read-only. */
  onEventChange?: (event: TimelineEvent, change: TimelineChange) => void;
  /** Called after dragging across empty space. Without it, dragging empty space does nothing. */
  onCreate?: (change: TimelineChange) => void;
  /** Called when a block is clicked or Enter is pressed on it. */
  onEventClick?: (event: TimelineEvent) => void;
  /** Called when Delete or Backspace is pressed on a focused block. */
  onDelete?: (event: TimelineEvent) => void;
  /**
   * Draws a line at the current time.
   * @default true
   */
  showNow?: boolean;
  /**
   * Heading for the resource column.
   * @default "Resource"
   */
  resourceLabel?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const TONES: Record<ResourceTimelineTone, string> = {
  blue: "border-sky-500/50 bg-sky-500/15 text-sky-900 dark:text-sky-100",
  violet: "border-violet-500/50 bg-violet-500/15 text-violet-900 dark:text-violet-100",
  green: "border-emerald-500/50 bg-emerald-500/15 text-emerald-900 dark:text-emerald-100",
  amber: "border-amber-500/50 bg-amber-500/15 text-amber-900 dark:text-amber-100",
  rose: "border-rose-500/50 bg-rose-500/15 text-rose-900 dark:text-rose-100",
  gray: "border-border bg-muted text-foreground",
};
const LANE = 34;
const PAD = 6;
const DAY = 86_400_000;
const dayNum = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const toDate = (v: Date | string) => (v instanceof Date ? v : new Date(v));
const time = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const fmtH = (h: number) => `${((h + 11) % 12) + 1}${h < 12 || h === 24 ? "am" : "pm"}`;

type Draft = { id: string; s: number; e: number; r: number };
type Drag = { mode: "move" | "start" | "end" | "create"; id: string; x0: number; y0: number; s0: number; e0: number; r0: number; moved: boolean };

/**
 * Scheduler rows of rooms, people or machines against the hours of a day or the days of a week.
 * Drag blocks to move or resize them, drag empty space to book, or use the keyboard.
 */
export function ResourceTimeline({
  resources,
  events,
  date,
  view = "day",
  startHour = 8,
  endHour = 19,
  snapMinutes = 15,
  slotWidth,
  onEventChange,
  onCreate,
  onEventClick,
  onDelete,
  showNow = true,
  resourceLabel = "Resource",
  className,
}: ResourceTimelineProps) {
  const now = useNow(60_000);
  const wide = useMediaQuery("(min-width: 640px)");
  const colW = wide ? 176 : 120;
  const scroller = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState("");

  const days = view === "day" ? 1 : 7;
  const span = Math.max(1, endHour - startHour) * 60;
  const total = days * span;
  const anchor = toDate(date);
  const base = dayNum(anchor) - (view === "week" ? (anchor.getDay() + 6) % 7 : 0);
  const unit = slotWidth ?? (view === "day" ? 80 : 160);
  const ppm = view === "day" ? unit / 60 : unit / span;
  const width = total * ppm;
  const snap = Math.max(1, snapMinutes);
  const round = (m: number) => Math.round(m / snap) * snap;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const toOff = (d: Date) => clamp((dayNum(d) - base) * span + clamp(d.getHours() * 60 + d.getMinutes() - startHour * 60, 0, span), 0, total);
  const fromOff = (off: number, isEnd = false) => {
    let di = Math.floor(off / span);
    let m = off - di * span;
    if ((isEnd && m === 0 && di > 0) || di >= days) (di -= 1), (m = span);
    const { y, mo, d } = (() => {
      const t = new Date((base + di) * DAY);
      return { y: t.getUTCFullYear(), mo: t.getUTCMonth(), d: t.getUTCDate() };
    })();
    return new Date(y, mo, d, 0, startHour * 60 + m);
  };

  const rIndex = useMemo(() => new Map(resources.map((r, i) => [r.id, i])), [resources]);

  // Positions with the live drag applied, then greedy lanes per resource so overlaps stack.
  const placed = useMemo(() => {
    const list = events
      .map((ev) => {
        const d = draft && draft.id === ev.id ? draft : null;
        return { ev, s: d ? d.s : toOff(toDate(ev.start)), e: d ? d.e : toOff(toDate(ev.end)), r: d ? d.r : rIndex.get(ev.resourceId) ?? -1, lane: 0 };
      })
      .filter((p) => p.r >= 0 && p.e > p.s);
    if (draft?.id === "__new") list.push({ ev: { id: "__new", resourceId: resources[draft.r]?.id ?? "", start: "", end: "", title: "New", color: "gray" }, s: draft.s, e: draft.e, r: draft.r, lane: 0 });
    const lanes: number[] = resources.map(() => 1);
    resources.forEach((_, ri) => {
      const ends: number[] = [];
      list
        .filter((p) => p.r === ri)
        .sort((a, b) => a.s - b.s || b.e - a.e)
        .forEach((p) => {
          let l = ends.findIndex((end) => end <= p.s);
          if (l === -1) l = ends.push(0) - 1;
          ends[l] = p.e;
          p.lane = l;
        });
      lanes[ri] = Math.max(1, ends.length);
    });
    return { list, lanes };
  }, [events, draft, resources, rIndex, base, span, total, startHour]); // eslint-disable-line react-hooks/exhaustive-deps

  const heights = placed.lanes.map((l) => l * LANE + PAD * 2);
  const tops = heights.reduce<number[]>((a, h, i) => (a.push(i ? a[i - 1] + heights[i - 1] : 0), a), []);
  const bodyH = heights.reduce((a, b) => a + b, 0);

  const nowMin = now ? now.getHours() * 60 + now.getMinutes() - startHour * 60 : -1;
  const nowDay = now ? dayNum(now) - base : -1;
  const nowVisible = showNow && nowDay >= 0 && nowDay < days && nowMin >= 0 && nowMin <= span;
  const nowOff = nowVisible ? nowDay * span + nowMin : null;

  useEffect(() => {
    const el = scroller.current;
    if (!el || !nowVisible || nowOff === null) return;
    el.scrollLeft = Math.max(0, nowOff * ppm - (el.clientWidth - colW) / 3);
  }, [nowVisible, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const rowAt = (clientY: number) => {
    const top = body.current?.getBoundingClientRect().top ?? 0;
    const y = clientY - top;
    const i = tops.findIndex((t, k) => y >= t && y < t + heights[k]);
    return i === -1 ? (y < 0 ? 0 : resources.length - 1) : i;
  };
  const offAt = (clientX: number, el: HTMLElement) => (clientX - el.getBoundingClientRect().left) / ppm;
  const resName = (i: number) => {
    const n = resources[i]?.name;
    return typeof n === "string" ? n : `row ${i + 1}`;
  };
  const describe = (s: number, e: number, r: number) => `${resName(r)}, ${view === "week" ? fromOff(s).toLocaleDateString("en-US", { weekday: "short" }) + " " : ""}${time(fromOff(s))} to ${time(fromOff(e, true))}`;
  const commit = (ev: TimelineEvent, s: number, e: number, r: number) => {
    const res = resources[r];
    if (!res) return;
    onEventChange?.(ev, { resourceId: res.id, start: fromOff(s), end: fromOff(e, true) });
    setStatus(`Moved to ${describe(s, e, r)}`);
  };

  const startDrag = (e: React.PointerEvent<HTMLElement>, mode: Drag["mode"], id: string, s: number, en: number, r: number) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, id, x0: e.clientX, y0: e.clientY, s0: s, e0: en, r0: r, moved: false };
  };

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x0) < 4 && Math.abs(e.clientY - d.y0) < 4) return;
    d.moved = true;
    const dm = round((e.clientX - d.x0) / ppm);
    const dur = d.e0 - d.s0;
    if (d.mode === "move") {
      const s = clamp(d.s0 + dm, 0, total - dur);
      setDraft({ id: d.id, s, e: s + dur, r: rowAt(e.clientY) });
    } else if (d.mode === "start") setDraft({ id: d.id, s: clamp(d.s0 + dm, 0, d.e0 - snap), e: d.e0, r: d.r0 });
    else if (d.mode === "end") setDraft({ id: d.id, s: d.s0, e: clamp(d.e0 + dm, d.s0 + snap, total), r: d.r0 });
    else {
      const other = clamp(round(d.s0 + (e.clientX - d.x0) / ppm), 0, total);
      const s = Math.min(d.s0, other);
      const en = Math.max(d.s0, other);
      setDraft({ id: "__new", s, e: en === s ? Math.min(total, s + snap) : en, r: d.r0 });
    }
  };

  const onUp = (ev?: TimelineEvent) => {
    const d = drag.current;
    drag.current = null;
    const cur = draft;
    setDraft(null);
    if (!d) return;
    if (!d.moved) return ev && onEventClick?.(ev);
    if (!cur) return;
    if (d.mode === "create") {
      const res = resources[cur.r];
      if (res && cur.e > cur.s) (onCreate?.({ resourceId: res.id, start: fromOff(cur.s), end: fromOff(cur.e, true) }), setStatus(`Created on ${describe(cur.s, cur.e, cur.r)}`));
    } else if (ev) commit(ev, cur.s, cur.e, cur.r);
  };

  const onKey = (e: React.KeyboardEvent, ev: TimelineEvent, s: number, en: number, r: number) => {
    const dur = en - s;
    const edit = !!onEventChange;
    if (e.key === "Enter") (e.preventDefault(), onEventClick?.(ev));
    else if ((e.key === "Delete" || e.key === "Backspace") && onDelete) (e.preventDefault(), onDelete(ev), setStatus("Deleted"));
    else if (!edit) return;
    else if (e.shiftKey && e.key === "ArrowRight") (e.preventDefault(), commit(ev, s, Math.min(total, en + snap), r));
    else if (e.shiftKey && e.key === "ArrowLeft") (e.preventDefault(), commit(ev, s, Math.max(s + snap, en - snap), r));
    else if (e.key === "ArrowRight") (e.preventDefault(), commit(ev, Math.min(total - dur, s + snap), Math.min(total - dur, s + snap) + dur, r));
    else if (e.key === "ArrowLeft") (e.preventDefault(), commit(ev, Math.max(0, s - snap), Math.max(0, s - snap) + dur, r));
    else if (e.key === "ArrowDown" && r < resources.length - 1) (e.preventDefault(), commit(ev, s, en, r + 1));
    else if (e.key === "ArrowUp" && r > 0) (e.preventDefault(), commit(ev, s, en, r - 1));
  };

  const slots = view === "day" ? Array.from({ length: endHour - startHour }, (_, i) => startHour + i) : Array.from({ length: 7 }, (_, i) => new Date((base + i) * DAY));
  const todayNum = now ? dayNum(now) : null;

  return (
    <div className={cn("w-full overflow-hidden rounded-xl border bg-card text-left text-sm", className)}>
      <div ref={scroller} className="overflow-x-auto scrollbar-thin" role="region" aria-label="Schedule, scroll sideways" tabIndex={0}>
        <div className="relative" style={{ width: colW + width }}>
          <div className="flex h-10 border-b">
            <div className="sticky left-0 z-[4] flex shrink-0 items-center border-r bg-card px-3 text-xs font-medium text-muted-foreground" style={{ width: colW }}>
              {resourceLabel}
            </div>
            {slots.map((s, i) => (
              <div key={i} className="shrink-0 border-l px-2 pt-2.5 text-[11px] tabular-nums text-muted-foreground first:border-l-0" style={{ width: unit }}>
                {typeof s === "number" ? (
                  fmtH(s)
                ) : (
                  <span className={cn(base + i === todayNum && "font-semibold text-primary")}>
                    {s.toLocaleDateString("en-US", { weekday: "short", day: "numeric", timeZone: "UTC" })}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div ref={body} className="relative">
            {resources.map((res, ri) => (
              <div key={res.id} className="flex border-b last:border-b-0" style={{ height: heights[ri] }}>
                <div className="sticky left-0 z-[4] grid shrink-0 content-center border-r bg-card px-3" style={{ width: colW }}>
                  <span className="truncate font-medium">{res.name}</span>
                  {res.description && <span className="truncate text-xs text-muted-foreground">{res.description}</span>}
                </div>
                <div
                  aria-hidden
                  className={cn("relative shrink-0 touch-pan-x", onCreate && "cursor-crosshair")}
                  style={{
                    width,
                    backgroundImage: "linear-gradient(to right, var(--border) 1px, transparent 1px)",
                    backgroundSize: `${unit}px 100%`,
                  }}
                  onPointerDown={(e) => onCreate && startDrag(e, "create", "__new", clamp(Math.floor(offAt(e.clientX, e.currentTarget) / snap) * snap, 0, total - snap), 0, ri)}
                  onPointerMove={onMove}
                  onPointerUp={() => onUp()}
                  onPointerCancel={() => ((drag.current = null), setDraft(null))}
                />
              </div>
            ))}
            <div className="pointer-events-none absolute top-0 z-[2]" style={{ left: colW, width, height: bodyH }}>
              {nowVisible && nowOff !== null && (
                <div aria-hidden className="absolute inset-y-0 z-[3] w-px bg-primary" style={{ left: nowOff * ppm }}>
                  <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-primary" />
                </div>
              )}
              {placed.list.map(({ ev, s, e: en, r, lane }) => {
                const isNew = ev.id === "__new";
                const editable = !!onEventChange && !isNew;
                const dragging = draft?.id === ev.id;
                const w = Math.max(6, (en - s) * ppm - 2);
                const label = `${typeof ev.title === "string" ? ev.title : "Event"}, ${describe(s, en, r)}`;
                return (
                  <div
                    key={ev.id}
                    role={isNew ? undefined : "button"}
                    tabIndex={isNew ? undefined : 0}
                    aria-label={isNew ? undefined : label}
                    aria-roledescription={isNew ? undefined : "booking"}
                    title={label}
                    onKeyDown={(e) => !isNew && onKey(e, ev, s, en, r)}
                    onPointerDown={(e) => {
                      if (isNew) return;
                      e.stopPropagation();
                      startDrag(e, "move", ev.id, s, en, r);
                    }}
                    onPointerMove={(e) => editable && onMove(e)}
                    onPointerUp={() => !isNew && onUp(ev)}
                    onPointerCancel={() => ((drag.current = null), setDraft(null))}
                    className={cn(
                      "group pointer-events-auto absolute flex select-none items-center overflow-hidden rounded-md border px-2 text-xs font-medium shadow-xs outline-none transition-shadow",
                      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                      TONES[ev.color ?? "blue"],
                      editable ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-pointer",
                      dragging && "z-[4] shadow-lg ring-2 ring-ring/40",
                      isNew && "pointer-events-none border-dashed opacity-80"
                    )}
                    style={{ left: s * ppm + 1, width: w, top: tops[r] + PAD + lane * LANE, height: LANE - 4 }}
                  >
                    {editable && (
                      <span
                        aria-hidden
                        onPointerDown={(e) => (e.stopPropagation(), startDrag(e, "start", ev.id, s, en, r))}
                        className="absolute inset-y-0 left-0 w-2 cursor-ew-resize"
                      />
                    )}
                    <span className="min-w-0 truncate">{ev.title}</span>
                    {w > 120 && <span className="ml-1.5 shrink-0 font-normal tabular-nums opacity-70">{time(fromOff(s))}</span>}
                    {editable && (
                      <span
                        aria-hidden
                        onPointerDown={(e) => (e.stopPropagation(), startDrag(e, "end", ev.id, s, en, r))}
                        className="absolute inset-y-0 right-0 w-2 cursor-ew-resize after:absolute after:inset-y-2 after:right-0.5 after:w-0.5 after:rounded-full after:bg-current after:opacity-0 group-hover:after:opacity-40"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
