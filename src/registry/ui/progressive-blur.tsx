import type * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressiveBlurProps {
  /**
   * Which edge the blur sits on.
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right";
  /**
   * Height (or width, for left and right) of the blurred band.
   * @default "35%"
   */
  size?: string;
  /**
   * Strongest blur at the edge, in pixels.
   * @default 12
   */
  strength?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A blur that gets stronger toward an edge, like iOS lists fading under a toolbar. Layered
 * backdrop filters with masks; put it inside a positioned scroll area or over an image.
 */
export function ProgressiveBlur({ side = "bottom", size = "35%", strength = 12, className }: ProgressiveBlurProps) {
  const layers = 6;
  const dir = { top: "to top", bottom: "to bottom", left: "to left", right: "to right" }[side];
  const pos: React.CSSProperties =
    side === "top" ? { top: 0, left: 0, right: 0, height: size } : side === "bottom" ? { bottom: 0, left: 0, right: 0, height: size } : side === "left" ? { left: 0, top: 0, bottom: 0, width: size } : { right: 0, top: 0, bottom: 0, width: size };
  return (
    <div aria-hidden className={cn("pointer-events-none absolute z-10", className)} style={pos}>
      {Array.from({ length: layers }, (_, i) => {
        const start = (i / layers) * 100;
        const mask = `linear-gradient(${dir}, transparent ${start}%, black ${start + 100 / layers}%)`;
        return <div key={i} className="absolute inset-0" style={{ backdropFilter: `blur(${(strength / 2 ** (layers - 1 - i)).toFixed(2)}px)`, WebkitBackdropFilter: `blur(${(strength / 2 ** (layers - 1 - i)).toFixed(2)}px)`, maskImage: mask, WebkitMaskImage: mask }} />;
      })}
    </div>
  );
}
