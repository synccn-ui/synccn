"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface ScrollVelocityProps {
  /** One row's content, repeated to fill the width. */
  children: React.ReactNode;
  /**
   * Pixels per second at rest. Negative moves right.
   * @default 40
   */
  baseVelocity?: number;
  /**
   * How much scrolling speeds the row up.
   * @default 4
   */
  boost?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A marquee row that drifts on its own and races (or reverses) as you scroll, then eases back.
 * Stack two going opposite ways for big headline bands.
 */
export function ScrollVelocity({ children, baseVelocity = 40, boost = 4, className }: ScrollVelocityProps) {
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current;
    const unit = first.current;
    if (!el || !unit || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0;
    let lastT = performance.now();
    let factor = 1;
    let raf = 0;
    let visible = true;
    let scrollDelta = 0;
    // Remember each scroller's last position, so the page and nested scroll areas both count.
    const last = new WeakMap<object, number>();
    const onScroll = (e: Event) => {
      const t = e.target instanceof Document ? document : (e.target as HTMLElement);
      const y = t === document ? window.scrollY : (t as HTMLElement).scrollTop;
      scrollDelta += y - (last.get(t) ?? y);
      last.set(t, y);
    };
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;
      const v = scrollDelta / Math.max(dt, 0.001);
      scrollDelta = 0;
      const target = 1 + Math.sign(v) * Math.min(boost, Math.abs(v) / 300);
      factor += (target - factor) * 0.08;
      x -= baseVelocity * factor * dt;
      const w = unit.offsetWidth;
      if (w) x = ((x % w) - w) % w;
      el.style.transform = `translateX(${x}px)`;
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) (lastT = performance.now()), (raf = requestAnimationFrame(tick));
    });
    io.observe(el);
    return () => (cancelAnimationFrame(raf), io.disconnect(), document.removeEventListener("scroll", onScroll, { capture: true }));
  }, [baseVelocity, boost]);

  return (
    <div className={cn("w-full overflow-hidden whitespace-nowrap", className)}>
      <div ref={track} className="flex w-max will-change-transform">
        {[0, 1, 2].map((i) => (
          <div key={i} ref={i === 0 ? first : undefined} aria-hidden={i > 0} className="flex shrink-0 items-center">
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
