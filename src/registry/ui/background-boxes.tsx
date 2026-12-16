"use client";

import type * as React from "react";
import { memo } from "react";
import { cn } from "@/lib/utils";

export interface BackgroundBoxesProps {
  children?: React.ReactNode;
  /**
   * Rows and columns of boxes.
   * @default [24, 32]
   */
  grid?: [number, number];
  /** Colours a box lights up in, picked by position. */
  colors?: string[];
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["oklch(0.72 0.17 250)", "oklch(0.72 0.18 330)", "oklch(0.78 0.16 160)", "oklch(0.8 0.15 80)", "oklch(0.7 0.2 20)", "oklch(0.75 0.14 200)"];

const Boxes = memo(function Boxes({ rows, cols, colors }: { rows: number; cols: number; colors: string[] }) {
  return (
    <div className="absolute left-1/2 top-1/2 grid [transform:translate(-50%,-50%)_skewX(-48deg)_skewY(14deg)_scale(0.675)]" style={{ gridTemplateColumns: `repeat(${cols}, 4rem)` }}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <span
          key={i}
          className="h-8 w-16 border-b border-r border-[color-mix(in_oklch,currentColor_14%,transparent)] transition-colors duration-[1.6s] hover:duration-0"
          // Each box lights in its own colour and fades out slowly when the pointer leaves.
          onPointerEnter={(e) => (e.currentTarget.style.backgroundColor = colors[(i * 7 + Math.floor(i / cols) * 3) % colors.length])}
          onPointerLeave={(e) => (e.currentTarget.style.backgroundColor = "")}
        />
      ))}
    </div>
  );
});

/**
 * A skewed grid of boxes that light up in colour as the pointer passes over them, then fade
 * back. A playful background for heroes and empty states.
 */
export function BackgroundBoxes({ children, grid = [24, 32], colors = PALETTE, className }: BackgroundBoxesProps) {
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <Boxes rows={grid[0]} cols={grid[1]} colors={colors} />
      <div className="pointer-events-none absolute inset-0 z-10 [mask-image:radial-gradient(transparent,white)] bg-inherit" aria-hidden />
      <div className="pointer-events-none relative z-20 [&_a,&_button,&_input]:pointer-events-auto">{children}</div>
    </div>
  );
}
