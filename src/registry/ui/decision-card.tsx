"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DecisionOption {
  id: string;
  label: string;
  /** What happens if picked. */
  detail?: string;
  /** Marks the agent's own recommendation. */
  recommended?: boolean;
}

export interface DecisionCardProps {
  /** The agent's question. */
  question: React.ReactNode;
  /** Why it's asking, or what it found. */
  context?: React.ReactNode;
  options: DecisionOption[];
  /** Called with the picked option, or with free text when "Something else" is used. */
  onAnswer: (answer: { option?: DecisionOption; text?: string }) => void;
  /**
   * Lets people type their own answer.
   * @default true
   */
  allowCustom?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * When an agent needs a call from you: its question, numbered options with its
 * recommendation marked, and a box for your own answer. Number keys pick an option.
 */
export function DecisionCard({ question, context, options, onAnswer, allowCustom = true, className }: DecisionCardProps) {
  const [text, setText] = useState("");
  const [answered, setAnswered] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const pick = (o: DecisionOption) => {
    setAnswered(o.label);
    onAnswer({ option: o });
  };
  useEffect(() => {
    if (answered) return;
    const on = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (!root.current?.contains(el) && el !== document.body) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) pick(options[n - 1]);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (answered)
    return (
      <div role="status" className={cn("rounded-xl border bg-card px-4 py-3 text-sm", className)}>
        <span className="text-muted-foreground">You chose </span>
        <span className="font-medium">{answered}</span>
      </div>
    );

  return (
    <div ref={root} role="group" aria-label="The agent needs a decision" className={cn("grid w-full gap-3 rounded-xl border bg-card p-4 shadow-sm", className)}>
      <div className="grid gap-1">
        <p className="font-medium leading-snug">{question}</p>
        {context && <p className="text-[13px] leading-relaxed text-muted-foreground">{context}</p>}
      </div>
      <ol className="grid gap-1.5">
        {options.map((o, i) => (
          <li key={o.id}>
            <button type="button" onClick={() => pick(o)} className={cn("group flex w-full items-start gap-3 rounded-lg border p-2.5 text-left transition-colors hover:bg-accent", o.recommended && "border-primary/40 bg-primary/5")}>
              <kbd className="grid size-6 shrink-0 place-items-center rounded-md border bg-background font-mono text-xs text-muted-foreground group-hover:text-foreground">{i + 1}</kbd>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {o.label}
                  {o.recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      <Sparkles className="size-2.5" /> Recommended
                    </span>
                  )}
                </span>
                {o.detail && <span className="text-xs leading-relaxed text-muted-foreground">{o.detail}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
      {allowCustom && (
        <form
          className="flex items-center gap-2 rounded-lg border bg-background pl-3 pr-1 focus-within:ring-3 focus-within:ring-ring/20"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            setAnswered(text.trim());
            onAnswer({ text: text.trim() });
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Something else…" aria-label="Your own answer" className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          <button type="submit" disabled={!text.trim()} aria-label="Send answer" className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground disabled:opacity-30">
            <ArrowUp className="size-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}
