"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

export interface MorphingTextProps {
  /** Words or short phrases to morph between, in order. */
  texts: string[];
  /**
   * Seconds each morph takes.
   * @default 1
   */
  morphTime?: number;
  /**
   * Seconds each word holds before the next morph.
   * @default 1.6
   */
  holdTime?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Words that melt into each other with a gooey blur, for headlines. Pure SVG filter and
 * requestAnimationFrame. Screen readers get the list; reduced motion just swaps words.
 */
export function MorphingText({ texts, morphTime = 1, holdTime = 1.6, className }: MorphingTextProps) {
  const a = useRef<HTMLSpanElement>(null);
  const b = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const t1 = a.current;
    const t2 = b.current;
    if (!t1 || !t2 || texts.length === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = 0;
    let morph = 0;
    let hold = holdTime;
    let last = performance.now();
    let raf = 0;

    const set = (f: number) => {
      // f goes 0 → 1 across the morph: the new word sharpens while the old one blurs away.
      const blur = (x: number) => (x <= 0 ? 100 : Math.min(8 / x - 8, 100));
      t2.style.filter = `blur(${blur(f)}px)`;
      t2.style.opacity = `${Math.pow(f, 0.4) * 100}%`;
      const g = 1 - f;
      t1.style.filter = `blur(${blur(g)}px)`;
      t1.style.opacity = `${Math.pow(g, 0.4) * 100}%`;
    };
    const words = () => {
      t1.textContent = texts[index % texts.length];
      t2.textContent = texts[(index + 1) % texts.length];
    };
    words();
    set(0);
    if (reduce || texts.length < 2) {
      t1.style.filter = "none";
      t1.style.opacity = "100%";
      t2.style.opacity = "0%";
      if (texts.length < 2) return;
      const t = setInterval(() => ((index = (index + 1) % texts.length), (t1.textContent = texts[index])), (holdTime + morphTime) * 1000);
      return () => clearInterval(t);
    }

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (hold > 0) {
        hold -= dt;
        if (hold <= 0) morph = 0;
        else {
          t2.style.filter = "none";
          t2.style.opacity = "100%";
          t1.style.opacity = "0%";
        }
      } else {
        morph += dt;
        const f = Math.min(1, morph / morphTime);
        set(f);
        if (f >= 1) {
          index = (index + 1) % texts.length;
          words();
          set(0);
          // Show the word that just arrived while holding.
          t1.textContent = texts[index % texts.length];
          t2.textContent = texts[index % texts.length];
          hold = holdTime;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [texts, morphTime, holdTime]);

  return (
    <span className={cn("relative mx-auto block h-[1.2em] w-full text-center text-5xl font-bold leading-none", className)}>
      <span className="sr-only">{texts.join(", ")}</span>
      <span aria-hidden className="absolute inset-0 block" style={{ filter: `url(#${uid}-threshold) blur(0.6px)` }}>
        <span ref={a} className="absolute inset-x-0 top-0 inline-block w-full" />
        <span ref={b} className="absolute inset-x-0 top-0 inline-block w-full" />
      </span>
      <svg aria-hidden className="absolute size-0" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id={`${uid}-threshold`}>
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 255 -140" />
          </filter>
        </defs>
      </svg>
    </span>
  );
}
