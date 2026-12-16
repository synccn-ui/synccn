"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface StickyScrollItem {
  title: string;
  description: React.ReactNode;
  /** The visual pinned beside the text while this item is active. */
  visual: React.ReactNode;
}

export interface StickyScrollRevealProps {
  items: StickyScrollItem[];
  /** Extra classes for the root element. */
  className?: string;
}

const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
  for (let p = el?.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return null;
};

/**
 * Feature walkthrough: text sections scroll past on one side while a pinned panel on the
 * other swaps to match the section you're reading. Stacks on phones.
 */
export function StickyScrollReveal({ items, className }: StickyScrollRevealProps) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const root = scrollParent(refs.current[0]);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive(Number((hit.target as HTMLElement).dataset.i));
      },
      { root, rootMargin: "-40% 0px -40% 0px", threshold: [0, 0.25, 0.5, 1] }
    );
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, [items.length]);

  return (
    <div className={cn("grid gap-8 md:grid-cols-[1fr_1fr] md:gap-12", className)}>
      <div className="grid gap-[30vh] py-[10vh] md:gap-[40vh]">
        {items.map((it, i) => (
          <div key={it.title} ref={(el) => void (refs.current[i] = el)} data-i={i} className={cn("grid gap-3 transition-opacity duration-500", active === i ? "opacity-100" : "opacity-35")}>
            <h3 className="text-2xl font-semibold tracking-tight">{it.title}</h3>
            <div className="text-[15px] leading-relaxed text-muted-foreground">{it.description}</div>
            <div className="mt-2 md:hidden">{it.visual}</div>
          </div>
        ))}
      </div>
      <div className="hidden md:block">
        <div className="sticky top-[20%] grid aspect-square w-full overflow-hidden rounded-2xl border bg-card">
          {items.map((it, i) => (
            <div key={it.title} aria-hidden={active !== i} className={cn("col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-out", active === i ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0")}>
              {it.visual}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
