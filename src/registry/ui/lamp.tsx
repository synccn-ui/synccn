"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface LampProps {
  /** Heading and anything else under the lamp. */
  children?: React.ReactNode;
  /**
   * Colour of the light.
   * @default "oklch(0.78 0.15 200)"
   */
  color?: string;
  /** Extra classes for the root element. Give it a dark background. */
  className?: string;
}

/**
 * A section header lit from above by a glowing lamp line whose light spreads open when the
 * section scrolls into view. Pure CSS gradients and one IntersectionObserver.
 */
export function Lamp({ children, color = "oklch(0.78 0.15 200)", className }: LampProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ease = "transition-all duration-[900ms] ease-[cubic-bezier(.25,1,.3,1)] delay-200";
  return (
    <div ref={ref} className={cn("relative isolate flex min-h-80 w-full flex-col items-center overflow-hidden bg-[oklch(0.14_0.01_250)] text-white", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-56">
        <div className={cn("absolute right-1/2 top-0 h-56 origin-top-right [mask-image:linear-gradient(to_bottom,white,transparent)]", ease, on ? "w-[30rem] max-w-[50%]" : "w-40 max-w-[30%]")} style={{ background: `conic-gradient(from 70deg at center top, ${color}, transparent, transparent)` }} />
        <div className={cn("absolute left-1/2 top-0 h-56 origin-top-left [mask-image:linear-gradient(to_bottom,white,transparent)]", ease, on ? "w-[30rem] max-w-[50%]" : "w-40 max-w-[30%]")} style={{ background: `conic-gradient(from 290deg at center top, transparent, transparent, ${color})` }} />
        <div className={cn("absolute left-1/2 top-0 h-36 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl", ease, on ? "w-[28rem] max-w-[90%]" : "w-48")} style={{ background: color }} />
        <div className={cn("absolute left-1/2 top-0 h-0.5 -translate-x-1/2", ease, on ? "w-[30rem] max-w-[90%]" : "w-40")} style={{ background: color, boxShadow: `0 0 24px 4px ${color}` }} />
      </div>
      <div className={cn("relative z-10 mt-28 grid justify-items-center gap-3 px-6 text-center transition-all duration-700 delay-500", on ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}>{children}</div>
    </div>
  );
}
