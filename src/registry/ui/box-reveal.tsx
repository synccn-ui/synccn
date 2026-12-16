"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface BoxRevealProps {
  children: React.ReactNode;
  /**
   * Colour of the box that sweeps across.
   * @default "var(--primary)"
   */
  color?: string;
  /**
   * Seconds before it starts, for staggering several lines.
   * @default 0
   */
  delay?: number;
  /**
   * Seconds the sweep takes.
   * @default 0.6
   */
  duration?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Reveals text or any element with a solid box that slides across and away when it scrolls
 * into view, the classic editorial headline intro. Shows instantly with reduced motion.
 */
export function BoxReveal({ children, color = "var(--primary)", delay = 0, duration = 0.6, className }: BoxRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("relative w-fit overflow-hidden", className)}>
      <div className="transition-[opacity,transform] ease-out" style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(30%)", transitionDuration: `${duration}s`, transitionDelay: `${delay + duration * 0.5}s` }}>
        {children}
      </div>
      <div aria-hidden className="absolute inset-y-[6%] left-0 right-0 z-10 ease-in-out" style={{ background: color, transform: on ? "translateX(101%)" : "translateX(0)", transition: `transform ${duration}s cubic-bezier(.7,0,.3,1) ${delay}s` }} />
    </div>
  );
}
