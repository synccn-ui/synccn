"use client";

import type * as React from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";

export interface RadioCardOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ElementType;
  disabled?: boolean;
}

export interface RadioCardsProps {
  /** Cards to show. */
  options: RadioCardOption[];
  /** Controlled selection. */
  value?: string;
  /** Initial selection when uncontrolled. */
  defaultValue?: string;
  /** Called with the new selection. */
  onValueChange?: (value: string) => void;
  /** Columns from the sm breakpoint up. */
  columns?: 1 | 2 | 3;
  /** Accessible name for the group. */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Selectable cards for picking one option. Arrow keys move the selection,
 * as a native radio group does, so only the selected card is in the tab order.
 */
export function RadioCards({
  options,
  value,
  defaultValue = "",
  onValueChange,
  columns = 2,
  className,
  "aria-label": ariaLabel = "Options",
}: RadioCardsProps) {
  const [sel, setSel] = useControllable({ value, defaultValue, onChange: onValueChange });
  const root = useRef<HTMLDivElement>(null);

  const enabled = options.filter((o) => !o.disabled);
  const focusValue = (v: string) => {
    setSel(v);
    root.current?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(v)}"]`)?.focus();
  };

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || !enabled.length) return;
    e.preventDefault();
    const at = enabled.findIndex((o) => o.value === sel);
    const next = enabled[(at + step + enabled.length) % enabled.length];
    focusValue(next.value);
  };

  // Roving tabindex: the selected card, or the first available one, is the tab stop.
  const tabStop = enabled.some((o) => o.value === sel) ? sel : enabled[0]?.value;

  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKey}
      className={cn("grid gap-2.5", columns === 3 ? "sm:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : "", className)}
    >
      {options.map((o) => {
        const on = sel === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-value={o.value}
            tabIndex={o.disabled || o.value !== tabStop ? -1 : 0}
            disabled={o.disabled}
            onClick={() => setSel(o.value)}
            className={cn(
              "relative flex gap-3 rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow] hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
              on && "border-primary/70 bg-brand-soft shadow-[0_0_0_1px_var(--primary)] hover:bg-brand-soft"
            )}
          >
            {Icon && (
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg border bg-background transition-colors",
                  on && "border-primary/40"
                )}
              >
                <Icon className="size-4" />
              </span>
            )}
            <span className="grid min-w-0 flex-1 gap-0.5 pr-6">
              <span className="text-sm font-medium">{o.label}</span>
              {o.description && <span className="text-[13px] leading-snug text-muted-foreground">{o.description}</span>}
            </span>
            <span
              className={cn(
                "absolute right-3.5 top-3.5 grid size-[18px] place-items-center rounded-full border transition-colors",
                on ? "border-primary bg-primary" : "border-input"
              )}
            >
              <span className={cn("size-1.5 rounded-full bg-primary-foreground transition-transform", on ? "scale-100" : "scale-0")} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
