"use client";

import type * as React from "react";
import { useState } from "react";
import { AlertCircle, CheckCircle2, ChevronDown, Hand, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AwayItem {
  id: string;
  title: string;
  /** e.g. "Research agent · 2h ago" */
  meta?: string;
  /** A button for this item, e.g. Review. */
  action?: { label: string; onClick: () => void };
}

export interface AwaySummaryProps {
  /** e.g. "Since 9:00 AM" or "While you were away". */
  title?: string;
  needsYou?: AwayItem[];
  failed?: AwayItem[];
  finished?: AwayItem[];
  onDismiss?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

function Group({ label, icon: Icon, tone, items, open: start }: { label: string; icon: React.ElementType; tone: string; items: AwayItem[]; open: boolean }) {
  const [open, setOpen] = useState(start);
  if (!items.length) return null;
  return (
    <div className="grid">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-accent/50">
        <Icon className={cn("size-4", tone)} />
        <span className="font-medium">{label}</span>
        <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{items.length}</span>
        <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="ml-3 grid animate-in gap-0.5 border-l pl-3">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-2 py-1.5">
              <div className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate text-sm">{it.title}</span>
                {it.meta && <span className="truncate text-xs text-muted-foreground">{it.meta}</span>}
              </div>
              {it.action && (
                <button type="button" onClick={it.action.onClick} className="h-7 shrink-0 rounded-md border px-2.5 text-xs font-medium hover:bg-accent">
                  {it.action.label}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * A "while you were away" card for when people come back to a thread or dashboard: what needs
 * them first, what failed, then what finished, each with its own action.
 */
export function AwaySummary({ title = "While you were away", needsYou = [], failed = [], finished = [], onDismiss, className }: AwaySummaryProps) {
  const total = needsYou.length + failed.length + finished.length;
  return (
    <section aria-label={title} className={cn("grid w-full gap-2 rounded-2xl border bg-card p-4 shadow-sm", className)}>
      <header className="flex items-center gap-2">
        <div className="grid">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">
            {total} update{total === 1 ? "" : "s"}
            {needsYou.length ? ` · ${needsYou.length} need${needsYou.length === 1 ? "s" : ""} you` : ""}
          </p>
        </div>
        {onDismiss && (
          <button type="button" aria-label="Dismiss" onClick={onDismiss} className="ml-auto grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
            <X className="size-4" />
          </button>
        )}
      </header>
      <Group label="Needs you" icon={Hand} tone="text-primary" items={needsYou} open />
      <Group label="Failed" icon={AlertCircle} tone="text-destructive" items={failed} open />
      <Group label="Finished" icon={CheckCircle2} tone="text-success" items={finished} open={false} />
    </section>
  );
}
