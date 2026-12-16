"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TracingBeamProps {
  /** Long content, such as an article or changelog. */
  children: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
  for (let p = el?.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return null;
};

/**
 * A line beside your content that fills with a glowing gradient as you read down, with a dot
 * that lights up once you start. Works in the page or any scroll container.
 */
export function TracingBeam({ children, className }: TracingBeamProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const box = scrollParent(el);
    const update = () => {
      const r = el.getBoundingClientRect();
      const view = box ? box.getBoundingClientRect() : { top: 0, height: window.innerHeight };
      // Progress is how far the middle of the view has travelled through the content.
      const mid = view.top + view.height * 0.5;
      setP(Math.max(0, Math.min(1, (mid - r.top) / r.height)));
    };
    update();
    const target: HTMLElement | Window = box ?? window;
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => (target.removeEventListener("scroll", update), window.removeEventListener("resize", update));
  }, []);

  return (
    <div ref={ref} className={cn("relative pl-10", className)}>
      <div aria-hidden className="absolute left-3 top-0 h-full w-px bg-border">
        <div className="absolute inset-x-0 top-0 w-px bg-gradient-to-b from-transparent via-[oklch(0.7_0.17_250)] to-[oklch(0.65_0.22_300)] shadow-[0_0_8px_oklch(0.7_0.17_250)] transition-[height] duration-150 ease-out" style={{ height: `${p * 100}%` }} />
        <div className={cn("absolute -left-[7px] top-0 grid size-[15px] place-items-center rounded-full border bg-background shadow-sm transition-colors duration-300", p > 0.02 && "border-[oklch(0.7_0.17_250)]")}>
          <span className={cn("size-[7px] rounded-full transition-colors duration-300", p > 0.02 ? "bg-[oklch(0.7_0.17_250)]" : "bg-muted-foreground/40")} />
        </div>
      </div>
      {children}
    </div>
  );
}
