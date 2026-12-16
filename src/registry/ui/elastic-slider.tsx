"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface ElasticSliderProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Icon or text at the low end. */
  startIcon?: React.ReactNode;
  /** Icon or text at the high end. */
  endIcon?: React.ReactNode;
  "aria-label": string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A slider that stretches like a rubber band when you drag past either end, then snaps back,
 * with the end icons nudged along. Feels like the volume slider in iOS.
 */
export function ElasticSlider({ value, defaultValue = 50, onValueChange, min = 0, max = 100, step = 1, startIcon, endIcon, "aria-label": ariaLabel, className }: ElasticSliderProps) {
  const [v, setV] = useControllable({ value, defaultValue, onChange: onValueChange });
  const track = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(0);
  const [drag, setDrag] = useState(false);
  const t = (v - min) / (max - min || 1);

  const fromX = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    const raw = (x - r.left) / r.width;
    const clamped = Math.min(1, Math.max(0, raw));
    const extra = (raw - clamped) * r.width;
    setOver(Math.sign(extra) * Math.min(28, Math.sqrt(Math.abs(extra)) * 3.2));
    setV(Math.round((min + clamped * (max - min)) / step) * step);
  };

  return (
    <div className={cn("flex w-full max-w-sm items-center gap-3 select-none", className)}>
      {startIcon && (
        <span className="shrink-0 text-muted-foreground transition-transform duration-300" style={{ transform: `translateX(${Math.min(0, over) * 0.6}px) scale(${over < 0 ? 1.15 : 1})` }} aria-hidden>
          {startIcon}
        </span>
      )}
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={v}
        onKeyDown={(e) => {
          const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key];
          if (e.key === "Home") setV(min);
          else if (e.key === "End") setV(max);
          else if (d !== undefined) setV(Math.min(max, Math.max(min, v + d)));
          else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(true);
          fromX(e.clientX);
        }}
        onPointerMove={(e) => drag && fromX(e.clientX)}
        onPointerUp={() => (setDrag(false), setOver(0))}
        onPointerCancel={() => (setDrag(false), setOver(0))}
        className="group relative flex h-8 flex-1 cursor-pointer touch-none items-center outline-none"
      >
        <div
          className={cn("relative w-full overflow-hidden rounded-full bg-muted transition-[height,transform] group-focus-visible:ring-3 group-focus-visible:ring-ring/30", drag ? "h-3.5" : "h-2.5 group-hover:h-3", !drag && "duration-500 ease-[cubic-bezier(.3,1.6,.5,1)]")}
          style={{ transform: `translateX(${over < 0 ? over / 2 : over / 2}px) scaleX(${1 + Math.abs(over) / 400})`, transformOrigin: over < 0 ? "right" : "left" }}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-foreground/80" style={{ width: `${t * 100}%` }} />
        </div>
      </div>
      {endIcon && (
        <span className="shrink-0 text-muted-foreground transition-transform duration-300" style={{ transform: `translateX(${Math.max(0, over) * 0.6}px) scale(${over > 0 ? 1.15 : 1})` }} aria-hidden>
          {endIcon}
        </span>
      )}
    </div>
  );
}
