"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface CardStackItem {
  id: string;
  content: React.ReactNode;
}

export interface CardStackProps {
  items: CardStackItem[];
  /**
   * Seconds between cards moving to the back. 0 turns auto-play off.
   * @default 4
   */
  interval?: number;
  /**
   * Pixels each card behind sits above the one in front.
   * @default 12
   */
  offset?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Cards stacked like a deck that cycle: the front one tucks to the back every few seconds or
 * on click. Pauses on hover and focus. Good for testimonials and changelog highlights.
 */
export function CardStack({ items, interval = 4, offset = 12, className }: CardStackProps) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const [paused, setPaused] = useState(false);
  useEffect(() => setOrder(items.map((i) => i.id)), [items]);
  const cycle = () => setOrder((o) => [...o.slice(1), o[0]]);

  useEffect(() => {
    if (!interval || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(cycle, interval * 1000);
    return () => clearInterval(t);
  }, [interval, paused]);

  const byId = new Map(items.map((i) => [i.id, i]));
  return (
    <div
      className={cn("relative h-56 w-full max-w-sm", className)}
      style={{ marginTop: Math.min(items.length - 1, 3) * offset }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      {order.map((id, i) => {
        const item = byId.get(id);
        if (!item) return null;
        const front = i === 0;
        return (
          <div
            key={id}
            aria-hidden={!front}
            className="absolute inset-0 origin-top rounded-2xl border bg-card p-5 shadow-lg transition-[transform,opacity] duration-500 ease-[cubic-bezier(.3,1.2,.5,1)]"
            style={{ transform: `translateY(${-i * offset}px) scale(${1 - i * 0.05})`, zIndex: items.length - i, opacity: i > 3 ? 0 : 1 }}
          >
            {item.content}
            {front && items.length > 1 && (
              <button type="button" onClick={cycle} className="absolute bottom-3 right-3 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
                Next
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
