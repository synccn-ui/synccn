"use client";

import { useState } from "react";
import { Flag, GitBranch, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Checkpoint {
  id: string;
  label: string;
  /** Already formatted, e.g. "2m ago". */
  time?: string;
  /** e.g. "+3 files" */
  meta?: string;
}

export interface CheckpointBranch {
  id: string;
  /** Checkpoint id this attempt branched from; the first attempt has none. */
  from?: string;
  /** e.g. "Attempt 2" */
  name: string;
  checkpoints: Checkpoint[];
}

export interface AgentCheckpointsProps {
  branches: CheckpointBranch[];
  /** The branch being worked on now. */
  current: string;
  /** Called to rewind: start a new attempt from this checkpoint. */
  onRewind?: (checkpoint: Checkpoint, branch: CheckpointBranch) => void;
  /** Called to switch to another attempt. */
  onSwitch?: (branch: CheckpointBranch) => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Saved points along an agent's run. Rewind to any of them to try again from there: the new
 * attempt branches off and the old path stays visible, so nothing is lost.
 */
export function AgentCheckpoints({ branches, current, onRewind, onSwitch, className }: AgentCheckpointsProps) {
  const [hover, setHover] = useState<string | null>(null);
  const lane = (b: CheckpointBranch) => branches.indexOf(b);
  const colors = ["var(--primary)", "oklch(0.7 0.15 160)", "oklch(0.72 0.15 60)", "oklch(0.65 0.18 300)"];

  return (
    <div className={cn("grid w-full gap-1 rounded-2xl border bg-card p-3", className)}>
      {branches.map((b) => {
        const on = b.id === current;
        const color = colors[lane(b) % colors.length];
        const parent = b.from ? branches.find((x) => x.checkpoints.some((c) => c.id === b.from)) : null;
        const fromCp = parent?.checkpoints.find((c) => c.id === b.from);
        return (
          <section key={b.id} aria-label={b.name} className={cn("grid gap-1 rounded-xl p-2 transition-opacity", !on && "opacity-60 hover:opacity-100")}>
            <header className="flex items-center gap-2 text-xs">
              <GitBranch className="size-3.5" style={{ color }} />
              <span className="font-medium">{b.name}</span>
              {fromCp && <span className="text-muted-foreground">from “{fromCp.label}”</span>}
              {on ? (
                <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">Current</span>
              ) : (
                onSwitch && (
                  <button type="button" onClick={() => onSwitch(b)} className="ml-auto rounded-md px-2 py-0.5 text-[11px] font-medium hover:bg-accent">
                    Switch to this
                  </button>
                )
              )}
            </header>
            <ol className="relative grid gap-0.5 pl-5">
              <span aria-hidden className="absolute bottom-3 left-[9px] top-3 w-0.5 rounded-full" style={{ background: color, opacity: 0.35 }} />
              {b.checkpoints.map((c, i) => (
                <li key={c.id} className="group relative flex items-center gap-2 rounded-lg py-1.5 pl-2 pr-1.5 hover:bg-accent/50" onPointerEnter={() => setHover(c.id)} onPointerLeave={() => setHover(null)}>
                  <span aria-hidden className="absolute -left-[15px] grid size-3 place-items-center rounded-full border-2 bg-card" style={{ borderColor: color }}>
                    {i === b.checkpoints.length - 1 && on && <span className="size-1.5 rounded-full motion-safe:animate-pulse" style={{ background: color }} />}
                  </span>
                  <Flag className="size-3 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm">{c.label}</span>
                  {c.meta && <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{c.meta}</span>}
                  {c.time && <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">{c.time}</span>}
                  {onRewind && i < b.checkpoints.length - 1 && (
                    <button type="button" onClick={() => onRewind(c, b)} aria-label={`Rewind to “${c.label}” and try again`} className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-md border bg-background px-1.5 text-[11px] font-medium transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100", hover === c.id && "opacity-100")}>
                      <RotateCcw className="size-3" /> Rewind
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
