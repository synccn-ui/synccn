"use client";

import type * as React from "react";
import { useState } from "react";
import { Bot, Check, ChevronRight, CircleDashed, Hand, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AgentNodeStatus = "running" | "waiting" | "done" | "failed" | "queued";

export interface AgentNode {
  id: string;
  name: string;
  /** What it's doing or did. */
  task?: string;
  status: AgentNodeStatus;
  /** Spend in dollars. Parent totals include children. */
  cost?: number;
  /** Seconds taken. */
  seconds?: number;
  children?: AgentNode[];
}

export interface AgentTreeProps {
  root: AgentNode;
  /** Called when a node is clicked. */
  onSelect?: (node: AgentNode) => void;
  /** The selected node id. */
  selected?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const ICON: Record<AgentNodeStatus, { icon: React.ElementType; tone: string; label: string }> = {
  running: { icon: Loader2, tone: "text-primary", label: "Running" },
  waiting: { icon: Hand, tone: "text-amber-600 dark:text-warning", label: "Needs you" },
  done: { icon: Check, tone: "text-success", label: "Done" },
  failed: { icon: X, tone: "text-destructive", label: "Failed" },
  queued: { icon: CircleDashed, tone: "text-muted-foreground", label: "Queued" },
};
const total = (n: AgentNode): { cost: number; seconds: number; count: number } =>
  (n.children ?? []).reduce((a, c) => {
    const t = total(c);
    return { cost: a.cost + t.cost, seconds: Math.max(a.seconds, t.seconds), count: a.count + t.count };
  }, { cost: n.cost ?? 0, seconds: n.seconds ?? 0, count: 1 });
const fmtTime = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`);

/**
 * An orchestrator and the sub-agents it started, as a collapsible tree with live status,
 * cost and time on every branch (parents include their children).
 */
export function AgentTree({ root, onSelect, selected, className }: AgentTreeProps) {
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setClosed((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const row = (n: AgentNode, depth: number): React.ReactNode => {
    const s = ICON[n.status];
    const kids = n.children ?? [];
    const open = !closed.has(n.id);
    const t = total(n);
    return (
      <li key={n.id} role="treeitem" aria-expanded={kids.length ? open : undefined} aria-selected={selected === n.id} aria-label={`${n.name}, ${s.label}`}>
        <div className={cn("group flex items-center gap-1.5 rounded-lg py-1.5 pr-2 text-sm transition-colors hover:bg-accent/60", selected === n.id && "bg-accent")} style={{ paddingLeft: depth * 20 + 4 }}>
          <button type="button" tabIndex={kids.length ? 0 : -1} aria-label={open ? "Collapse" : "Expand"} onClick={() => toggle(n.id)} className={cn("grid size-5 shrink-0 place-items-center rounded text-muted-foreground", !kids.length && "invisible")}>
            <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
          </button>
          <button type="button" onClick={() => onSelect?.(n)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", depth === 0 ? "bg-primary text-primary-foreground" : "bg-muted")}>
              <Bot className="size-3.5" />
            </span>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="flex items-center gap-1.5 truncate font-medium">
                {n.name}
                <s.icon className={cn("size-3 shrink-0", s.tone, n.status === "running" && "animate-spin")} aria-hidden />
                {kids.length > 0 && !open && <span className="text-[11px] font-normal text-muted-foreground">+{t.count - 1}</span>}
              </span>
              {n.task && <span className="truncate text-xs text-muted-foreground">{n.task}</span>}
            </span>
          </button>
          <span className="hidden shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:block">{t.seconds ? fmtTime(t.seconds) : ""}</span>
          <span className="w-14 shrink-0 text-right text-xs font-medium tabular-nums">{t.cost ? `$${t.cost.toFixed(2)}` : ""}</span>
        </div>
        {kids.length > 0 && open && (
          <ul role="group" className="bg-no-repeat" style={{ backgroundImage: "linear-gradient(var(--border), var(--border))", backgroundSize: "1px calc(100% - 14px)", backgroundPosition: `${depth * 20 + 14}px 0` }}>
            {kids.map((c) => row(c, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const t = total(root);
  return (
    <div className={cn("grid w-full gap-1 rounded-2xl border bg-card p-2", className)}>
      <div className="flex items-center justify-between px-2 pb-1 pt-1 text-xs text-muted-foreground">
        <span>{t.count} agents</span>
        <span className="tabular-nums">
          {fmtTime(t.seconds)} · <span className="font-medium text-foreground">${t.cost.toFixed(2)}</span> total
        </span>
      </div>
      <ul role="tree" aria-label="Agents">{row(root, 0)}</ul>
    </div>
  );
}
