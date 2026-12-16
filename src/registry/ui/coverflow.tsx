"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface CoverflowItem {
  id: string;
  /** The card's face: an image, album art, a template preview. */
  content: React.ReactNode;
  /** Shown under the active card and read by screen readers. */
  label: string;
}

export interface CoverflowProps {
  items: CoverflowItem[];
  /** Controlled active index. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /**
   * Card width in pixels.
   * @default 200
   */
  size?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The classic 3D cover flow: the active card faces you and the rest angle away on either side
 * with a soft reflection. Click a card, drag or swipe, or use the arrow keys.
 */
export function Coverflow({ items, index, defaultIndex, onIndexChange, size = 200, className }: CoverflowProps) {
  const [i, setI] = useControllable({ value: index, defaultValue: defaultIndex ?? Math.floor(items.length / 2), onChange: onIndexChange });
  const drag = useRef<{ x: number; i: number } | null>(null);
  const [dx, setDx] = useState(0);
  const go = (n: number) => setI(Math.max(0, Math.min(items.length - 1, n)));

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Cover flow"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") (e.preventDefault(), go(i + 1));
        if (e.key === "ArrowLeft") (e.preventDefault(), go(i - 1));
        if (e.key === "Home") go(0);
        if (e.key === "End") go(items.length - 1);
      }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, i };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const d = e.clientX - drag.current.x;
        setDx(d);
        const n = drag.current.i - Math.round(d / (size * 0.45));
        if (n !== i) go(n);
      }}
      onPointerUp={() => ((drag.current = null), setDx(0))}
      onPointerLeave={() => ((drag.current = null), setDx(0))}
      className={cn("relative grid w-full touch-pan-y select-none justify-items-center gap-4 overflow-hidden rounded-2xl py-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/30", className)}
    >
      <div className="relative w-full [perspective:1100px]" style={{ height: size * 1.25 }}>
        {items.map((it, n) => {
          const off = n - i;
          const abs = Math.abs(off);
          if (abs > 5) return null;
          const x = off === 0 ? 0 : Math.sign(off) * (size * 0.62 + (abs - 1) * size * 0.32);
          return (
            <button
              key={it.id}
              type="button"
              tabIndex={-1}
              aria-hidden={off !== 0}
              aria-label={it.label}
              onClick={() => (Math.abs(dx) < 5 ? go(n) : null)}
              className="absolute left-1/2 top-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d]"
              style={{ width: size, height: size, marginLeft: -size / 2, zIndex: 100 - abs, transform: `translateX(${x}px) translateZ(${off === 0 ? 60 : -abs * 30}px) rotateY(${off === 0 ? 0 : -Math.sign(off) * 55}deg)` }}
            >
              <span className={cn("block size-full overflow-hidden rounded-xl shadow-2xl transition-[filter] duration-500", off !== 0 && "brightness-75")}>{it.content}</span>
              <span aria-hidden className="absolute inset-x-0 top-full mt-1 block h-1/3 overflow-hidden rounded-xl opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent)]" style={{ transform: "scaleY(-1)" }}>
                <span className="block size-full origin-top" style={{ height: size }}>
                  {it.content}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Previous" disabled={i === 0} onClick={() => go(i - 1)} className="grid size-8 place-items-center rounded-full border hover:bg-accent disabled:opacity-30">
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-40 text-center text-sm font-medium" aria-live="polite">
          {items[i]?.label}
        </span>
        <button type="button" aria-label="Next" disabled={i === items.length - 1} onClick={() => go(i + 1)} className="grid size-8 place-items-center rounded-full border hover:bg-accent disabled:opacity-30">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
