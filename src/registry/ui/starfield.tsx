"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface StarfieldProps {
  /**
   * Stars per 10,000 square pixels.
   * @default 3
   */
  density?: number;
  /**
   * Shows a shooting star every few seconds.
   * @default true
   */
  shootingStars?: boolean;
  /**
   * Average seconds between shooting stars.
   * @default 3
   */
  interval?: number;
  /** Extra classes for the root element. Give it a dark background. */
  className?: string;
  /** Content shown over the stars. */
  children?: React.ReactNode;
}

/**
 * Night sky background: twinkling stars of different sizes and the occasional shooting star
 * streaking across. Canvas-drawn, paused off screen, still with reduced motion.
 */
export function Starfield({ density = 3, shootingStars = true, interval = 3, className, children }: StarfieldProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let stars: { x: number; y: number; r: number; phase: number; speed: number }[] = [];
    let shot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShot = 0;
    let raf = 0;
    let visible = true;

    const resize = () => {
      const r = el.getBoundingClientRect();
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h * density) / 10000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() < 0.9 ? 0.4 + Math.random() * 0.6 : 1 + Math.random() * 0.6, phase: Math.random() * Math.PI * 2, speed: 0.5 + Math.random() * 1.5 }));
      draw(0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        ctx.globalAlpha = reduce ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(s.phase + (t / 1000) * s.speed));
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (shot) {
        const len = 90;
        const n = Math.hypot(shot.vx, shot.vy);
        const tx = shot.x - (shot.vx / n) * len;
        const ty = shot.y - (shot.vy / n) * len;
        const g = ctx.createLinearGradient(shot.x, shot.y, tx, ty);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = Math.min(1, shot.life / 20);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(shot.x, shot.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (t: number) => {
      if (shootingStars) {
        if (!shot && t > nextShot) {
          const fromTop = Math.random() < 0.5;
          shot = { x: fromTop ? Math.random() * w : -20, y: fromTop ? -20 : Math.random() * h * 0.5, vx: 7 + Math.random() * 4, vy: 3 + Math.random() * 3, life: 90 };
          nextShot = t + (interval * 0.5 + Math.random() * interval) * 1000;
        }
        if (shot) {
          shot.x += shot.vx;
          shot.y += shot.vy;
          shot.life -= 1;
          if (shot.life <= 0 || shot.x > w + 100 || shot.y > h + 100) shot = null;
        }
      }
      draw(t);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    resize();
    return () => (cancelAnimationFrame(raf), ro.disconnect(), io.disconnect());
  }, [density, shootingStars, interval]);

  return (
    <div ref={wrap} className={cn("relative isolate overflow-hidden bg-[oklch(0.13_0.02_270)] text-white", className)}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}
