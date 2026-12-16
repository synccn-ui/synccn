"use client";

import type * as React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface SegmentedOption {
  value: string;
  label: string;
  icon?: React.ElementType;
  /** A small count next to the label. */
  count?: number;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  options: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** @default "md" */
  size?: "sm" | "md";
  /** Stretches to fill its container. */
  fullWidth?: boolean;
  /** Accessible name for the group. */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * An iOS-style switch between two to six options, with a thumb that slides to the choice.
 * Drag across it, click, or use the arrow keys. Options can have icons and counts.
 */
export function SegmentedControl({ options, value, defaultValue, onValueChange, size = "md", fullWidth, "aria-label": ariaLabel, className }: SegmentedControlProps) {
  const [v, setV] = useControllable({ value, defaultValue: defaultValue ?? options[0]?.value, onChange: onValueChange });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const i = options.findIndex((o) => o.value === v);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[i];
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    refs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [i, options.length]);

  const pickAt = (clientX: number) => {
    const n = refs.current.findIndex((el) => {
      const r = el?.getBoundingClientRect();
      return r && clientX >= r.left && clientX <= r.right;
    });
    if (n >= 0 && !options[n].disabled && options[n].value !== v) setV(options[n].value);
  };
  const move = (d: number) => {
    for (let n = i + d; n >= 0 && n < options.length; n += d)
      if (!options[n].disabled) {
        setV(options[n].value);
        refs.current[n]?.focus();
        return;
      }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") (e.preventDefault(), move(1));
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") (e.preventDefault(), move(-1));
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => dragging && pickAt(e.clientX)}
      onPointerUp={(e) => (setDragging(false), pickAt(e.clientX))}
      onPointerCancel={() => setDragging(false)}
      className={cn("relative inline-flex touch-none select-none items-center rounded-xl bg-muted p-1", fullWidth && "flex w-full", className)}
    >
      {thumb && <span aria-hidden className={cn("absolute top-1 bottom-1 rounded-lg bg-background shadow-sm ring-1 ring-black/5 transition-[transform,width] duration-300 ease-[cubic-bezier(.3,1.2,.5,1)] dark:ring-white/10", dragging && "scale-[0.97]")} style={{ width: thumb.w, transform: `translateX(${thumb.x - 4}px)`, left: 4 }} />}
      {options.map((o, n) => {
        const on = o.value === v;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[n] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            tabIndex={on ? 0 : -1}
            onClick={() => setV(o.value)}
            className={cn("relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-40", size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3.5 text-sm", fullWidth && "flex-1", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {o.icon && <o.icon className="size-3.5 shrink-0" />}
            {o.label}
            {o.count !== undefined && <span className={cn("rounded-full px-1.5 text-[10px] tabular-nums", on ? "bg-primary/10 text-primary" : "bg-foreground/5")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
