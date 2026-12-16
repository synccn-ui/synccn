"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Check, Pencil, SkipForward, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReviewRisk = "low" | "medium" | "high";
export type ReviewDecision = "approve" | "reject" | "edit" | "skip";

export interface ReviewItem {
  id: string;
  agent: string;
  /** What it wants to do. */
  action: string;
  risk: ReviewRisk;
  /** The change itself: a diff, a message, arguments. */
  preview?: React.ReactNode;
}

export interface ReviewCenterProps {
  items: ReviewItem[];
  /** Called for every decision. Skipped items go to the back of the queue. */
  onDecide: (item: ReviewItem, decision: ReviewDecision) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const RISK_ORDER: Record<ReviewRisk, number> = { high: 0, medium: 1, low: 2 };
const RISK_TONE: Record<ReviewRisk, string> = { high: "bg-destructive/10 text-destructive", medium: "bg-warning/15 text-amber-700 dark:text-warning", low: "bg-success/10 text-success" };
const KEYS: { key: string; decision: ReviewDecision; label: string; icon: React.ElementType }[] = [
  { key: "a", decision: "approve", label: "Approve", icon: Check },
  { key: "e", decision: "edit", label: "Edit", icon: Pencil },
  { key: "r", decision: "reject", label: "Reject", icon: X },
  { key: "s", decision: "skip", label: "Skip", icon: SkipForward },
];

/**
 * A focused queue for reviewing agent actions one at a time, riskiest first. Single keys do
 * the work: A approve, E edit, R reject, S skip, so a long queue goes fast.
 */
export function ReviewCenter({ items, onDecide, className }: ReviewCenterProps) {
  const [queue, setQueue] = useState(() => [...items].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]));
  const [done, setDone] = useState(0);
  const [flash, setFlash] = useState<ReviewDecision | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const item = queue[0];

  const decide = (d: ReviewDecision) => {
    if (!item) return;
    onDecide(item, d);
    setFlash(d);
    setTimeout(() => setFlash(null), 250);
    setQueue((q) => (d === "skip" ? [...q.slice(1), q[0]] : q.slice(1)));
    if (d !== "skip") setDone((n) => n + 1);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable)) return;
      if (!root.current?.contains(el) && el !== document.body) return;
      const k = KEYS.find((x) => x.key === e.key.toLowerCase());
      if (k) (e.preventDefault(), decide(k.decision));
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  const total = done + queue.length;
  return (
    <div ref={root} tabIndex={-1} className={cn("grid w-full gap-3 outline-none", className)}>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span aria-live="polite">{queue.length ? `${done + 1} of ${total}` : `All ${total} reviewed`}</span>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
        </span>
      </div>
      {item ? (
        <div className="relative">
          {queue[1] && <div aria-hidden className="absolute inset-x-3 -bottom-2 h-full rounded-2xl border bg-card/60" />}
          <article
            key={item.id + queue.length}
            aria-label={`${item.agent}: ${item.action}`}
            className={cn("relative grid animate-in gap-3 rounded-2xl border bg-card p-4 shadow-md transition-colors", flash === "approve" && "border-success", flash === "reject" && "border-destructive")}
          >
            <header className="flex items-start gap-2">
              <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="text-xs text-muted-foreground">{item.agent}</p>
                <p className="font-medium leading-snug">{item.action}</p>
              </div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", RISK_TONE[item.risk])}>{item.risk[0].toUpperCase() + item.risk.slice(1)} risk</span>
            </header>
            {item.preview && <div className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed">{item.preview}</div>}
            <div className="grid grid-cols-4 gap-1.5">
              {KEYS.map((k) => (
                <button key={k.key} type="button" onClick={() => decide(k.decision)} className={cn("flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs font-medium transition-colors hover:bg-accent sm:flex-row sm:gap-1.5", k.decision === "approve" && "border-primary bg-primary text-primary-foreground hover:bg-primary/90")}>
                  <k.icon className="size-3.5" />
                  <span>{k.label}</span>
                  <kbd className={cn("hidden rounded border px-1 font-mono text-[10px] sm:inline", k.decision === "approve" ? "border-primary-foreground/30" : "text-muted-foreground")}>{k.key.toUpperCase()}</kbd>
                </button>
              ))}
            </div>
          </article>
        </div>
      ) : (
        <div className="grid place-items-center gap-1 rounded-2xl border border-dashed py-12 text-center">
          <Check className="size-6 text-success" />
          <p className="font-medium">Queue cleared</p>
          <p className="text-sm text-muted-foreground">Nothing else needs a review</p>
        </div>
      )}
    </div>
  );
}
