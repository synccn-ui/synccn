"use client";

import type * as React from "react";
import { ArrowRight, Check, CircleDashed, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FallbackStatus = "pending" | "trying" | "failed" | "answered" | "skipped";

export interface FallbackStep {
  id: string;
  /** Model or provider name. */
  name: string;
  status: FallbackStatus;
  /** Why it failed or was skipped, e.g. "429 rate limited". */
  reason?: string;
  /** Time taken, already formatted. */
  time?: string;
}

export interface FallbackChainProps {
  steps: FallbackStep[];
  /** Extra classes for the root element. */
  className?: string;
}

const S: Record<FallbackStatus, { icon: React.ElementType; tone: string; label: string }> = {
  pending: { icon: CircleDashed, tone: "border-border text-muted-foreground", label: "Not tried" },
  trying: { icon: Loader2, tone: "border-primary text-primary", label: "Trying" },
  failed: { icon: X, tone: "border-destructive/50 text-destructive", label: "Failed" },
  answered: { icon: Check, tone: "border-success text-success", label: "Answered" },
  skipped: { icon: ArrowRight, tone: "border-border text-muted-foreground", label: "Skipped" },
};

/**
 * A request tried against models in fallback order until one answers: each hop shows whether
 * it failed and why (timeouts, rate limits, errors) and which one finally replied.
 */
export function FallbackChain({ steps, className }: FallbackChainProps) {
  return (
    <ol className={cn("flex w-full flex-col items-stretch gap-2 sm:flex-row sm:items-start", className)} aria-label="Model fallback order">
      {steps.map((s, i) => {
        const st = S[s.status];
        return (
          <li key={s.id} className="flex flex-col items-stretch gap-2 sm:flex-1 sm:flex-row sm:items-center">
            <div className={cn("grid flex-1 gap-1 rounded-xl border-2 bg-card p-3 transition-colors", st.tone, s.status === "pending" && "border-dashed opacity-60")} aria-label={`${s.name}: ${st.label}${s.reason ? `, ${s.reason}` : ""}`}>
              <span className="flex items-center gap-2">
                <st.icon className={cn("size-4 shrink-0", s.status === "trying" && "animate-spin")} />
                <span className="truncate text-sm font-semibold text-foreground">{s.name}</span>
              </span>
              <span className="text-xs">{s.reason ?? st.label}</span>
              {s.time && <span className="text-[11px] tabular-nums text-muted-foreground">{s.time}</span>}
            </div>
            {i < steps.length - 1 && <ArrowRight aria-hidden className={cn("size-4 shrink-0 self-center rotate-90 text-muted-foreground sm:rotate-0", s.status === "failed" && "text-destructive")} />}
          </li>
        );
      })}
    </ol>
  );
}
