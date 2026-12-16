"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ContainerScrollProps {
  /** Heading above the device. */
  title?: React.ReactNode;
  /** What's on the screen: a screenshot or a live component. */
  children: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
};

/**
 * A product screenshot in a tilted frame that rises and lays flat as you scroll it into view,
 * the Apple-style hero reveal. Works in the page or inside any scrolling container.
 */
export function ContainerScroll({ title, children, className }: ContainerScrollProps) {
  const root = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setP(1);
    const box = scrollParent(el);
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const view = box ? box.getBoundingClientRect() : { top: 0, height: window.innerHeight };
        // 0 when the top of the section enters the bottom of the view, 1 when it reaches 20% from the top.
        const start = view.top + view.height;
        const end = view.top + view.height * 0.2;
        setP(Math.min(1, Math.max(0, (start - r.top) / (start - end))));
      });
    };
    update();
    const target: HTMLElement | Window = box ?? window;
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => (cancelAnimationFrame(raf), target.removeEventListener("scroll", update), window.removeEventListener("resize", update));
  }, []);

  const ease = 1 - (1 - p) ** 2;
  return (
    <div ref={root} className={cn("grid justify-items-center gap-8 [perspective:1000px]", className)}>
      {title && (
        <div className="text-center" style={{ transform: `translateY(${(1 - ease) * 40}px)`, opacity: 0.4 + ease * 0.6 }}>
          {title}
        </div>
      )}
      <div
        className="w-full max-w-4xl rounded-[1.6rem] border-4 border-[oklch(0.35_0_0)] bg-[oklch(0.2_0_0)] p-2 shadow-[0_0_0_1px_oklch(0.5_0_0/0.3),0_30px_80px_-20px_rgb(0_0_0/0.5)] sm:p-3"
        style={{ transform: `rotateX(${(1 - ease) * 22}deg) scale(${0.92 + ease * 0.08})`, transformOrigin: "50% 100%" }}
      >
        <div className="overflow-hidden rounded-2xl bg-background">{children}</div>
      </div>
    </div>
  );
}
