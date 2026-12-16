"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ThinkingLoaderProps {
  /** Phase labels shown in turn while working, e.g. ["Reading files", "Planning", "Writing"]. */
  phases?: string[];
  /** Controlled phase index. Without it, phases advance every `interval` seconds and hold on the last. */
  phase?: number;
  /**
   * Seconds per phase when uncontrolled.
   * @default 2.2
   */
  interval?: number;
  /** Shows the finished state with a check. */
  done?: boolean;
  /** Label for the finished state. */
  doneLabel?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A small "working" pill: an eight-ray spinner and a label that steps through phases, ending
 * on a check when done. Fits above a chat reply or in a status bar.
 */
export function ThinkingLoader({ phases = ["Thinking"], phase, interval = 2.2, done = false, doneLabel = "Done", className }: ThinkingLoaderProps) {
  const [auto, setAuto] = useState(0);
  const i = Math.min(phases.length - 1, phase ?? auto);
  useEffect(() => {
    if (phase !== undefined || done || phases.length < 2) return;
    const t = setInterval(() => setAuto((n) => Math.min(phases.length - 1, n + 1)), interval * 1000);
    return () => clearInterval(t);
  }, [phase, done, phases.length, interval]);

  return (
    <span role="status" aria-live="polite" className={cn("inline-flex h-8 items-center gap-2 rounded-full border bg-card pl-2.5 pr-3.5 text-sm shadow-xs", className)}>
      <style>{`@keyframes tl-ray{0%,100%{opacity:.18}12%{opacity:1}}@keyframes tl-shine{from{background-position:100% 0}to{background-position:-150% 0}}`}</style>
      {done ? (
        <span className="grid size-4 animate-in place-items-center rounded-full bg-success text-white">
          <Check className="size-2.5" strokeWidth={3.5} />
        </span>
      ) : (
        <svg viewBox="0 0 16 16" className="size-4 text-primary" aria-hidden>
          {Array.from({ length: 8 }, (_, r) => (
            <line key={r} x1="8" y1="1.6" x2="8" y2="4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${r * 45} 8 8)`} className="motion-safe:animate-[tl-ray_0.96s_linear_infinite]" style={{ animationDelay: `${r * 0.12}s`, opacity: 0.6 }} />
          ))}
        </svg>
      )}
      <span key={done ? "done" : i} className={cn("animate-in", done ? "text-foreground" : "bg-[linear-gradient(90deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-[length:250%_100%] bg-clip-text text-transparent motion-safe:animate-[tl-shine_2s_linear_infinite]")}>
        {done ? doneLabel : phases[i]}
      </span>
    </span>
  );
}
