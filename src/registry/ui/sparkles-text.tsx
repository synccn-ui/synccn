"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface SparklesTextProps {
  /** The text. */
  children: React.ReactNode;
  /**
   * Two colours the sparkles alternate between.
   * @default ["oklch(0.8 0.16 85)", "oklch(0.72 0.18 330)"]
   */
  colors?: [string, string];
  /**
   * Sparkles on screen at once.
   * @default 10
   */
  count?: number;
  /** Extra classes for the root element. */
  className?: string;
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
}

let next = 0;
const make = (colors: [string, string]): Sparkle => ({
  id: next++,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: 8 + Math.random() * 10,
  delay: Math.random() * 1.5,
  color: colors[Math.random() < 0.5 ? 0 : 1],
});

/**
 * Text with little four-point stars that twinkle in and out around it. Each sparkle moves
 * somewhere new after it fades. Static with reduced motion.
 */
export function SparklesText({ children, colors = ["oklch(0.8 0.16 85)", "oklch(0.72 0.18 330)"], count = 10, className }: SparklesTextProps) {
  // Positions are random, so they're made in the browser after the first render.
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setSparkles(Array.from({ length: count }, () => make(colors)));
  }, [count, colors[0], colors[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className={cn("relative inline-block font-bold", className)}>
      <style>{`@keyframes sparkle{0%,100%{opacity:0;transform:translate(-50%,-50%) scale(0) rotate(0)}50%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(90deg)}}`}</style>
      {sparkles.map((s) => (
        <svg
          key={s.id}
          aria-hidden
          viewBox="0 0 21 21"
          width={s.size}
          height={s.size}
          className="pointer-events-none absolute z-[1] animate-[sparkle_1.6s_ease-in-out_forwards]"
          style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.delay}s`, opacity: 0 }}
          onAnimationEnd={() => setSparkles((all) => all.map((x) => (x.id === s.id ? make(colors) : x)))}
        >
          <path d="M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z" fill={s.color} />
        </svg>
      ))}
      <span className="relative">{children}</span>
    </span>
  );
}
