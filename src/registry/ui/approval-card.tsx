"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { Check, ShieldAlert, ShieldCheck, ShieldQuestion, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export type ApprovalRisk = "low" | "medium" | "high";

export interface ApprovalCardProps {
  /** Who is asking, e.g. "Deploy agent". */
  agent: string;
  /** What it wants to do, in plain words: "Run a database migration on production". */
  action: React.ReactNode;
  /** @default "medium" */
  risk?: ApprovalRisk;
  /** What will change: a diff, the command, arguments. */
  preview?: React.ReactNode;
  /** Seconds before it gives up and denies on its own. Pauses on hover and focus. */
  timeout?: number;
  onApprove: () => void;
  onDeny: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

const RISK: Record<ApprovalRisk, { label: string; icon: React.ElementType; tone: string; border: string }> = {
  low: { label: "Low risk", icon: ShieldCheck, tone: "bg-success/10 text-success", border: "" },
  medium: { label: "Medium risk", icon: ShieldQuestion, tone: "bg-warning/15 text-amber-700 dark:text-warning", border: "border-warning/50" },
  high: { label: "High risk", icon: ShieldAlert, tone: "bg-destructive/10 text-destructive", border: "border-destructive/50" },
};

/**
 * An agent asking permission before it acts: what it wants to do, how risky it is, a preview
 * of the change, and approve or deny. An optional countdown denies by itself if nobody answers.
 */
export function ApprovalCard({ agent, action, risk = "medium", preview, timeout, onApprove, onDeny, className }: ApprovalCardProps) {
  const [left, setLeft] = useState(timeout ?? 0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState<"approved" | "denied" | null>(null);
  const r = RISK[risk];

  useEffect(() => {
    if (!timeout || done || paused) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 0.1)), 100);
    return () => clearInterval(t);
  }, [timeout, done, paused]);
  useEffect(() => {
    if (timeout && left <= 0 && !done) {
      setDone("denied");
      onDeny();
    }
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const decide = (d: "approved" | "denied") => {
    setDone(d);
    (d === "approved" ? onApprove : onDeny)();
  };

  if (done)
    return (
      <div role="status" className={cn("flex animate-in items-center gap-2 rounded-xl border bg-card px-3.5 py-2.5 text-sm", className)}>
        {done === "approved" ? <Check className="size-4 text-success" /> : <X className="size-4 text-destructive" />}
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">{done === "approved" ? "Approved" : "Denied"}</span>
          <span className="text-muted-foreground"> · {action}</span>
        </span>
      </div>
    );

  return (
    <div
      role="alertdialog"
      aria-label={`${agent} needs approval`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      className={cn("relative grid w-full gap-3 overflow-hidden rounded-xl border bg-card p-4 shadow-sm", r.border, className)}
    >
      <div className="flex items-start gap-3">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", r.tone)}>
          <r.icon className="size-4" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="text-xs text-muted-foreground">
            {agent} wants to
          </p>
          <p className="text-sm font-medium leading-snug">{action}</p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", r.tone)}>{r.label}</span>
      </div>
      {preview && <div className="max-h-52 overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed">{preview}</div>}
      <div className="flex items-center gap-2">
        {timeout ? (
          <span className="mr-auto text-xs tabular-nums text-muted-foreground" aria-live="off">
            {paused ? "Paused" : `Denies in ${Math.ceil(left)}s`}
          </span>
        ) : (
          <span className="mr-auto" />
        )}
        <Button size="sm" variant="outline" onClick={() => decide("denied")}>
          Deny
        </Button>
        <Button size="sm" variant={risk === "high" ? "destructive" : "default"} onClick={() => decide("approved")}>
          Approve
        </Button>
      </div>
      {timeout ? <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary/60 transition-transform duration-100 ease-linear" style={{ transform: `scaleX(${left / timeout})` }} /> : null}
    </div>
  );
}
