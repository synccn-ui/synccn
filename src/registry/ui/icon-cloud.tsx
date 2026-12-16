"use client";

import type * as React from "react";
import { Children, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface IconCloudProps {
  /** Icons, logos or small images, one per child. */
  children: React.ReactNode;
  /**
   * Diameter in pixels.
   * @default 320
   */
  size?: number;
  /**
   * Spin speed in degrees per second.
   * @default 12
   */
  speed?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Icons spread over a slowly spinning 3D sphere, for "works with" and tech-stack sections.
 * Drag to spin it; front icons are bigger and sharper. Holds still with reduced motion.
 */
export function IconCloud({ children, size = 320, speed = 12, className }: IconCloudProps) {
  const items = Children.toArray(children);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const rot = useRef({ x: -0.25, y: 0, vx: 0 });

  useEffect(() => {
    const n = items.length;
    // Fibonacci sphere: even spacing for any count.
    const pts = Array.from({ length: n }, (_, i) => {
      const y = 1 - (i / Math.max(1, n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * Math.PI * (3 - Math.sqrt(5));
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (root.current) io.observe(root.current);
    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const R = rot.current;
      if (!drag.current) {
        // Spin steadily, plus whatever momentum is left from a drag.
        R.y += ((still ? 0 : (speed * Math.PI) / 180) + R.vx) * dt;
        R.vx *= 0.94;
      }
      const [cx, sx, cy, sy] = [Math.cos(R.x), Math.sin(R.x), Math.cos(R.y), Math.sin(R.y)];
      const half = size / 2;
      pts.forEach(([x, y, z], i) => {
        const el = refs.current[i];
        if (!el) return;
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        const k = (z2 + 2) / 3;
        el.style.transform = `translate(${x1 * half * 0.82}px, ${y2 * half * 0.82}px) scale(${0.55 + k * 0.6})`;
        el.style.opacity = String(0.2 + k * 0.8);
        el.style.zIndex = String(Math.round(k * 100));
        el.style.filter = k < 0.45 ? `blur(${(0.45 - k) * 3}px)` : "";
      });
      if (visible || drag.current) raf = requestAnimationFrame(draw);
      else setTimeout(() => (raf = requestAnimationFrame(draw)), 250);
    };
    raf = requestAnimationFrame(draw);
    return () => (cancelAnimationFrame(raf), io.disconnect());
  }, [items.length, size, speed]);

  return (
    <div
      ref={root}
      className={cn("relative grid cursor-grab touch-none select-none place-items-center active:cursor-grabbing", className)}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        const dy = e.clientY - drag.current.y;
        drag.current = { x: e.clientX, y: e.clientY };
        rot.current.y += dx * 0.008;
        rot.current.x = Math.max(-1.2, Math.min(1.2, rot.current.x - dy * 0.008));
        rot.current.vx = Math.max(-6, Math.min(6, dx * 0.15));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {items.map((child, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="absolute grid place-items-center will-change-transform"
        >
          {child}
        </div>
      ))}
    </div>
  );
}
