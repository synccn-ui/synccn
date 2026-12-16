"use client";

import type * as React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface OrgNode {
  id: string;
  /** Role or name shown in bold. */
  title: string;
  /** Second line, e.g. team or location. */
  subtitle?: string;
  /** Avatar, logo or icon. */
  avatar?: React.ReactNode;
  /** Highlights the node, e.g. open roles or the current user. */
  tone?: "default" | "highlight" | "muted";
  children?: OrgNode[];
}

export interface OrgChartProps {
  root: OrgNode;
  /** Called when a card is clicked. */
  onSelect?: (node: OrgNode) => void;
  /** Ids that start collapsed. */
  defaultCollapsed?: string[];
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A top-down org chart with connector lines, for teams, reporting lines or any hierarchy.
 * Branches collapse, and wide charts scroll sideways.
 */
export function OrgChart({ root, onSelect, defaultCollapsed = [], className }: OrgChartProps) {
  const [closed, setClosed] = useState(() => new Set(defaultCollapsed));
  const count = (n: OrgNode): number => (n.children ?? []).reduce((a, c) => a + 1 + count(c), 0);

  const node = (n: OrgNode): React.ReactNode => {
    const kids = n.children ?? [];
    const open = !closed.has(n.id);
    return (
      <li key={n.id}>
        <div className="relative inline-grid">
          <button
            type="button"
            onClick={() => onSelect?.(n)}
            className={cn(
              "flex min-w-40 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left shadow-xs transition-colors hover:bg-accent/50",
              n.tone === "highlight" && "border-primary/50 bg-primary/5",
              n.tone === "muted" && "border-dashed text-muted-foreground"
            )}
          >
            {n.avatar && <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-semibold">{n.avatar}</span>}
            <span className="grid leading-tight">
              <span className="text-sm font-medium">{n.title}</span>
              {n.subtitle && <span className="text-xs text-muted-foreground">{n.subtitle}</span>}
            </span>
          </button>
          {kids.length > 0 && (
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? `Collapse ${n.title}'s team` : `Show ${n.title}'s team (${count(n)})`}
              onClick={() =>
                setClosed((s) => {
                  const x = new Set(s);
                  x.has(n.id) ? x.delete(n.id) : x.add(n.id);
                  return x;
                })
              }
              className="absolute -bottom-3 left-1/2 z-10 inline-flex h-6 -translate-x-1/2 items-center gap-0.5 rounded-full border bg-background px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground shadow-xs hover:text-foreground"
            >
              {open ? <ChevronUp className="size-3" /> : <>{count(n)}<ChevronDown className="size-3" /></>}
            </button>
          )}
        </div>
        {kids.length > 0 && open && <ul>{kids.map(node)}</ul>}
      </li>
    );
  };

  const scroller = useRef<HTMLDivElement>(null);
  // Start centred on the root when the tree is wider than its box.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);

  return (
    <div ref={scroller} className={cn("w-full overflow-x-auto pb-4", className)}>
      <style>{`.oc ul{display:flex;justify-content:center;padding-top:28px;position:relative}.oc li{position:relative;padding:28px 10px 0;text-align:center;list-style:none}.oc li::before,.oc li::after{content:"";position:absolute;top:0;right:50%;width:50%;height:28px;border-top:1px solid var(--border)}.oc li::after{right:auto;left:50%;border-left:1px solid var(--border)}.oc li:only-child::before,.oc li:only-child::after{display:none}.oc li:only-child{padding-top:0}.oc li:first-child::before,.oc li:last-child::after{border:0 none}.oc li:last-child::before{border-right:1px solid var(--border);border-top-right-radius:10px}.oc li:first-child::after{border-top-left-radius:10px}.oc ul ul::before{content:"";position:absolute;top:0;left:50%;height:28px;border-left:1px solid var(--border)}.oc>ul{padding-top:0}.oc>ul>li{padding-top:0}.oc>ul>li::before,.oc>ul>li::after{display:none}`}</style>
      <div className="oc mx-auto w-max min-w-full">
        <ul>{node(root)}</ul>
      </div>
    </div>
  );
}
