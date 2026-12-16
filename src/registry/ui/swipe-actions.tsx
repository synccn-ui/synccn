"use client";

import type * as React from "react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type SwipeActionTone = "default" | "primary" | "success" | "warning" | "destructive";

export interface SwipeAction {
  /** Button label, also the accessible name. */
  label: string;
  /** Lucide icon component. */
  icon?: React.ComponentType<{ className?: string }>;
  /** Colour of the action panel. */
  tone?: SwipeActionTone;
  /** Any CSS colour, used instead of `tone`. */
  color?: string;
  /** Runs when the action is picked. */
  onAction?: () => void;
}

const tones: Record<SwipeActionTone, string> = {
  default: "bg-muted text-foreground",
  primary: "bg-primary text-primary-foreground",
  success: "bg-success text-white",
  warning: "bg-warning text-black",
  destructive: "bg-destructive text-white",
};

interface GroupContextValue {
  openId: string | null;
  setOpenId: (id: string | null) => void;
}

const GroupCtx = createContext<GroupContextValue | null>(null);

export interface SwipeActionsGroupProps {
  /** The rows. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/** Wraps rows so only one can be open at a time. Optional, but nice in a list. */
export function SwipeActionsGroup({ children, className }: SwipeActionsGroupProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const value = useMemo(() => ({ openId, setOpenId }), [openId]);
  return (
    <GroupCtx.Provider value={value}>
      <div className={className}>{children}</div>
    </GroupCtx.Provider>
  );
}

export interface SwipeActionsProps {
  /** Actions revealed by swiping right (they sit on the left edge). */
  leftActions?: SwipeAction[];
  /** Actions revealed by swiping left (they sit on the right edge). */
  rightActions?: SwipeAction[];
  /** Swiping all the way across runs the first action on that side. */
  fullSwipe?: boolean;
  /**
   * Width of each action panel, in pixels.
   * @default 80
   */
  actionWidth?: number;
  /** Called when the row opens or closes. */
  onOpenChange?: (state: "left" | "right" | "closed") => void;
  /** The row's content. */
  children?: React.ReactNode;
  /** Extra classes for the row content. */
  className?: string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rubber = (over: number) => (over * 0.5 * 90) / (over * 0.5 + 90);

/**
 * List row that reveals actions when you drag it sideways, with rubber-band
 * resistance, snapping and an optional full swipe for the first action. Works
 * with a mouse, and the actions stay reachable from the keyboard.
 */
export function SwipeActions({
  leftActions = [],
  rightActions = [],
  fullSwipe = false,
  actionWidth = 80,
  onOpenChange,
  children,
  className,
}: SwipeActionsProps) {
  const id = useId();
  const group = useContext(GroupCtx);
  const row = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);
  const g = useRef<{ x: number; y: number; base: number; active: boolean; samples: { x: number; t: number }[] } | null>(null);
  const suppressClick = useRef(false);

  const all = [...leftActions, ...rightActions];
  const leftWidth = leftActions.length * actionWidth;
  const rightWidth = rightActions.length * actionWidth;
  const fullAt = Math.max(140, rowWidth * 0.55);
  const state: "left" | "right" | "closed" = x > 2 ? "left" : x < -2 ? "right" : "closed";
  const armed = fullSwipe && ((x > 0 && x >= fullAt && leftActions.length > 0) || (x < 0 && -x >= fullAt && rightActions.length > 0));

