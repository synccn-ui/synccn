import type * as React from "react";
import { cn } from "@/lib/utils";

export interface BackgroundBeamsProps {
  children?: React.ReactNode;
  /**
   * Number of beams.
   * @default 18
   */
  count?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Curved lines sweeping across the background with bright pulses of light travelling along
 * them. Pure SVG and CSS, renders on the server, still with reduced motion.
 */
export function BackgroundBeams({ children, count = 18, className }: BackgroundBeamsProps) {
  // Deterministic curves fanning from the bottom left to the top right.
  const paths = Array.from({ length: count }, (_, i) => {
    const o = i * 24;
    return `M${-380 + o} ${-189 - o * 0.4}C${-380 + o} ${-189 - o * 0.4} ${-312 + o} ${216 - o * 0.4} ${152 + o} ${343 - o * 0.4}C${616 + o} ${470 - o * 0.4} ${684 + o} ${875 - o * 0.4} ${684 + o} ${875 - o * 0.4}`;
  });
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <style>{`@keyframes beam-run{from{stroke-dashoffset:1200}to{stroke-dashoffset:-200}}`}</style>
      <svg aria-hidden viewBox="0 0 696 316" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 -z-10 size-full">
        <defs>
          <linearGradient id="beams-g" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="oklch(0.75 0.18 200)" stopOpacity="0" />
            <stop offset="0.3" stopColor="oklch(0.75 0.18 200)" />
            <stop offset="0.7" stopColor="oklch(0.65 0.22 300)" />
            <stop offset="1" stopColor="oklch(0.65 0.22 300)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {paths.map((d, i) => (
          <path key={`b${i}`} d={d} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.6" />
        ))}
        {paths.map((d, i) =>
          i % 2 ? null : (
            <path
              key={`p${i}`}
              d={d}
              fill="none"
              stroke="url(#beams-g)"
              strokeWidth="1"
              strokeLinecap="round"
              strokeDasharray="140 1400"
              className="motion-safe:animate-[beam-run_var(--d)_linear_infinite] motion-reduce:hidden"
              style={{ ["--d" as string]: `${7 + ((i * 37) % 9)}s`, animationDelay: `-${(i * 1.7) % 9}s` }}
            />
          )
        )}
      </svg>
      {children}
    </div>
  );
}
