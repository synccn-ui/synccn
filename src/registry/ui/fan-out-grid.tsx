"use client";

import type * as React from "react";
import { Check, CircleDashed, Loader2, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FanOutStatus = "queued" | "running" | "done" | "failed";

export interface FanOutTask {
  id: string;
  label: string;
  status: FanOutStatus;
  /** 0 to 1 while running. */
  progress?: number;
  /** Times it has been retried. */
  retries?: number;
  cost?: number;
}

export interface FanOutGridProps {
  /** What the lead agent split up, e.g. "Summarize 24 interviews". */
  title: string;
  tasks: FanOutTask[];
  /** Workers running at once, shown in the header. */
  workers?: number;
  /** Estimated time left, already formatted. */
  eta?: string;
  onRetry?: (task: FanOutTask) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const STATUS: Record<FanOutStatus, { icon: React.ElementType; tone: string; label: string }> = {
  queued: { icon: CircleDashed, tone: "bg-muted text-muted-foreground", label: "Queued" },
  running: { icon: Loader2, tone: "bg-primary/10 text-primary", label: "Running" },
  done: { icon: Check, tone: "bg-success/10 text-success", label: "Done" },
  failed: { icon: X, tone: "bg-destructive/10 text-destructive", label: "Failed" },
};

/**
 * One agent handing a batch of work to many workers at once: a tile per task with live
 * status, retries and cost, an overall progress bar and time left.
 */
export function FanOutGrid({ title, tasks, workers, eta, onRetry, className }: FanOutGridProps) {
  const done = tasks.filter((t) => t.status === "done").length;
  const failed = tasks.filter((t) => t.status === "failed").length;
  const running = tasks.filter((t) => t.status === "running").length;
  const cost = tasks.reduce((a, t) => a + (t.cost ?? 0), 0);
  return (
    <section aria-label={title} className={cn("grid w-full gap-3 rounded-2xl border bg-card p-4", className)}>
      <header className="grid gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {done}/{tasks.length} done{failed ? ` · ${failed} failed` : ""}
            {workers ? ` · ${running}/${workers} workers busy` : ""}
            {eta ? ` · ${eta} left` : ""}
            {cost ? ` · $${cost.toFixed(2)}` : ""}
          </p>
        </div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="bg-success transition-[width] duration-500" style={{ width: `${(done / tasks.length) * 100}%` }} />
          <span className="bg-destructive transition-[width] duration-500" style={{ width: `${(failed / tasks.length) * 100}%` }} />
          <span className="bg-primary/50 transition-[width] duration-500" style={{ width: `${(running / tasks.length) * 100}%` }} />
        </div>
      </header>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1.5">
        {tasks.map((t) => {
          const s = STATUS[t.status];
          return (
            <li key={t.id} className={cn("relative grid gap-1 overflow-hidden rounded-lg border p-2", t.status === "failed" && "border-destructive/40")}>
              <span className="flex items-center gap-1.5">
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-md", s.tone)} role="img" aria-label={s.label}>
                  <s.icon className={cn("size-3", t.status === "running" && "animate-spin")} />
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium">{t.label}</span>
                {t.status === "failed" && onRetry && (
                  <button type="button" onClick={() => onRetry(t)} aria-label={`Retry ${t.label}`} className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground">
                    <RotateCcw className="size-3" />
                  </button>
                )}
              </span>
              <span className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
                <span>{t.retries ? `${t.retries} retr${t.retries > 1 ? "ies" : "y"}` : s.label}</span>
                {t.cost !== undefined && <span>${t.cost.toFixed(3)}</span>}
              </span>
              {t.status === "running" && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-500" style={{ transform: `scaleX(${t.progress ?? 0})` }} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
