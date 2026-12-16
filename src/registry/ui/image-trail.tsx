"use client";

import type * as React from "react";
import { Children, useRef } from "react";
import { cn } from "@/lib/utils";

export interface ImageTrailProps {
  /** Images (or any elements) dropped along the pointer's path, in turn. */
  items: React.ReactNode[];
  /** What the trail plays over. */
  children?: React.ReactNode;
  /**
   * Pixels the pointer travels between drops.
   * @default 80
   */
  spacing?: number;
  /**
   * Size of each item in pixels.
   * @default 120
   */
  size?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Drops images behind the pointer as it moves, each one popping in and fading out: the
 * portfolio-site hover effect. Off for touch and reduced motion.
 */
export function ImageTrail({ items, children, spacing = 80, size = 120, className }: ImageTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const next = useRef(0);
  const z = useRef(1);
  const list = Children.toArray(items);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = root.current!.getBoundingClientRect();
    const p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (last.current && Math.hypot(p.x - last.current.x, p.y - last.current.y) < spacing) return;
    last.current = p;
    const el = refs.current[next.current % list.length];
    next.current++;
    if (!el) return;
    el.style.left = `${p.x - size / 2}px`;
    el.style.top = `${p.y - (size * 1.25) / 2}px`;
    el.style.zIndex = String(z.current++);
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { opacity: 0, transform: `scale(0.6) rotate(${(next.current % 2 ? -1 : 1) * 6}deg)` },
        { opacity: 1, transform: "scale(1) rotate(0deg)", offset: 0.15 },
        { opacity: 1, transform: "scale(1)", offset: 0.6 },
        { opacity: 0, transform: "scale(0.85) translateY(20px)" },
      ],
      { duration: 1100, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
    );
  };

  return (
    <div ref={root} onPointerMove={onMove} onPointerLeave={() => (last.current = null)} className={cn("relative overflow-hidden", className)}>
      {list.map((item, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 overflow-hidden rounded-xl opacity-0 shadow-xl"
          style={{ width: size, height: size * 1.25 }}
        >
          {item}
        </div>
      ))}
      <div className="relative z-0 size-full">{children}</div>
    </div>
  );
}
