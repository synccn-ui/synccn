"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface WavyBackgroundProps {
  children?: React.ReactNode;
  /** Wave colours, front to back. */
  colors?: string[];
  /**
   * Line width in pixels.
   * @default 40
   */
  waveWidth?: number;
  /**
   * Blur in pixels, for a soft glow.
   * @default 10
   */
  blur?: number;
  /**
   * @default "slow"
   */
  speed?: "slow" | "fast";
  /** Extra classes for the root element. */
  className?: string;
}

// Smooth pseudo-noise from a few summed sine waves: no dependency, deterministic.
const noise = (x: number, t: number, seed: number) => Math.sin(x * 1.3 + t + seed) * 0.5 + Math.sin(x * 2.7 - t * 1.4 + seed * 2) * 0.3 + Math.sin(x * 0.6 + t * 0.6 + seed * 3) * 0.2;

/**
 * Soft, glowing waves flowing across a hero section, drawn on a canvas. Pauses off screen
 * and holds still with reduced motion.
 */
export function WavyBackground({ children, colors = ["oklch(0.7 0.18 250)", "oklch(0.7 0.18 300)", "oklch(0.75 0.16 200)", "oklch(0.72 0.18 330)", "oklch(0.78 0.14 180)"], waveWidth = 40, blur = 10, speed = "slow", className }: WavyBackgroundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let t = 0;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = cv.offsetWidth * dpr;
      cv.height = cv.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      const w = cv.offsetWidth;
      const h = cv.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      colors.forEach((c, i) => {
        ctx.beginPath();
        ctx.lineWidth = waveWidth;
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.5;
        for (let x = -20; x <= w + 20; x += 8) {
          const y = h / 2 + noise(x / 300, t, i * 1.7) * h * 0.22;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      t += speed === "fast" ? 0.02 : 0.008;
      if (!still) raf = requestAnimationFrame(draw);
    };
    size();
    draw();
    const ro = new ResizeObserver(() => (size(), still && draw()));
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) raf = requestAnimationFrame(draw);
    });
    io.observe(cv);
    return () => (cancelAnimationFrame(raf), ro.disconnect(), io.disconnect());
  }, [colors.join(), waveWidth, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full" style={{ filter: `blur(${blur}px)` }} />
      {children}
    </div>
  );
}
