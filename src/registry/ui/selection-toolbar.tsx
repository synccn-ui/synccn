"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface SelectionAction {
  label: string;
  icon?: React.ElementType;
  /** Runs with the selected text. */
  onSelect: (text: string) => void;
}

export interface SelectionToolbarProps {
  /** The text people can select. */
  children: React.ReactNode;
  actions: SelectionAction[];
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A small toolbar that pops up above selected text, like Medium's or Notion's: quote, comment,
 * ask AI, copy, share. Works with mouse, touch and keyboard selection.
 */
export function SelectionToolbar({ children, actions, className }: SelectionToolbarProps) {
  const root = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const on = () => {
      const s = document.getSelection();
      const el = root.current;
      if (!s || !el || s.isCollapsed || !s.rangeCount) return setSel(null);
      const range = s.getRangeAt(0);
      if (!el.contains(range.commonAncestorContainer)) return setSel(null);
      const text = s.toString().trim();
      if (!text) return setSel(null);
      const r = range.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      setSel({ text, x: r.left + r.width / 2 - box.left, y: r.top - box.top });
    };
    document.addEventListener("selectionchange", on);
    return () => document.removeEventListener("selectionchange", on);
  }, []);

  return (
    <div ref={root} className={cn("relative", className)}>
      {children}
      {sel && (
        <div
          role="toolbar"
          aria-label="Selection actions"
          className="absolute z-40 flex w-max -translate-x-1/2 whitespace-nowrap -translate-y-full animate-in items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-xl"
          style={{ left: Math.max(60, sel.x), top: sel.y - 8 }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => {
                a.onSelect(sel.text);
                document.getSelection()?.removeAllRanges();
                setSel(null);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-accent [&_svg]:size-3.5"
            >
              {a.icon && <a.icon />}
              {a.label}
            </button>
          ))}
          <span aria-hidden className="absolute left-1/2 top-full size-2 -translate-x-1/2 -translate-y-1 rotate-45 border-b border-r bg-popover" />
        </div>
      )}
    </div>
  );
}
