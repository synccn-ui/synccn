"use client";

import type * as React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useClickOutside, useEscape } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface FloatingPanelProps {
  /** What the button says. */
  trigger: React.ReactNode;
  /** Panel heading. */
  title?: string;
  /** Panel content. A function gets a close() callback. */
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  /**
   * Panel width in pixels.
   * @default 320
   */
  width?: number;
  /** Extra classes for the trigger. */
  className?: string;
}

/**
 * A button that morphs into a panel in place, growing from its own shape instead of popping
 * a separate box. Use it for quick notes, feedback, filters or a color picker.
 */
export function FloatingPanel({ trigger, title, children, width = 320, className }: FloatingPanelProps) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"closed" | "grow" | "open" | "shrink">("closed");
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState({ w: 0, h: 0 });
  const [to, setTo] = useState({ w: width, h: 0 });

  const close = () => {
    if (!open) return;
    setPhase("shrink");
    setTimeout(() => {
      setOpen(false);
      setPhase("closed");
      btn.current?.focus();
    }, 260);
  };
  useClickOutside(panel, close, phase === "open");
  useEscape(close, phase === "open");

  useLayoutEffect(() => {
    if (!open || phase !== "grow") return;
    setTo({ w: Math.min(width, window.innerWidth - 24), h: inner.current?.scrollHeight ?? 200 });
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setPhase("open")));
    return () => cancelAnimationFrame(id);
  }, [open, phase, width]);

  useEffect(() => {
    if (phase !== "open") return;
    panel.current?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])")?.focus();
    const ro = new ResizeObserver(() => inner.current && setTo((t) => ({ ...t, h: inner.current!.scrollHeight })));
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, [phase]);

  const big = phase === "open";
  return (
    <div className="relative inline-block">
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          const r = btn.current!.getBoundingClientRect();
          setFrom({ w: r.width, h: r.height });
          setOpen(true);
          setPhase("grow");
        }}
        className={cn("inline-flex h-10 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent [&_svg]:size-4", open && "invisible", className)}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label={title}
          className="absolute left-0 top-0 z-50 overflow-hidden border bg-popover text-popover-foreground shadow-2xl transition-[width,height,border-radius,box-shadow] duration-[260ms] ease-[cubic-bezier(.3,1.1,.4,1)]"
          style={{ width: big ? to.w : from.w, height: big ? to.h : from.h, borderRadius: big ? 16 : 12 }}
        >
          <div className={cn("absolute inset-x-0 top-0 grid h-10 place-items-center text-sm font-medium transition-opacity duration-150", big ? "opacity-0" : "opacity-100")} aria-hidden>
            <span className="inline-flex items-center gap-2 [&_svg]:size-4">{trigger}</span>
          </div>
          <div ref={inner} className={cn("grid gap-3 p-4 transition-opacity duration-200", big ? "opacity-100 delay-100" : "opacity-0")} style={{ width: to.w }}>
            {title && <p className="text-sm font-semibold">{title}</p>}
            {typeof children === "function" ? children(close) : children}
          </div>
        </div>
      )}
    </div>
  );
}
