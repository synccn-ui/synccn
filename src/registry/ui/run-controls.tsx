"use client";

import type * as React from "react";
import { useState } from "react";
import { ArrowUp, CornerDownLeft, ListPlus, Loader2, Play, Square, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RunControlsProps {
  /** Whether the agent is working right now. */
  running: boolean;
  /** What it's doing, shown in the status line. */
  activity?: string;
  /** Elapsed time, already formatted. */
  elapsed?: string;
  /** Share of the context window used, 0 to 1. */
  contextUsed?: number;
  /** Notes waiting for the agent's next step. */
  queue?: string[];
  /** Adds a note the agent reads at its next step. */
  onQueue?: (text: string) => void;
  /** Interrupts the agent now with a new instruction. */
  onSteer?: (text: string) => void;
  /** Removes a queued note by index. */
  onUnqueue?: (index: number) => void;
  onStop?: () => void;
  onResume?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The composer for an agent that's already working: queue a note for its next step (Enter),
 * or interrupt and steer it right now (⌘Enter), plus stop, resume and context use.
 */
export function RunControls({ running, activity, elapsed, contextUsed, queue = [], onQueue, onSteer, onUnqueue, onStop, onResume, className }: RunControlsProps) {
  const [text, setText] = useState("");
  const send = (mode: "queue" | "steer") => {
    const t = text.trim();
    if (!t) return;
    (mode === "steer" ? onSteer : onQueue)?.(t);
    setText("");
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    send(e.metaKey || e.ctrlKey || !running ? "steer" : "queue");
  };
  const pct = contextUsed !== undefined ? Math.round(contextUsed * 100) : null;

  return (
    <div className={cn("grid w-full gap-2", className)}>
      {queue.length > 0 && (
        <ul className="grid gap-1" aria-label="Queued notes">
          {queue.map((q, i) => (
            <li key={`${q}-${i}`} className="flex animate-in items-center gap-2 rounded-lg border border-dashed bg-muted/30 px-3 py-1.5 text-[13px]">
              <ListPlus className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{q}</span>
              <span className="shrink-0 text-[11px] text-muted-foreground">next step</span>
              {onUnqueue && (
                <button type="button" aria-label={`Remove: ${q}`} onClick={() => onUnqueue(i)} className="grid size-5 place-items-center rounded text-muted-foreground hover:text-foreground">
                  <X className="size-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="grid rounded-2xl border bg-card shadow-sm focus-within:ring-3 focus-within:ring-ring/20">
        <div className="flex items-center gap-2 border-b px-3.5 py-2 text-xs text-muted-foreground" aria-live="polite">
          {running ? <Loader2 className="size-3.5 animate-spin text-primary" /> : <span className="size-2 rounded-full bg-muted-foreground/40" />}
          <span className="min-w-0 flex-1 truncate">{running ? activity ?? "Working…" : "Stopped"}</span>
          {elapsed && <span className="tabular-nums">{elapsed}</span>}
          {pct !== null && (
            <span className="flex items-center gap-1.5 tabular-nums" title="Context window used">
              <svg viewBox="0 0 20 20" className="size-4 -rotate-90" aria-hidden>
                <circle cx="10" cy="10" r="7" fill="none" stroke="var(--muted)" strokeWidth="3" />
                <circle cx="10" cy="10" r="7" fill="none" stroke={pct > 85 ? "var(--destructive)" : "var(--primary)"} strokeWidth="3" strokeDasharray={`${(pct / 100) * 44} 44`} strokeLinecap="round" />
              </svg>
              {pct}%
            </span>
          )}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          rows={2}
          placeholder={running ? "Add a note for the next step, or ⌘Enter to interrupt…" : "Tell the agent what to do next…"}
          aria-label="Message the agent"
          className="resize-none bg-transparent px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center gap-1.5 px-2 pb-2">
          {running ? (
            <button type="button" onClick={onStop} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-accent">
              <Square className="size-3 fill-current" /> Stop
            </button>
          ) : (
            onResume && (
              <button type="button" onClick={onResume} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-accent">
                <Play className="size-3 fill-current" /> Resume
              </button>
            )
          )}
          <span className="ml-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
            <CornerDownLeft className="size-3" /> {running ? "queue" : "send"}
          </span>
          {running && (
            <button type="button" disabled={!text.trim()} onClick={() => send("steer")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-accent disabled:opacity-40" title="Interrupt (⌘Enter)">
              <Zap className="size-3" /> Steer now
            </button>
          )}
          <button type="button" disabled={!text.trim()} onClick={() => send(running ? "queue" : "steer")} aria-label={running ? "Queue note" : "Send"} className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-30">
            <ArrowUp className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
