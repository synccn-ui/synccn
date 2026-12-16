"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { Check, ChevronsRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlideToConfirmProps {
  /** Text on the track. */
  label?: string;
  /** Text once confirmed. */
  doneLabel?: string;
  /** Runs when the handle reaches the end. A promise shows a spinner until it settles. */
  onConfirm: () => void | Promise<void>;
  /**
   * Seconds before it resets after confirming. 0 keeps it confirmed.
   * @default 2
   */
  resetAfter?: number;
  /** "destructive" makes it red, for deletes and payouts. */
  variant?: "default" | "destructive";
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * "Slide to confirm", for actions that shouldn't happen by accident: sending money, going
 * live, deleting. Drag the handle to the end, or focus it and press Enter.
 */
export function SlideToConfirm({ label = "Slide to confirm", doneLabel = "Confirmed", onConfirm, resetAfter = 2, variant = "default", className }: SlideToConfirmProps) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const HANDLE = 48;
  const max = () => (track.current?.clientWidth ?? 300) - HANDLE - 8;

  const confirm = async () => {
    setX(max());
    setState("busy");
    try {
      await onConfirm();
      setState("done");
      if (resetAfter) setTimeout(() => (setState("idle"), setX(0)), resetAfter * 1000);
    } catch {
      setState("idle");
      setX(0);
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (drag === null || state !== "idle") return;
    setX(Math.max(0, Math.min(max(), e.clientX - drag)));
  };
  const onUp = () => {
    if (drag === null) return;
    setDrag(null);
    if (x >= max() * 0.92) confirm();
    else setX(0);
  };
  const t = Math.min(1, x / (max() || 1));
  const tone = variant === "destructive" ? "bg-destructive text-white" : "bg-primary text-primary-foreground";

  return (
    <div ref={track} className={cn("relative h-14 w-full max-w-xs select-none overflow-hidden rounded-full border bg-muted p-1", className)}>
      <div aria-hidden className={cn("absolute inset-y-1 left-1 rounded-full opacity-90", tone, drag === null && "transition-[width] duration-300")} style={{ width: x + HANDLE }} />
      <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center pl-10 text-sm font-medium text-muted-foreground transition-opacity" style={{ opacity: state === "idle" ? 1 - t * 1.4 : 0 }}>
        <span className="bg-[linear-gradient(90deg,var(--muted-foreground)_40%,var(--foreground)_50%,var(--muted-foreground)_60%)] bg-[length:250%_100%] bg-clip-text text-transparent motion-safe:animate-[stc-shine_2.4s_linear_infinite]">{label}</span>
      </span>
      <style>{`@keyframes stc-shine{from{background-position:100% 0}to{background-position:-150% 0}}`}</style>
      {state === "done" && (
        <span className={cn("absolute inset-0 grid animate-in place-items-center text-sm font-medium", variant === "destructive" ? "text-white" : "text-primary-foreground")} role="status">
          {doneLabel}
        </span>
      )}
      <button
        type="button"
        aria-label={label}
        disabled={state !== "idle"}
        onPointerDown={(e) => {
          if (state !== "idle") return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(e.clientX - x);
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), confirm())}
        onClick={(e) => e.preventDefault()}
        className={cn("relative z-10 grid size-12 cursor-grab touch-none place-items-center rounded-full shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/40 active:cursor-grabbing disabled:cursor-default", tone, drag === null && "transition-transform duration-300 ease-out", state === "done" && "opacity-0")}
        style={{ transform: `translateX(${x}px)` }}
      >
        {state === "busy" ? <Loader2 className="size-5 animate-spin" /> : state === "done" ? <Check className="size-5" /> : <ChevronsRight className="size-5" />}
      </button>
    </div>
  );
}
