"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, X } from "lucide-react";
import { useIsClient, useLockScroll } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface MultiStepLoaderProps {
  /** Steps in order, e.g. "Cloning repository". */
  steps: string[];
  /** Shows the loader. */
  loading: boolean;
  /**
   * Seconds per step. Ignored when `current` is set.
   * @default 1.2
   */
  duration?: number;
  /** Controlled step index, for real progress. */
  current?: number;
  /**
   * Starts over after the last step (for a demo or an open-ended wait).
   * @default false
   */
  loop?: boolean;
  /** Shows a close button and lets Escape stop it. */
  onClose?: () => void;
  /**
   * "overlay" covers the page; "inline" sits where you put it.
   * @default "overlay"
   */
  variant?: "overlay" | "inline";
}

/**
 * A focused "we're working on it" screen: steps tick off one by one with the current one
 * spinning. Steps can advance on a timer or follow real progress with `current`.
 */
export function MultiStepLoader({ steps, loading, duration = 1.2, current, loop = false, onClose, variant = "overlay" }: MultiStepLoaderProps) {
  const [auto, setAuto] = useState(0);
  const isClient = useIsClient();
  const step = current ?? auto;
  useLockScroll(loading && variant === "overlay");

  useEffect(() => {
    if (!loading) return setAuto(0);
    if (current !== undefined) return;
    const t = setInterval(() => setAuto((s) => (s + 1 >= steps.length ? (loop ? 0 : steps.length) : s + 1)), duration * 1000);
    return () => clearInterval(t);
  }, [loading, current, duration, loop, steps.length]);

  useEffect(() => {
    if (!loading || !onClose) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [loading, onClose]);

  if (!loading) return null;
  const body = (
    <div role="status" aria-live="polite" className={cn("grid place-items-center", variant === "overlay" ? "fixed inset-0 z-[100] animate-fade bg-background/80 backdrop-blur-xl" : "w-full rounded-2xl border bg-card py-10")}>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Stop" className={cn("grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", variant === "overlay" ? "fixed right-5 top-5" : "absolute right-3 top-3")}>
          <X className="size-4" />
        </button>
      )}
      <ol className="relative grid gap-0 px-6">
        {steps.map((s, i) => {
          const done = i < step;
          const now = i === step;
          const dist = Math.abs(i - step);
          return (
            <li key={s} className="flex items-center gap-3 py-2 transition-all duration-500" style={{ opacity: Math.max(0.15, 1 - dist * 0.28), transform: `translateY(${(i - step) * -2}px)` }}>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-300", done ? "border-success bg-success text-white" : now ? "border-primary text-primary" : "border-muted-foreground/30")}>
                {done ? <Check className="size-3.5" strokeWidth={3} /> : now ? <Loader2 className="size-3.5 animate-spin" /> : null}
              </span>
              <span className={cn("text-[15px]", now ? "font-medium text-foreground" : done ? "text-foreground" : "text-muted-foreground")}>
                {s}
                <span className="sr-only">{done ? " (done)" : now ? " (in progress)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
  return variant === "overlay" ? (isClient ? createPortal(body, document.body) : null) : <div className="relative w-full">{body}</div>;
}
