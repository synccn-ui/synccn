"use client";

import type * as React from "react";
import { useState } from "react";
import { Check, ChevronDown, Lightbulb, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface RecommendationOption {
  id: string;
  title: string;
  detail?: string;
  /** How sure the model is, from 0 to 1. */
  confidence: number;
}

export interface SmartRecommendationProps {
  /** What it's about, e.g. "Instance size for the API". */
  subject: string;
  /** The best option first, then the alternatives. */
  options: RecommendationOption[];
  /** Why the top pick, in a sentence or two. */
  reason?: React.ReactNode;
  /** Called when an option is accepted; return a function to undo it. */
  onAccept: (option: RecommendationOption) => void | (() => void);
  onDismiss?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

const level = (c: number) => (c >= 0.8 ? { label: "High confidence", bars: 3, tone: "bg-success" } : c >= 0.55 ? { label: "Medium confidence", bars: 2, tone: "bg-warning" } : { label: "Low confidence", bars: 1, tone: "bg-destructive" });

function Confidence({ value }: { value: number }) {
  const l = level(value);
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground" title={`${Math.round(value * 100)}%`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((b) => (
          <span key={b} className={cn("w-1 rounded-sm", b <= l.bars ? l.tone : "bg-muted")} style={{ height: 4 + b * 3 }} />
        ))}
      </span>
      {l.label}
    </span>
  );
}

/**
 * A suggestion from the model with how confident it is, why, the alternatives it considered,
 * and accept with undo, so people stay in charge of the decision.
 */
export function SmartRecommendation({ subject, options, reason, onAccept, onDismiss, className }: SmartRecommendationProps) {
  const [showAlts, setShowAlts] = useState(false);
  const [accepted, setAccepted] = useState<{ o: RecommendationOption; undo?: () => void } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [top, ...alts] = options;
  if (!top || dismissed) return null;

  const accept = (o: RecommendationOption) => {
    const undo = onAccept(o);
    setAccepted({ o, undo: typeof undo === "function" ? undo : undefined });
  };

  if (accepted)
    return (
      <div role="status" className={cn("flex animate-in items-center gap-2.5 rounded-xl border bg-card px-4 py-3 text-sm", className)}>
        <Check className="size-4 shrink-0 text-success" />
        <span className="min-w-0 flex-1 truncate">
          Applied <span className="font-medium">{accepted.o.title}</span>
        </span>
        {accepted.undo && (
          <Button size="sm" variant="ghost" className="h-7" onClick={() => (accepted.undo?.(), setAccepted(null))}>
            Undo
          </Button>
        )}
      </div>
    );

  return (
    <div className={cn("grid w-full gap-3 rounded-xl border bg-card p-4 shadow-sm", className)}>
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-400/15 text-amber-600 dark:text-amber-400">
          <Lightbulb className="size-4" />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="text-xs text-muted-foreground">Suggestion · {subject}</p>
          <p className="font-medium leading-snug">{top.title}</p>
          {top.detail && <p className="text-[13px] text-muted-foreground">{top.detail}</p>}
          <Confidence value={top.confidence} />
        </div>
        {onDismiss && (
          <button type="button" aria-label="Dismiss suggestion" onClick={() => (setDismissed(true), onDismiss())} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
            <X className="size-4" />
          </button>
        )}
      </div>
      {reason && <p className="rounded-lg bg-muted/50 px-3 py-2 text-[13px] leading-relaxed">{reason}</p>}
      {alts.length > 0 && (
        <div>
          <button type="button" aria-expanded={showAlts} onClick={() => setShowAlts((s) => !s)} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ChevronDown className={cn("size-3.5 transition-transform", showAlts && "rotate-180")} />
            {alts.length} alternative{alts.length > 1 ? "s" : ""}
          </button>
          {showAlts && (
            <ul className="mt-2 grid animate-in gap-1.5">
              {alts.map((o) => (
                <li key={o.id} className="flex items-center gap-3 rounded-lg border p-2.5">
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <p className="text-sm font-medium">{o.title}</p>
                    {o.detail && <p className="text-xs text-muted-foreground">{o.detail}</p>}
                    <Confidence value={o.confidence} />
                  </div>
                  <Button size="sm" variant="outline" onClick={() => accept(o)}>
                    Use this
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="flex justify-end">
        <Button size="sm" onClick={() => accept(top)}>
          <Check /> Apply
        </Button>
      </div>
    </div>
  );
}
