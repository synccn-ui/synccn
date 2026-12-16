"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface LensProps {
  /** What to magnify, usually an image. */
  children: React.ReactNode;
  /**
   * How much the lens magnifies.
   * @default 2
   */
  zoom?: number;
  /**
   * Lens diameter in pixels.
   * @default 160
   */
  size?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A magnifying glass that follows the pointer over an image (or anything) and shows that
 * spot zoomed in. Works with touch drags; hidden from screen readers since it repeats the content.
 */
export function Lens({ children, zoom = 2, size = 160, className }: LensProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setPos(null)} className={cn("relative touch-none overflow-hidden rounded-2xl", className)}>
      {children}
      {pos && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 overflow-hidden rounded-full border-2 border-white/80 shadow-2xl"
          style={{ width: size, height: size, left: pos.x - size / 2, top: pos.y - size / 2 }}
        >
          <div className="absolute origin-top-left" style={{ width: ref.current?.offsetWidth, height: ref.current?.offsetHeight, transform: `translate(${size / 2 - pos.x * zoom}px, ${size / 2 - pos.y * zoom}px) scale(${zoom})` }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
