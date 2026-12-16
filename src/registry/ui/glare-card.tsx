"use client";

import type * as React from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export interface GlareCardProps {
  children: React.ReactNode;
  /**
   * Maximum tilt in degrees.
   * @default 12
   */
  tilt?: number;
  /** Extra classes for the card. */
  className?: string;
}

/**
 * A card that tilts toward the pointer with a holographic glare sweeping across it, like a
 * shiny trading card. Great for profile badges, tickets and pricing tiers.
 */
export function GlareCard({ children, tilt = 12, className }: GlareCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (x: number, y: number, on: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * tilt}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * tilt}deg`);
    el.style.setProperty("--go", on ? "1" : "0");
  };
  return (
    <div className="[perspective:700px]">
      <div
        ref={ref}
        onPointerMove={(e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true);
        }}
        onPointerLeave={() => set(0.5, 0.5, false)}
        className={cn("relative isolate overflow-hidden rounded-2xl border bg-card shadow-lg transition-transform duration-200 ease-out [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] will-change-transform", className)}
      >
        {children}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-soft-light transition-opacity duration-300" style={{ opacity: "var(--go, 0)", background: "radial-gradient(farthest-corner circle at var(--gx,50%) var(--gy,50%), rgb(255 255 255 / 0.8) 10%, rgb(255 255 255 / 0.25) 30%, transparent 80%)" }} />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 mix-blend-color-dodge transition-opacity duration-300"
          style={{ opacity: "calc(var(--go, 0) * 0.5)", background: "repeating-linear-gradient(115deg, oklch(0.8 0.15 0) 0%, oklch(0.85 0.15 90) 7%, oklch(0.85 0.15 180) 14%, oklch(0.8 0.15 270) 21%, oklch(0.8 0.15 360) 28%)", backgroundSize: "300% 300%", backgroundPosition: "var(--gx,50%) var(--gy,50%)" }}
        />
      </div>
    </div>
  );
}
