"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TrueFocusProps {
  /** The sentence; each word gets focus in turn. */
  children: string;
  /**
   * Seconds each word stays in focus.
   * @default 1.2
   */
  duration?: number;
  /**
   * Blur on the other words, in pixels.
   * @default 4
   */
  blur?: number;
  /** Lets the pointer pick the focused word. */
  manual?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A sentence where one word at a time snaps into focus inside a moving bracket frame while
 * the rest blur, like a camera hunting for focus. Reads normally to screen readers.
 */
export function TrueFocus({ children, duration = 1.2, blur = 4, manual = false, className }: TrueFocusProps) {
  const words = children.split(" ");
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const root = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    if (manual || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), duration * 1000);
    return () => clearInterval(t);
  }, [manual, duration, words.length]);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[i];
      if (el) setBox({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, [i, children]);

  return (
    <span ref={root} className={cn("relative inline-flex flex-wrap justify-center gap-x-[0.3em]", className)}>
      <span className="sr-only">{children}</span>
      {words.map((w, n) => (
        <span
          key={n}
          aria-hidden
          ref={(el) => {
            refs.current[n] = el;
          }}
          onPointerEnter={() => manual && setI(n)}
          className="relative transition-[filter,opacity] duration-500"
          style={{ filter: n === i ? "none" : `blur(${blur}px)`, opacity: n === i ? 1 : 0.55 }}
        >
          {w}
        </span>
      ))}
      {box && (
        <span aria-hidden className="pointer-events-none absolute transition-all duration-500 ease-[cubic-bezier(.3,1.2,.5,1)]" style={{ left: box.x - 8, top: box.y - 4, width: box.w + 16, height: box.h + 8 }}>
          {["left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl", "right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr", "bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl", "bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br"].map((c) => (
            <span key={c} className={cn("absolute size-3 border-primary drop-shadow-[0_0_6px_var(--primary)]", c)} />
          ))}
        </span>
      )}
    </span>
  );
}
