"use client";

import type * as React from "react";
import { useId, useRef } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface NpsInputProps {
  /** Controlled score, 0 to 10, or null. */
  value?: number | null;
  /** Initial score when uncontrolled. */
  defaultValue?: number | null;
  /** Called with the chosen score. */
  onValueChange?: (value: number) => void;
  /** The question. Also the group's accessible name. */
  question?: React.ReactNode;
  /**
   * Labels under each end.
   * @default ["Not likely", "Very likely"]
   */
  labels?: [string, string];
  /**
   * Colours the chosen score red, amber or green (detractor, passive, promoter).
   * @default true
   */
  tinted?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const tint = (n: number) => (n <= 6 ? "bg-destructive text-white border-destructive" : n <= 8 ? "bg-warning text-black border-warning" : "bg-success text-white border-success");

/**
 * The 0–10 "How likely are you to recommend us?" scale, as one radio group: arrow keys move,
 * and the chosen score is coloured by whether it's a detractor, passive or promoter.
 */
export function NpsInput({ value, defaultValue = null, onValueChange, question = "How likely are you to recommend us to a friend?", labels = ["Not likely", "Very likely"], tinted = true, className }: NpsInputProps) {
  const [v, setV] = useControllable<number | null>({ value, defaultValue, onChange: (n) => n !== null && onValueChange?.(n) });
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (n: number) => {
    const c = Math.max(0, Math.min(10, n));
    setV(c);
    refs.current[c]?.focus();
  };

  return (
    <div className={cn("grid w-full max-w-xl gap-3", className)}>
      {question && (
        <p id={id} className="text-sm font-medium">
          {question}
        </p>
      )}
      <div
        role="radiogroup"
        aria-labelledby={question ? id : undefined}
        aria-label={question ? undefined : "Score from 0 to 10"}
        className="grid grid-cols-11 gap-1 sm:gap-1.5"
        onKeyDown={(e) => {
          const cur = v ?? -1;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") move(cur + 1);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") move(cur < 0 ? 0 : cur - 1);
          else if (e.key === "Home") move(0);
          else if (e.key === "End") move(10);
          else return;
          e.preventDefault();
        }}
      >
        {Array.from({ length: 11 }, (_, n) => {
          const on = v === n;
          return (
            <button
              key={n}
              ref={(el) => {
                refs.current[n] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (v === null && n === 0) ? 0 : -1}
              onClick={() => setV(n)}
              className={cn(
                "grid aspect-square min-w-0 place-items-center rounded-lg border text-sm font-medium tabular-nums transition-[background-color,transform] active:scale-95 sm:aspect-auto sm:h-10",
                on ? (tinted ? tint(n) : "border-primary bg-primary text-primary-foreground") : "bg-background hover:bg-accent"
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground" aria-hidden>
        <span>{labels[0]}</span>
        <span>{labels[1]}</span>
      </div>
    </div>
  );
}
