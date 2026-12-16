"use client";

import type * as React from "react";
import { useId, useRef } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface KnobProps {
  /** Controlled value. */
  value?: number;
  /** Initial value when uncontrolled. */
  defaultValue?: number;
  /** Called while turning. */
  onValueChange?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Label under the knob, also its accessible name. */
  label: string;
  /** Formats the value in the middle. */
  format?: (value: number) => string;
  /**
   * Diameter in pixels.
   * @default 96
   */
  size?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const SWEEP = 270;
const START = -135;

/**
 * A rotary control like the ones on synths and audio apps. Drag around it (or up and down),
 * scroll, or use the arrow keys, Page Up/Down, Home and End.
 */
export function Knob({ value, defaultValue = 0, onValueChange, min = 0, max = 100, step = 1, label, format = (v) => String(v), size = 96, className }: KnobProps) {
  const [v, setV] = useControllable({ value, defaultValue, onChange: onValueChange });
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; v: number } | null>(null);
  const id = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round((n - min) / step) * step + min));
  const set = (n: number) => {
    const c = Number(clamp(n).toFixed(6));
    if (c !== v) setV(c);
  };
  const t = (v - min) / (max - min || 1);
  const angle = START + t * SWEEP;
  const r = 40;
  const arc = (from: number, to: number) => {
    const p = (a: number) => [50 + r * Math.sin((a * Math.PI) / 180), 50 - r * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };

  const fromPointer = (e: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const a = (Math.atan2(e.clientX - (box.left + box.width / 2), -(e.clientY - (box.top + box.height / 2))) * 180) / Math.PI;
    if (a < START - 20 || a > START + SWEEP + 20) return;
    set(min + (Math.min(SWEEP, Math.max(0, a - START)) / SWEEP) * (max - min));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const big = Math.max(step, (max - min) / 10);
    const map: Record<string, number> = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: big, PageDown: -big };
    if (e.key in map) set(v + map[e.key]);
    else if (e.key === "Home") set(min);
    else if (e.key === "End") set(max);
    else return;
    e.preventDefault();
  };

  return (
    <div className={cn("inline-grid justify-items-center gap-2", className)}>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-labelledby={id}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={v}
        aria-valuetext={format(v)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, v };
          fromPointer(e);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          if (e.pointerType === "touch" || e.shiftKey) set(drag.current.v + ((drag.current.y - e.clientY) / 200) * (max - min));
          else fromPointer(e);
        }}
        onPointerUp={() => (drag.current = null)}
        onWheel={(e) => {
          if (document.activeElement !== e.currentTarget) return;
          set(v + (e.deltaY < 0 ? step : -step));
        }}
        className="relative cursor-grab touch-none select-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:cursor-grabbing"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <path d={arc(START, START + SWEEP)} fill="none" stroke="var(--muted)" strokeWidth="7" strokeLinecap="round" />
          {t > 0.001 && <path d={arc(START, angle)} fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" />}
        </svg>
        <div className="absolute inset-[22%] rounded-full border bg-gradient-to-b from-card to-muted shadow-md" style={{ transform: `rotate(${angle}deg)` }} aria-hidden>
          <span className="absolute left-1/2 top-[8%] h-[24%] w-[6%] -translate-x-1/2 rounded-full bg-foreground" />
        </div>
      </div>
      <div className="grid justify-items-center leading-tight">
        <span className="text-sm font-semibold tabular-nums">{format(v)}</span>
        <span id={id} className="text-xs text-muted-foreground">
          {label}
        </span>
      </div>
    </div>
  );
}
