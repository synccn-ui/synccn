"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatefulButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** The async work. Resolve for success; throw for an error. */
  onClick: () => Promise<unknown>;
  /**
   * Text while working.
   * @default "Saving…"
   */
  loadingText?: string;
  /**
   * Text after success.
   * @default "Saved"
   */
  successText?: string;
  /**
   * Text after an error.
   * @default "Try again"
   */
  errorText?: string;
  /**
   * Milliseconds the result shows before the button resets.
   * @default 1800
   */
  resetAfter?: number;
  /** Content to render. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A button that shows its own progress: a spinner while the promise runs, then a check or a
 * cross, then back to normal. It ignores clicks while busy and announces each state.
 */
export function StatefulButton({ onClick, loadingText = "Saving…", successText = "Saved", errorText = "Try again", resetAfter = 1800, className, children, disabled, ...props }: StatefulButtonProps) {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = async () => {
    if (state === "loading") return;
    setState("loading");
    try {
      await onClick();
      setState("success");
    } catch {
      setState("error");
    }
    timer.current = setTimeout(() => setState("idle"), resetAfter);
  };

  const label = state === "loading" ? loadingText : state === "success" ? successText : state === "error" ? errorText : children;
  return (
    <button
      type="button"
      {...props}
      disabled={disabled}
      aria-busy={state === "loading" || undefined}
      onClick={run}
      className={cn(
        "relative inline-flex h-10 min-w-32 items-center justify-center gap-2 overflow-hidden rounded-lg px-5 text-sm font-medium shadow-sm transition-[background-color,color,transform] duration-300 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        state === "success" ? "bg-success text-white" : state === "error" ? "bg-destructive text-white" : "bg-primary text-primary-foreground hover:bg-primary/90",
        state === "loading" && "cursor-progress",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <span key={state} className="inline-flex animate-in items-center gap-2">
        {state === "loading" && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {state === "success" && <Check className="size-4" strokeWidth={3} aria-hidden />}
        {state === "error" && <X className="size-4" strokeWidth={3} aria-hidden />}
        {label}
      </span>
      <span className="sr-only" aria-live="polite">
        {state === "loading" ? loadingText : state === "success" ? successText : state === "error" ? "Something went wrong" : ""}
      </span>
    </button>
  );
}
