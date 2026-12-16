"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface MagnetLinesProps {
  /**
   * Rows and columns of lines.
   * @default [9, 9]
   */
  grid?: [number, number];
  /**
   * Line length as a share of each cell.
   * @default 0.6
   */
  length?: number;
  /** Extra classes for the root element. Colour follows currentColor. */
  className?: string;
}

/**
 * A grid of short lines that all turn to point at the pointer, like iron filings around a
 * magnet. When the pointer leaves they ease back to a gentle sway.
 */
export function MagnetLines({ grid = [9, 9], length = 0.6, className }: MagnetLinesProps) {
  const root = useRef<HTMLDivElement>(null);
  const [rows, cols] = grid;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const lines = [...el.querySelectorAll<HTMLSpanElement>("[data-line]")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target: { x: number; y: number } | null = null;
    let raf = 0;
    const angles = lines.map(() => 0);
    const tick = (t: number) => {
      const r = el.getBoundingClientRect();
      lines.forEach((l, i) => {
        const cx = ((i % cols) + 0.5) * (r.width / cols);
        const cy = (Math.floor(i / cols) + 0.5) * (r.height / rows);
        const want = target ? (Math.atan2(target.y - cy, target.x - cx) * 180) / Math.PI : still ? 0 : Math.sin(t / 1400 + i * 0.35) * 25;
        let d = want - angles[i];
        d = ((d + 540) % 360) - 180;
        angles[i] += d * 0.18;
        l.style.transform = `rotate(${angles[i]}deg)`;
      });
      raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const leave = () => (target = null);
    const io = new IntersectionObserver(([e]) => (cancelAnimationFrame(raf), e.isIntersecting && (raf = requestAnimationFrame(tick))));
    io.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [rows, cols]);

  return (
    <div ref={root} aria-hidden className={cn("grid aspect-square w-full max-w-sm touch-none place-items-center", className)} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i} data-line className="block h-[3px] rounded-full bg-current will-change-transform" style={{ width: `${length * 100}%` }} />
      ))}
    </div>
  );
}
