"use client";

import type * as React from "react";
import { useState } from "react";
import { Bot, Check, CircleDashed, ExternalLink, Hand, Loader2, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type InboxTaskStatus = "needs-you" | "running" | "queued" | "done" | "failed";

export interface InboxTask {
  id: string;
  title: string;
  agent: string;
  status: InboxTaskStatus;
  /** Already formatted, e.g. "5m ago". */
  time?: string;
  /** 0 to 1 while running. */
  progress?: number;
  /** One line under the title: the question, the error or the result. */
  detail?: string;
}

export interface AgentInboxProps {
  tasks: InboxTask[];
  onApprove?: (task: InboxTask) => void;
  onReject?: (task: InboxTask) => void;
  onRetry?: (task: InboxTask) => void;
  onOpen?: (task: InboxTask) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const STATUS: Record<InboxTaskStatus, { label: string; icon: React.ElementType; tone: string }> = {
  "needs-you": { label: "Needs you", icon: Hand, tone: "text-amber-600 dark:text-warning" },
  running: { label: "Running", icon: Loader2, tone: "text-primary" },
  queued: { label: "Queued", icon: CircleDashed, tone: "text-muted-foreground" },
  done: { label: "Done", icon: Check, tone: "text-success" },
  failed: { label: "Failed", icon: X, tone: "text-destructive" },
};
const TABS: { id: "all" | InboxTaskStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs-you", label: "Needs you" },
  { id: "running", label: "Running" },
  { id: "done", label: "Done" },
  { id: "failed", label: "Failed" },
];

/**
 * Every background agent task in one list: filter by status, see live progress, and approve,
 * reject, retry or open each one without leaving the page.
 */
export function AgentInbox({ tasks, onApprove, onReject, onRetry, onOpen, className }: AgentInboxProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const count = (id: (typeof TABS)[number]["id"]) => (id === "all" ? tasks.length : tasks.filter((t) => t.status === id || (id === "running" && t.status === "queued")).length);
  const order: InboxTaskStatus[] = ["needs-you", "failed", "running", "queued", "done"];
  const shown = tasks.filter((t) => tab === "all" || t.status === tab || (tab === "running" && t.status === "queued")).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const act = "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors hover:bg-accent [&_svg]:size-3";

  return (
    <section aria-label="Agent tasks" className={cn("w-full overflow-hidden rounded-2xl border bg-card", className)}>
      <div role="tablist" aria-label="Filter tasks" className="flex gap-1 overflow-x-auto border-b px-2 py-2 scrollbar-none">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors", tab === t.id ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>
            {t.label}
            <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", t.id === "needs-you" && count(t.id) ? "bg-warning/20 text-amber-700 dark:text-warning" : "bg-muted text-muted-foreground")}>{count(t.id)}</span>
          </button>
        ))}
      </div>
      <ul className="divide-y">
        {shown.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing here</li>}
        {shown.map((t) => {
          const s = STATUS[t.status];
          return (
            <li key={t.id} className={cn("flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap", t.status === "needs-you" && "bg-warning/5")}>
              <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-muted", s.tone)} aria-label={s.label} role="img">
                <s.icon className={cn("size-3.5", t.status === "running" && "animate-spin")} />
              </span>
              <div className="grid min-w-0 flex-1 basis-[calc(100%-2.5rem)] gap-1 sm:basis-auto">
                <p className="text-sm font-medium leading-snug">{t.title}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Bot className="size-3" /> {t.agent}
                  {t.time && <> · {t.time}</>}
                </p>
                {t.detail && <p className={cn("text-[13px]", t.status === "failed" ? "text-destructive" : "text-muted-foreground")}>{t.detail}</p>}
                {t.status === "running" && t.progress !== undefined && (
                  <span className="mt-1 h-1 w-full max-w-60 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(t.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.title} progress`}>
                    <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${t.progress * 100}%` }} />
                  </span>
                )}
              </div>
              <div className="ml-10 flex shrink-0 flex-wrap gap-1 sm:ml-0 sm:justify-end">
                {t.status === "needs-you" && (
                  <>
                    {onReject && (
                      <button type="button" className={act} onClick={() => onReject(t)}>
                        <X /> Reject
                      </button>
                    )}
                    {onApprove && (
                      <button type="button" className={cn(act, "border-primary bg-primary text-primary-foreground hover:bg-primary/90")} onClick={() => onApprove(t)}>
                        <Check /> Approve
                      </button>
                    )}
                  </>
                )}
                {t.status === "failed" && onRetry && (
                  <button type="button" className={act} onClick={() => onRetry(t)}>
                    <RotateCcw /> Retry
                  </button>
                )}
                {onOpen && (
                  <button type="button" className={cn(act, "px-1.5")} aria-label={`Open ${t.title}`} onClick={() => onOpen(t)}>
                    <ExternalLink />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
