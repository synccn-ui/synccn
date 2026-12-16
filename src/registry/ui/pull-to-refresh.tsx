"use client";

import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, Check, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type PullToRefreshState = "idle" | "pulling" | "armed" | "refreshing" | "done";

export interface PullToRefreshProps {
  /** Runs when the person lets go past the threshold. The indicator holds until it settles. */
  onRefresh: () => Promise<unknown> | void;
  /**
   * How far to pull, in pixels, before letting go refreshes.
   * @default 72
   */
  threshold?: number;
  /**
   * The furthest the content moves, in pixels. Pulling further only stretches a little.
   * @default 128
   */
  maxPull?: number;
  /** Turns pulling and the refresh button off. */
  disabled?: boolean;
  /**
   * Also lets a mouse drag pull, not just touch and pen.
   * @default true
   */
  mouse?: boolean;
  /**
   * Shows a small Refresh button in the corner for people without touch. Pressing R while the
   * list has focus works either way.
   * @default true
   */
  showButton?: boolean;
  /**
   * Text read out while refreshing.
   * @default "Refreshing…"
   */
  refreshingLabel?: string;
  /**
   * Text read out when it's done.
   * @default "Updated"
   */
  doneLabel?: string;
  /** Called whenever the pull state changes. */
  onStateChange?: (state: PullToRefreshState) => void;
  /** Classes for the scrolling element. Give it a height. */
  className?: string;
  /** The scrolling content. */
  children?: React.ReactNode;
}

/** Rubber-band easing: moves 1:1 at first, then resists as it nears `max`. */
const rubber = (d: number, max: number) => max * (1 - Math.exp(-d / max));

/**
 * Wraps a scroll area so pulling down from the top refreshes it, with a rubber-band arrow that
 * turns into a spinner. Keyboard and mouse users get a Refresh button and the R shortcut.
 */
