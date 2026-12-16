"use client";

import type * as React from "react";
import { useRef } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface ExpandableTab {
  id: string;
  label: string;
  icon: React.ElementType;
}

export interface ExpandableTabsProps {
  tabs: (ExpandableTab | { type: "separator" })[];
  /** Controlled selected tab id. */
  value?: string | null;
  /** Initial tab when uncontrolled. */
  defaultValue?: string | null;
  /** Called with the selected tab id. */
  onValueChange?: (id: string | null) => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Icon-only tabs where the selected one opens up to show its label, saving room in toolbars
 * and mobile headers. Arrow keys move between tabs.
 */
export function ExpandableTabs({ tabs, value, defaultValue = null, onValueChange, className }: ExpandableTabsProps) {
  const [sel, setSel] = useControllable<string | null>({ value, defaultValue, onChange: onValueChange });
  const root = useRef<HTMLDivElement>(null);
  const items = tabs.filter((t): t is ExpandableTab => !("type" in t));

  return (
    <div
      ref={root}
      role="tablist"
      onKeyDown={(e) => {
        const dir = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
        if (!dir) return;
        e.preventDefault();
        const i = Math.max(0, items.findIndex((t) => t.id === sel));
        const next = items[(i + dir + items.length) % items.length];
        setSel(next.id);
        root.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
      }}
      className={cn("inline-flex items-center gap-1 rounded-2xl border bg-background p-1 shadow-sm", className)}
    >
      {tabs.map((t, i) => {
        if ("type" in t) return <span key={`s${i}`} aria-hidden className="mx-1 h-6 w-px bg-border" />;
        const on = sel === t.id;
        return (
          <button
            key={t.id}
            data-id={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={t.label}
            tabIndex={on || (!sel && t === items[0]) ? 0 : -1}
            onClick={() => setSel(on ? null : t.id)}
            className={cn("flex h-9 items-center rounded-xl px-2.5 text-sm font-medium transition-colors duration-300", on ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
          >
            <t.icon className="size-4 shrink-0" aria-hidden />
            <span className={cn("grid transition-[grid-template-columns,opacity,margin] duration-300 ease-[cubic-bezier(.3,1.1,.4,1)]", on ? "ml-2 grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0")} aria-hidden>
              <span className="overflow-hidden whitespace-nowrap">{t.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
