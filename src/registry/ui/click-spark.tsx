"use client";

import type * as React from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export interface ClickSparkProps {
  children: React.ReactNode;
  /**
   * Spark colour.
   * @default "currentColor"
   */
  color?: string;
  /**
   * Number of sparks per click.
   * @default 8
   */
  count?: number;
  /**
   * How far the sparks fly, in pixels.
   * @default 22
   */
  radius?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A little burst of lines wherever you click inside an area, like a spark off flint. Wrap a
 * whole section or a single button. Off with reduced motion.
 */
export function ClickSpark({ children, color = "currentColor", count = 8, radius = 22, className }: ClickSparkProps) {
  const root = useRef<HTMLDivElement>(null);
  const onDown = (e: React.PointerEvent) => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      const a = (i / count) * 360;
      s.setAttribute("aria-hidden", "true");
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:2px;height:10px;border-radius:2px;background:${color};pointer-events:none;transform-origin:50% 0;z-index:50`;
      el.appendChild(s);
      s.animate(
        [
          { transform: `translate(-50%,0) rotate(${a}deg) translateY(4px) scaleY(1)`, opacity: 1 },
          { transform: `translate(-50%,0) rotate(${a}deg) translateY(${radius}px) scaleY(0)`, opacity: 0.6 },
        ],
        { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" }
      ).onfinish = () => s.remove();
    }
  };
  return (
    <div ref={root} onPointerDown={onDown} className={cn("relative", className)}>
      {children}
    </div>
  );
}
