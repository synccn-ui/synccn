"use client";

import type * as React from "react";
import { Bot, Check, CircleDashed, Hand, Loader2, Pause, Play, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export type AgentStatus = "running" | "waiting" | "paused" | "done" | "failed" | "queued";

export interface AgentMonitorStep {
  label: string;
  status: "done" | "running" | "failed";
  /** e.g. "4s" */
  time?: string;
}

export interface AgentMonitorProps {
  name: string;
  /** What it's working on. */
  task: string;
  status: AgentStatus;
  /** The step happening now. */
  current?: string;
  /** Recent steps, newest last. */
  steps?: AgentMonitorStep[];
  /** Spend so far, e.g. 0.42. */
  cost?: number;
  /** Budget for the run, shows a bar. */
  budget?: number;
  /** Time elapsed, already formatted. */
  elapsed?: string;
  /** A question waiting for you. */
  request?: { text: string; onApprove: () => void; onDeny: () => void };
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

export const AGENT_STATUS: Record<AgentStatus, { label: string; icon: React.ElementType; tone: string }> = {
  running: { label: "Running", icon: Loader2, tone: "text-primary bg-primary/10" },
  waiting: { label: "Needs you", icon: Hand, tone: "text-amber-700 bg-warning/15 dark:text-warning" },
  paused: { label: "Paused", icon: Pause, tone: "text-muted-foreground bg-muted" },
  done: { label: "Done", icon: Check, tone: "text-success bg-success/10" },
  failed: { label: "Failed", icon: X, tone: "text-destructive bg-destructive/10" },
  queued: { label: "Queued", icon: CircleDashed, tone: "text-muted-foreground bg-muted" },
};

/**
 * A live card for one working agent: what it's doing now, its last few steps, time and
 * spend against budget, any question waiting for you, and pause or stop.
 */
export function AgentMonitor({ name, task, status, current, steps = [], cost, budget, elapsed, request, onPause, onResume, onStop, className }: AgentMonitorProps) {
  const s = AGENT_STATUS[status];
  const live = status === "running" || status === "waiting";
  return (
    <article aria-label={`${name}: ${s.label}`} className={cn("grid w-full gap-3 rounded-2xl border bg-card p-4 shadow-sm", status === "waiting" && "border-warning/50", className)}>
      <header className="flex items-start gap-3">
        <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
          <Bot className="size-4" />
          {live && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-card bg-success motion-safe:animate-pulse" />}
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            {name}
            <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium", s.tone)}>
              <s.icon className={cn("size-2.5", status === "running" && "animate-spin")} /> {s.label}
            </span>
          </p>
          <p className="truncate text-xs text-muted-foreground">{task}</p>
        </div>
        <div className="flex shrink-0 gap-0.5">
          {status === "paused" && onResume && (
            <Button size="icon-sm" variant="ghost" aria-label="Resume" onClick={onResume}>
              <Play />
            </Button>
          )}
          {live && onPause && (
            <Button size="icon-sm" variant="ghost" aria-label="Pause" onClick={onPause}>
              <Pause />
            </Button>
          )}
          {(live || status === "paused") && onStop && (
            <Button size="icon-sm" variant="ghost" aria-label="Stop" onClick={onStop}>
              <Square />
            </Button>
          )}
        </div>
      </header>
      {current && live && (
        <p className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm" aria-live="polite">
          <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
          <span className="truncate">{current}</span>
        </p>
      )}
      {steps.some((st) => !(live && current && st.status === "running" && st.label === current)) && (
        <ol className="grid gap-1 text-xs">
          {steps.filter((st) => !(live && current && st.status === "running" && st.label === current)).slice(-4).map((st, i) => (
            <li key={i} className="flex items-center gap-2">
              {st.status === "done" ? <Check className="size-3 text-success" /> : st.status === "failed" ? <X className="size-3 text-destructive" /> : <Loader2 className="size-3 animate-spin text-primary" />}
              <span className={cn("min-w-0 flex-1 truncate", st.status === "done" && "text-muted-foreground")}>{st.label}</span>
              {st.time && <span className="tabular-nums text-muted-foreground">{st.time}</span>}
            </li>
          ))}
        </ol>
      )}
      {request && (
        <div className="grid gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3">
          <p className="text-sm">{request.text}</p>
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="outline" className="h-7" onClick={request.onDeny}>
              Deny
            </Button>
            <Button size="sm" className="h-7" onClick={request.onApprove}>
              Approve
            </Button>
          </div>
        </div>
      )}
      {(cost !== undefined || elapsed) && (
        <footer className="grid gap-1.5 border-t pt-3 text-xs text-muted-foreground">
          <div className="flex justify-between tabular-nums">
            <span>{elapsed && `${elapsed} elapsed`}</span>
            {cost !== undefined && (
              <span>
                <span className="font-medium text-foreground">${cost.toFixed(2)}</span>
                {budget ? ` of $${budget.toFixed(2)}` : ""}
              </span>
            )}
          </div>
          {budget && cost !== undefined ? (
            <span className="h-1 overflow-hidden rounded-full bg-muted" role="meter" aria-label="Budget used" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={cost}>
              <span className={cn("block h-full rounded-full transition-[width] duration-500", cost / budget > 0.9 ? "bg-destructive" : cost / budget > 0.7 ? "bg-warning" : "bg-primary")} style={{ width: `${Math.min(100, (cost / budget) * 100)}%` }} />
            </span>
          ) : null}
        </footer>
      )}
    </article>
  );
}
