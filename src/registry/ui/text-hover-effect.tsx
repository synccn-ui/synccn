"use client";

import type * as React from "react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TextHoverEffectProps {
  /** Short text, one word works best. */
  text: string;
  /**
   * Colours revealed under the pointer.
   * @default ["oklch(0.8 0.16 85)", "oklch(0.7 0.2 20)", "oklch(0.65 0.2 300)", "oklch(0.7 0.15 230)", "oklch(0.75 0.17 150)"]
   */
  colors?: string[];
  /** Extra classes for the SVG. */
  className?: string;
}

/**
 * Big outlined text that draws itself in, then lights up in colour wherever the pointer is.
 * One SVG with a moving radial mask, crisp at any size. Great for footers and heroes.
 */
export function TextHoverEffect({ text, colors = ["oklch(0.8 0.16 85)", "oklch(0.7 0.2 20)", "oklch(0.65 0.2 300)", "oklch(0.7 0.15 230)", "oklch(0.75 0.17 150)"], className }: TextHoverEffectProps) {
  const svg = useRef<SVGSVGElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [hover, setHover] = useState(false);
  const uid = useId().replace(/:/g, "");

  const move = (e: React.PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <svg
      ref={svg}
      viewBox="0 0 300 100"
      role="img"
      aria-label={text}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerMove={move}
      className={cn("w-full select-none", className)}
    >
      <style>{`@keyframes thx-draw{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}`}</style>
      <defs>
        <linearGradient id={`${uid}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="0">
          {colors.map((c, i) => (
            <stop key={i} offset={`${(i / Math.max(1, colors.length - 1)) * 100}%`} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${uid}-r`} gradientUnits="userSpaceOnUse" r="70" cx={pos.x * 3} cy={pos.y}>
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>
        <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="100">
          <rect width="300" height="100" fill={`url(#${uid}-r)`} />
        </mask>
      </defs>
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" strokeWidth="0.4" className="fill-transparent stroke-border font-sans text-7xl font-bold" style={{ opacity: hover ? 0.7 : 0, transition: "opacity .3s" }}>
        {text}
      </text>
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.4"
        className="fill-transparent stroke-foreground/60 font-sans text-7xl font-bold motion-safe:animate-[thx-draw_3s_ease-in-out_forwards]"
        style={{ strokeDasharray: 1000 }}
      >
        {text}
      </text>
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" stroke={`url(#${uid}-g)`} strokeWidth="0.7" mask={`url(#${uid}-m)`} className="fill-transparent font-sans text-7xl font-bold" style={{ opacity: hover ? 1 : 0, transition: "opacity .3s" }}>
        {text}
      </text>
    </svg>
  );
}
