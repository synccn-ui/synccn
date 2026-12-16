"use client";

import type * as React from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * How much the background bends at the edges, in pixels.
   * @default 24
   */
  refraction?: number;
  /**
   * Background blur in pixels.
   * @default 6
   */
  blur?: number;
  /** Element to render. @default "div" */
  as?: React.ElementType;
}

/**
 * Apple's "liquid glass" look: a frosted panel that bends the background near its edges and
 * catches light along its rim. Real refraction in Chromium browsers via an SVG filter; a
 * clean frosted glass everywhere else.
 */
export function LiquidGlass({ refraction = 24, blur = 6, as: Tag = "div", className, style, children, ...props }: LiquidGlassProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <Tag
      className={cn("relative isolate overflow-hidden rounded-3xl text-white shadow-[0_8px_32px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(255_255_255/0.15),inset_1px_0_0_rgb(255_255_255/0.2)]", className)}
      style={{ ...style }}
      {...props}
    >
      <svg aria-hidden className="absolute size-0">
        <filter id={`lg-${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="3" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale={refraction} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {/* Two layers: browsers that can't use an SVG backdrop filter ignore the first and still get the frost. */}
      <span aria-hidden className="absolute inset-0 -z-10" style={{ backdropFilter: `url(#lg-${id})` }} />
      <span aria-hidden className="absolute inset-0 -z-10 bg-white/10" style={{ backdropFilter: `blur(${blur}px) saturate(1.6)`, WebkitBackdropFilter: `blur(${blur}px) saturate(1.6)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[radial-gradient(120%_80%_at_20%_0%,rgb(255_255_255/0.35),transparent_45%),radial-gradient(80%_60%_at_100%_100%,rgb(255_255_255/0.15),transparent_50%)]" />
      {children}
    </Tag>
  );
}