export function PullToRefresh({
  onRefresh,
  threshold = 72,
  maxPull = 128,
  disabled = false,
  mouse = true,
  showButton = true,
  refreshingLabel = "Refreshing…",
  doneLabel = "Updated",
  onStateChange,
  className,
  children,
}: PullToRefreshProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [pull, setPull] = useState(0);
  const [state, setStateRaw] = useState<PullToRefreshState>("idle");
  const [dragging, setDragging] = useState(false);
  const [announce, setAnnounce] = useState("");
  const gesture = useRef<{ id: number; y0: number; x0: number; active: boolean } | null>(null);
  const stateRef = useRef(state);
  const dragged = useRef(false);
  const live = useRef(true);
  const changed = useRef(onStateChange);
  changed.current = onStateChange;
  const refreshFn = useRef(onRefresh);
  refreshFn.current = onRefresh;

  const setState = useCallback((s: PullToRefreshState) => {
    if (stateRef.current === s) return;
    stateRef.current = s;
    setStateRaw(s);
    changed.current?.(s);
  }, []);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const hold = Math.min(threshold, maxPull) * 0.8;

  const refresh = useCallback(async () => {
    if (stateRef.current === "refreshing" || disabled) return;
    setState("refreshing");
    setPull(hold);
    setAnnounce(refreshingLabel);
    try {
      await refreshFn.current();
    } catch {
      // A failed refresh still releases the indicator; the caller shows its own error.
    }
    if (!live.current) return;
    setState("done");
    setAnnounce(doneLabel);
    setPull(0);
    setTimeout(() => live.current && stateRef.current === "done" && setState("idle"), 600);
  }, [disabled, hold, refreshingLabel, doneLabel, setState]);

  const end = useCallback(() => {
    const g = gesture.current;
    gesture.current = null;
    setDragging(false);
    if (!g?.active || stateRef.current === "refreshing") return;
    dragged.current = g.id !== -1;
    if (stateRef.current === "armed") refresh();
    else {
      setState("idle");
      setPull(0);
    }
  }, [refresh, setState]);

  const begin = (x: number, y: number, target: EventTarget | null, id: number) => {
    if (disabled || stateRef.current === "refreshing") return;
    if ((scroller.current?.scrollTop ?? 0) > 0) return;
    // Let text fields and buttons keep their own pointer behaviour.
    if ((target as HTMLElement | null)?.closest?.("input,textarea,select,[contenteditable],[data-no-pull]")) return;
    gesture.current = { id, y0: y, x0: x, active: false };
  };

  /** Returns true once the gesture is a pull, so the caller can stop the native scroll. */
  const track = (x: number, y: number): boolean => {
    const g = gesture.current;
    if (!g) return false;
    const dy = y - g.y0;
    const dx = x - g.x0;
    if (!g.active) {
      // Start only on a clearly downward drag from the very top; anything else is a normal scroll.
      if (Math.abs(dx) > Math.abs(dy) || dy < 6 || (scroller.current?.scrollTop ?? 0) > 0) {
        if (dy < -6 || Math.abs(dx) > 10) gesture.current = null;
        return false;
      }
      g.active = true;
      g.y0 = y;
      setDragging(true);
    }
    const d = rubber(Math.max(0, y - g.y0), maxPull);
    setPull(d);
    setState(d >= threshold ? "armed" : "pulling");
    return true;
  };

  // Touch goes through native listeners: touchmove must be non-passive to stop the page bouncing,
  // and pointer events for touch get cancelled as soon as the browser starts its own pan.
  const handlers = useRef({ begin, track, end });
  handlers.current = { begin, track, end };
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const start = (e: TouchEvent) => e.touches.length === 1 && handlers.current.begin(e.touches[0].clientX, e.touches[0].clientY, e.target, -1);
    const move = (e: TouchEvent) => {
      if (gesture.current?.id !== -1) return;
      if (handlers.current.track(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault();
    };
    const stop = () => gesture.current?.id === -1 && handlers.current.end();
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", stop);
    el.addEventListener("touchcancel", stop);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", stop);
      el.removeEventListener("touchcancel", stop);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || (e.pointerType === "mouse" && (!mouse || e.button !== 0))) return;
    dragged.current = false;
    begin(e.clientX, e.clientY, e.target, e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const wasActive = g.active;
    if (track(e.clientX, e.clientY) && !wasActive) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id === e.pointerId) end();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey || disabled) return;
    if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return;
    e.preventDefault();
    refresh();
  };

  const refreshing = state === "refreshing";
  const progress = Math.min(1, pull / threshold);
  const shown = pull > 0 || refreshing;

  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Indicator */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center"
        style={{ transform: `translateY(${Math.max(0, pull - 40) / 2 + 8}px)`, opacity: shown ? Math.max(0.25, progress) : 0, transition: dragging ? "none" : "transform 300ms cubic-bezier(.3,1.4,.5,1), opacity 200ms" }}
      >
        <span className={cn("grid size-9 place-items-center rounded-full border bg-background text-foreground shadow-md", state === "armed" && "border-primary/40 text-primary")}>
          {refreshing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : state === "done" ? (
            <Check className="size-4 text-success" />
          ) : (
            <ArrowDown className="size-4 transition-transform duration-200" style={{ transform: `rotate(${state === "armed" ? 180 : progress * 150}deg)` }} />
          )}
        </span>
      </div>

      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label="Pull down to refresh, or press R"
        aria-keyshortcuts="R"
        aria-busy={refreshing || undefined}
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        onClickCapture={(e) => {
          // A mouse drag ends with a click on whatever is under it; swallow that one.
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-y-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          dragging && "select-none",
          className
        )}
      >
        <div style={{ transform: pull ? `translateY(${pull}px)` : undefined, transition: dragging ? "none" : "transform 360ms cubic-bezier(.3,1.25,.5,1)" }}>{children}</div>
      </div>

      {showButton && (
        <button
          type="button"
          data-no-pull
          onClick={refresh}
          disabled={disabled || refreshing}
          aria-label={refreshing ? refreshingLabel : "Refresh"}
          aria-keyshortcuts="R"
          title="Refresh (R)"
          className="absolute right-2 top-2 z-20 grid size-8 place-items-center rounded-full border bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 [@media(pointer:coarse)]:hidden"
        >
          <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
        </button>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>
  );
}
