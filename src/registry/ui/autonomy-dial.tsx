"use client";

import type * as React from "react";
import { useRef } from "react";
import { Hand, Lock, Rocket, ShieldCheck } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type AutonomyLevel = "ask" | "auto-safe" | "auto";

export interface AutonomyDialProps {
  /** Controlled level. */
  value?: AutonomyLevel;
  /** @default "auto-safe" */
  defaultValue?: AutonomyLevel;
  onValueChange?: (value: AutonomyLevel) => void;
  /** Actions that always ask, whatever the level. */
  lockedActions?: string[];
  /** Extra classes for the root element. */
  className?: string;
}

const LEVELS: { id: AutonomyLevel; label: string; hint: string; icon: React.ElementType }[] = [
  { id: "ask", label: "Ask first", hint: "Checks with you before every action.", icon: Hand },
  { id: "auto-safe", label: "Auto for safe", hint: "Reads and drafts on its own. Asks before anything that changes or sends.", icon: ShieldCheck },
  { id: "auto", label: "Full auto", hint: "Acts on its own, except for the locked actions below.", icon: Rocket },
];

/**
 * How independently an agent may act, as a three-stop switch with a plain explanation of each
 * stop. Locked actions always ask, whatever the setting.
 */
export function AutonomyDial({ value, defaultValue = "auto-safe", onValueChange, lockedActions = [], className }: AutonomyDialProps) {
  const [v, setV] = useControllable({ value, defaultValue, onChange: onValueChange });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const i = LEVELS.findIndex((l) => l.id === v);
  const current = LEVELS[i];

  return (
    <div className={cn("grid w-full max-w-md gap-3", className)}>
      <div
        role="radiogroup"
        aria-label="Agent autonomy"
        className="relative grid grid-cols-3 rounded-xl border bg-muted/50 p-1"
        onKeyDown={(e) => {
          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          const n = Math.min(2, Math.max(0, i + d));
          setV(LEVELS[n].id);
          refs.current[n]?.focus();
        }}
      >
        <span aria-hidden className={cn("absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg shadow-sm transition-[transform,background-color] duration-300 ease-[cubic-bezier(.3,1.2,.5,1)]", i === 2 ? "bg-primary" : "bg-background")} style={{ transform: `translateX(${i * 100}%)` }} />
        {LEVELS.map((l, n) => (
          <button
            key={l.id}
            ref={(el) => {
              refs.current[n] = el;
            }}
            type="button"
            role="radio"
            aria-checked={v === l.id}
            tabIndex={v === l.id ? 0 : -1}
            onClick={() => setV(l.id)}
            className={cn("relative z-10 flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors sm:text-sm", v === l.id ? (n === 2 ? "text-primary-foreground" : "text-foreground") : "text-muted-foreground hover:text-foreground")}
          >
            <l.icon className="hidden size-3.5 shrink-0 sm:block" />
            <span className="truncate">{l.label}</span>
          </button>
        ))}
      </div>
      <p className="min-h-10 text-sm text-muted-foreground" aria-live="polite">
        {current.hint}
      </p>
      {lockedActions.length > 0 && (
        <div className="grid gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">Always asks</p>
          <ul className="flex flex-wrap gap-1.5">
            {lockedActions.map((a) => (
              <li key={a} className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card px-2.5 text-xs">
                <Lock className="size-3 text-muted-foreground" /> {a}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
