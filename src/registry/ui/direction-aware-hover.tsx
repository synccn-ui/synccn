"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface DirectionAwareHoverProps {
  /** The card's background, usually an image. */
  media: React.ReactNode;
  /** What slides in on hover, such as a title and price. */
  children: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

type Side = "top" | "right" | "bottom" | "left";
const FROM: Record<Side, string> = { top: "-translate-y-full", bottom: "translate-y-full", left: "-translate-x-full", right: "translate-x-full" };

/**
 * A card whose overlay slides in from whichever edge the pointer came in through, and slides
 * out the edge it leaves by. Keyboard focus shows the overlay too.
 */
export function DirectionAwareHover({ media, children, className }: DirectionAwareHoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<Side>("bottom");
  const [shown, setShown] = useState(false);

  const edge = (e: React.PointerEvent): Side => {
    const r = ref.current!.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "bottom" : "top";
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      onPointerEnter={(e) => {
        setSide(edge(e));
        requestAnimationFrame(() => setShown(true));
      }}
      onPointerLeave={(e) => (setSide(edge(e)), setShown(false))}
      onFocus={() => (setSide("bottom"), setShown(true))}
      onBlur={() => setShown(false)}
      className={cn("group/dah relative aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <div className={cn("absolute inset-0 transition-transform duration-500 ease-out", shown && "scale-105")}>{media}</div>
      <div className={cn("absolute inset-0 flex items-end bg-gradient-to-t from-black/75 via-black/25 to-transparent p-4 text-white transition-transform duration-300 ease-out", shown ? "translate-x-0 translate-y-0" : FROM[side])}>{children}</div>
    </div>
  );
}
