"use client";

import type * as React from "react";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/registry/ui/checkbox";

export interface CheckboxTreeNode {
  id: string;
  label: string;
  /** Small text after the label, e.g. a count. */
  meta?: string;
  children?: CheckboxTreeNode[];
}

export interface CheckboxTreeProps {
  nodes: CheckboxTreeNode[];
  /** Controlled checked leaf ids. */
  value?: string[];
  /** Initial checked leaf ids. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Branch ids open at first. Defaults to all top-level branches. */
  defaultExpanded?: string[];
  /** Extra classes for the root element. */
  className?: string;
}

const leaves = (n: CheckboxTreeNode): string[] => (n.children?.length ? n.children.flatMap(leaves) : [n.id]);

/**
 * Nested checkboxes where ticking a parent ticks everything under it and a partly ticked
 * branch shows a dash. For permissions, file selection and grouped filters.
 */
export function CheckboxTree({ nodes, value, defaultValue = [], onValueChange, defaultExpanded, className }: CheckboxTreeProps) {
  const [checked, setChecked] = useControllable({ value, defaultValue, onChange: onValueChange });
  const [open, setOpen] = useState<Set<string>>(() => new Set(defaultExpanded ?? nodes.filter((n) => n.children?.length).map((n) => n.id)));
  const set = new Set(checked);

  const state = (n: CheckboxTreeNode): boolean | "indeterminate" => {
    const ls = leaves(n);
    const on = ls.filter((l) => set.has(l)).length;
    return on === 0 ? false : on === ls.length ? true : "indeterminate";
  };
  const toggle = (n: CheckboxTreeNode) => {
    const ls = leaves(n);
    const next = new Set(set);
    if (state(n) === true) ls.forEach((l) => next.delete(l));
    else ls.forEach((l) => next.add(l));
    setChecked([...next]);
  };

  const render = (list: CheckboxTreeNode[], depth: number): React.ReactNode => (
    <ul role={depth ? "group" : "tree"} className="grid">
      {list.map((n) => {
        const kids = n.children ?? [];
        const isOpen = open.has(n.id);
        return (
          <li key={n.id} role="treeitem" aria-expanded={kids.length ? isOpen : undefined} aria-selected={state(n) === true}>
            <div className="flex items-center gap-1 rounded-md py-1 pr-2 hover:bg-accent/50" style={{ paddingLeft: depth * 22 + 2 }}>
              <button
                type="button"
                tabIndex={kids.length ? 0 : -1}
                aria-label={isOpen ? `Collapse ${n.label}` : `Expand ${n.label}`}
                onClick={() =>
                  setOpen((s) => {
                    const x = new Set(s);
                    x.has(n.id) ? x.delete(n.id) : x.add(n.id);
                    return x;
                  })
                }
                className={cn("grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground", !kids.length && "invisible")}
              >
                <ChevronRight className={cn("size-3.5 transition-transform", isOpen && "rotate-90")} />
              </button>
              <Checkbox checked={state(n)} onCheckedChange={() => toggle(n)} label={n.label} />
              {n.meta && <span className="ml-auto pl-3 text-xs tabular-nums text-muted-foreground">{n.meta}</span>}
            </div>
            {kids.length > 0 && isOpen && render(kids, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return <div className={cn("w-full", className)}>{render(nodes, 0)}</div>;
}
