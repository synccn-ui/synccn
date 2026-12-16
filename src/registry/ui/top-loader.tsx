"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useIsClient } from "@/lib/hooks";

export type TopLoaderStatus = "idle" | "loading" | "finishing";

export interface TopLoaderState {
  /** What the bar is doing. */
  status: TopLoaderStatus;
  /** Progress from 0 to 100. */
  value: number;
}

/* One shared store, so `topLoader.start()` works from anywhere and every host shows the same bar. */
const IDLE: TopLoaderState = { status: "idle", value: 0 };
let state: TopLoaderState = IDLE;
let count = 0;
let trickle: ReturnType<typeof setInterval> | undefined;
let finish: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const setState = (next: Partial<TopLoaderState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const clamp = (n: number) => Math.min(100, Math.max(0, n));

function begin(from: number) {
  if (typeof window === "undefined") return;
  clearTimeout(finish);
  if (state.status !== "loading") setState({ status: "loading", value: state.status === "finishing" ? from : Math.max(from, state.value) });
  if (!trickle)
    trickle = setInterval(() => {
      // Eases toward 90% and never reaches it, so the bar keeps moving without claiming to be done.
      if (state.value < 90) setState({ value: Math.min(90, state.value + (90 - state.value) * (0.04 + Math.random() * 0.06)) });
    }, 350);
}

function complete() {
  if (typeof window === "undefined" || state.status === "idle") return;
  clearInterval(trickle);
  trickle = undefined;
  count = 0;
  setState({ status: "finishing", value: 100 });
  clearTimeout(finish);
  finish = setTimeout(() => setState(IDLE), 500);
}

/**
 * Drives every mounted <TopLoader />. Calls to start() and done() nest: the bar completes when
 * the last started task is done. Values are percentages from 0 to 100.
 */
export const topLoader = {
  /** Starts (or joins) a loading task. */
  start() {
    count++;
    begin(8);
  },
  /** Ends one task; the bar completes when none are left. Pass true to complete immediately. */
  done(force = false) {
    count = Math.max(0, count - 1);
    if (force || count === 0) complete();
  },
  /** Jumps to a value from 0 to 100, starting the bar if it's idle. 100 completes it. */
  set(value: number) {
    const v = clamp(value);
    if (v >= 100) return complete();
    begin(v);
    setState({ value: v });
  },
  /** Nudges the bar forward, by `amount` percent or a small random step. */
  inc(amount?: number) {
    if (state.status !== "loading") return topLoader.start();
    setState({ value: Math.min(99, state.value + (amount ?? (99 - state.value) * (0.05 + Math.random() * 0.1))) });
  },
  /** Shows the bar while a promise is pending and returns the same promise. */
  wrap<T>(promise: Promise<T>): Promise<T> {
    topLoader.start();
    promise.then(
      () => topLoader.done(),
      () => topLoader.done()
    );
    return promise;
  },
  /** Current state, for tests or your own UI. */
  get state(): TopLoaderState {
    return state;
  },
};

export interface TopLoaderProps {
  /** Bar colour, any CSS colour. Defaults to the primary theme colour. */
  color?: string;
  /**
   * Bar thickness in pixels.
   * @default 3
   */
  height?: number;
  /** Shows a small spinner at the top right while loading. */
  showSpinner?: boolean;
  /**
   * Milliseconds to wait before showing, so quick loads don't flash the bar.
   * @default 150
   */
  delay?: number;
  /**
   * "fixed" pins it to the top of the window; "absolute" pins it to the nearest positioned parent.
   * @default "fixed"
   */
  position?: "fixed" | "absolute";
  /**
   * Accessible name of the progress bar.
   * @default "Loading"
   */
  label?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The thin progress bar across the top of the page for route changes and fetches. Mount it once
 * and drive it with topLoader.start() and topLoader.done(), or topLoader.wrap(promise).
 */
export function TopLoader({ color, height = 3, showSpinner = false, delay = 150, position = "fixed", label = "Loading", className }: TopLoaderProps) {
  const isClient = useIsClient();
  const { status, value } = useSyncExternalStore(subscribe, () => state, () => IDLE);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (status === "idle") return setShown(false);
    if (status !== "loading" || shown) return;
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [status, delay, shown]);

  if (!isClient || !shown || status === "idle") return null;
  const fill = color ?? "var(--primary)";
  const bar = (
    <div
      className={cn(
        "pointer-events-none inset-x-0 top-0 z-[300] transition-opacity duration-300",
        position === "fixed" ? "fixed" : "absolute",
        status === "finishing" && "opacity-0 delay-200",
        className
      )}
    >
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        className="relative w-full overflow-visible"
        style={{ height }}
      >
        <div
          className="relative h-full transition-[width] duration-200 ease-out motion-reduce:transition-none"
          style={{ width: `${value}%`, background: fill }}
        >
          <span
            aria-hidden
            className="absolute right-0 top-0 h-full w-24 opacity-70"
            style={{ boxShadow: `0 0 10px ${fill}, 0 0 5px ${fill}`, transform: "translateY(-2px) rotate(3deg)" }}
          />
        </div>
      </div>
      {showSpinner && status === "loading" && (
        <span
          aria-hidden
          className="absolute right-3 top-3 size-4 animate-spin rounded-full border-2 border-transparent"
          style={{ borderTopColor: fill, borderLeftColor: fill }}
        />
      )}
    </div>
  );
  return position === "fixed" ? createPortal(bar, document.body) : bar;
}