  const settleTo = useCallback(
    (next: number) => {
      setX(next);
      const s: "left" | "right" | "closed" = next > 2 ? "left" : next < -2 ? "right" : "closed";
      onOpenChange?.(s);
      if (group) group.setOpenId(s === "closed" ? (group.openId === id ? null : group.openId) : id);
    },
    [group, id, onOpenChange]
  );

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => setRowWidth(el.offsetWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Another row opened: close this one.
  useEffect(() => {
    if (group && group.openId !== id && x !== 0) setX(0);
  }, [group?.openId]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (a: SwipeAction) => {
    setMenu(false);
    settleTo(0);
    a.onAction?.();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-swipe-action]")) return;
    g.current = { x: e.clientX, y: e.clientY, base: x, active: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (!s.active) {
      if (Math.abs(dx) < 8) {
        // Mostly vertical: it's a scroll, not a swipe.
        if (Math.abs(e.clientY - s.y) > 10) g.current = null;
        return;
      }
      s.active = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    s.samples.push({ x: e.clientX, t: e.timeStamp });
    if (s.samples.length > 5) s.samples.shift();
    let next = s.base + dx;
    const max = fullSwipe && leftActions.length ? rowWidth : leftWidth;
    const min = -(fullSwipe && rightActions.length ? rowWidth : rightWidth);
    if (next > max) next = max + rubber(next - max);
    else if (next < min) next = min - rubber(min - next);
    setX(clamp(next, min - 40, max + 40));
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    g.current = null;
    if (!s?.active) return;
    setDragging(false);
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    if (e.type === "pointercancel") return settleTo(0);
    const a = s.samples[0];
    const b = s.samples[s.samples.length - 1];
    const v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
    const projected = x + v * 120;
    if (fullSwipe && projected >= fullAt && leftActions.length) return run(leftActions[0]);
    if (fullSwipe && projected <= -fullAt && rightActions.length) return run(rightActions[0]);
    if (projected > leftWidth * 0.45 && leftActions.length) return settleTo(leftWidth);
    if (projected < -rightWidth * 0.45 && rightActions.length) return settleTo(-rightWidth);
    settleTo(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("[data-swipe-action]")) return;
    if (e.key === "ArrowRight" && (state === "right" || leftActions.length)) (e.preventDefault(), settleTo(state === "right" ? 0 : leftWidth));
    else if (e.key === "ArrowLeft" && (state === "left" || rightActions.length)) (e.preventDefault(), settleTo(state === "left" ? 0 : -rightWidth));
    else if (e.key === "Escape" && state !== "closed") (e.preventDefault(), settleTo(0));
  };

  const panel = (actions: SwipeAction[], side: "left" | "right") => {
    const open = side === "left" ? x > 0 : x < 0;
    const width = Math.min(Math.abs(x), side === "left" ? Math.max(leftWidth, rowWidth) : Math.max(rightWidth, rowWidth));
    const first = actions[0];
    const stretched = armed && ((side === "left" && x > 0) || (side === "right" && x < 0));
    return (
      <div
        aria-hidden={!open}
        className={cn(
          "absolute inset-y-0 flex justify-end overflow-hidden",
          side === "left" ? "left-0" : "right-0 flex-row-reverse",
          !dragging && "transition-[width] duration-200 ease-out"
        )}
        style={{ width: open ? width : 0 }}
      >
        {(stretched ? [first] : actions).map((a) => (
          <button
            key={a.label}
            type="button"
            data-swipe-action
            tabIndex={open ? 0 : -1}
            onClick={() => run(a)}
            style={{
              width: stretched ? "100%" : actionWidth,
              ...(a.color ? { background: a.color, color: "white" } : null),
            }}
            className={cn(
              "grid shrink-0 place-items-center gap-1 px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              !a.color && tones[a.tone ?? "default"],
              stretched && (side === "left" ? "justify-items-start pl-5" : "justify-items-end pr-5")
            )}
          >
            {a.icon && <a.icon className="size-4" />}
            <span className="truncate">{a.label}</span>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div
      ref={row}
      className="group/row relative overflow-x-clip bg-background"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onBlur={(e) => {
        if (row.current?.contains(e.relatedTarget as Node) || g.current) return;
        setMenu(false);
        if (x !== 0) settleTo(0);
      }}
      onClickCapture={(e) => {
        if (suppressClick.current) (e.preventDefault(), e.stopPropagation());
      }}
    >
      <div
        role="group"
        tabIndex={0}
        aria-roledescription="swipeable row"
        aria-keyshortcuts={all.length ? "ArrowLeft ArrowRight" : undefined}
        onKeyDown={onKeyDown}
        className={cn(
          "relative z-[1] flex touch-pan-y select-none items-center gap-2 bg-background pr-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          !dragging && "transition-transform duration-200 ease-out",
          className
        )}
        style={{ transform: `translateX(${x}px)` }}
      >
        <div className="min-w-0 flex-1">{children}</div>
        <div ref={menuRef} className="flex shrink-0 items-center">
          {menu && (
            <div id={`${id}-actions`} className="flex animate-in items-center gap-0.5">
              {all.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  data-swipe-action
                  aria-label={a.label}
                  title={a.label}
                  onClick={() => run(a)}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                    (a.tone ?? "default") === "destructive" && "text-destructive"
                  )}
                >
                  {a.icon ? <a.icon className="size-4" /> : <span className="text-[10px] font-medium uppercase">{a.label.slice(0, 2)}</span>}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            data-swipe-action
            aria-label={menu ? "Hide row actions" : "Show row actions"}
            aria-expanded={menu}
            aria-controls={menu ? `${id}-actions` : undefined}
            onClick={() => setMenu((m) => !m)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && menu) (e.stopPropagation(), setMenu(false));
            }}
            className="grid size-8 place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring group-focus-within/row:opacity-100 group-hover/row:opacity-100"
          >
            <MoreHorizontal className="size-4" />
          </button>
        </div>
      </div>
      {/* After the content in DOM order so Tab reaches revealed actions next. */}
      {leftActions.length > 0 && panel(leftActions, "left")}
      {rightActions.length > 0 && panel(rightActions, "right")}
    </div>
  );
}
