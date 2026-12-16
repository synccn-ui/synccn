"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface FlickeringGridProps {
  /**
   * Size of each square in pixels.
   * @default 4
   */
  squareSize?: number;
  /**
   * Gap between squares in pixels.
   * @default 6
   */
  gap?: number;
  /**
   * Chance a square changes each frame. Higher flickers more.
   * @default 0.25
   */
  flickerChance?: number;
  /**
   * Brightest a square gets, from 0 to 1.
   * @default 0.3
   */
  maxOpacity?: number;
  /** Extra classes for the root element. The squares use the text colour, so set it with a text-* class. */
  className?: string;
  /** Content shown over the grid. */
  children?: React.ReactNode;
}

/**
 * A dot grid where squares softly flicker on and off, like a quiet terminal. Canvas-drawn,
 * sized to its container, paused off screen and still with reduced motion.
 */
export function FlickeringGrid({ squareSize = 4, gap = 6, flickerChance = 0.25, maxOpacity = 0.3, className, children }: FlickeringGridProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols = 0;
    let rows = 0;
    let cells = new Float32Array(0);
    let raf = 0;
    let visible = true;
    let last = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const step = squareSize + gap;

    const draw = () => {
      const color = getComputedStyle(el).color;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = color;
      for (let i = 0; i < cells.length; i++) {
        ctx.globalAlpha = cells[i];
        ctx.fillRect((i % cols) * step * dpr, Math.floor(i / cols) * step * dpr, squareSize * dpr, squareSize * dpr);
      }
      ctx.globalAlpha = 1;
    };
    const resize = () => {
      const r = el.getBoundingClientRect();
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      cv.style.width = `${r.width}px`;
      cv.style.height = `${r.height}px`;
      cols = Math.ceil(r.width / step);
      rows = Math.ceil(r.height / step);
      cells = new Float32Array(cols * rows).map(() => Math.random() * maxOpacity);
      draw();
    };
    const tick = (t: number) => {
      const dt = last ? (t - last) / 1000 : 0.016;
      last = t;
      for (let i = 0; i < cells.length; i++) if (Math.random() < flickerChance * dt) cells[i] = Math.random() * maxOpacity;
      draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) (last = 0), (raf = requestAnimationFrame(tick));
    });
    io.observe(el);
    resize();
    return () => (cancelAnimationFrame(raf), ro.disconnect(), io.disconnect());
  }, [squareSize, gap, flickerChance, maxOpacity]);

  return (
    <div ref={wrap} className={cn("relative isolate overflow-hidden text-foreground", className)}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}
