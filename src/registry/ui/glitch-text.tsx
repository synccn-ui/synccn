import type * as React from "react";
import { cn } from "@/lib/utils";

export interface GlitchTextProps {
  children: string;
  /**
   * "always" glitches on a loop; "hover" only while hovered.
   * @default "always"
   */
  trigger?: "always" | "hover";
  /**
   * Seconds per glitch cycle.
   * @default 2.5
   */
  speed?: number;
  /** Element to render. */
  as?: React.ElementType;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Text that jitters into red and cyan slices like a broken screen. Pure CSS, renders on the
 * server, and stays still with reduced motion.
 */
export function GlitchText({ children, trigger = "always", speed = 2.5, as: Tag = "span", className }: GlitchTextProps) {
  const run = trigger === "always" ? "motion-safe:[&>.gl]:[animation-play-state:running]" : "hover:[&>.gl]:[animation-play-state:running]";
  return (
    <Tag className={cn("group relative inline-block", run, className)} style={{ ["--gl-speed" as string]: `${speed}s` }}>
      <style>{`@keyframes gl-a{0%,100%{clip-path:inset(0 0 100% 0);transform:none}8%{clip-path:inset(12% 0 60% 0);transform:translate(-3px,-1px)}12%{clip-path:inset(55% 0 20% 0);transform:translate(3px,1px)}16%{clip-path:inset(30% 0 45% 0);transform:translate(-2px,0)}20%{clip-path:inset(0 0 100% 0)}}@keyframes gl-b{0%,100%{clip-path:inset(100% 0 0 0);transform:none}9%{clip-path:inset(65% 0 10% 0);transform:translate(3px,1px)}13%{clip-path:inset(20% 0 62% 0);transform:translate(-3px,-1px)}17%{clip-path:inset(42% 0 35% 0);transform:translate(2px,0)}21%{clip-path:inset(100% 0 0 0)}}@keyframes gl-c{0%,100%{transform:none}10%{transform:skewX(8deg)}12%{transform:skewX(-4deg)}14%{transform:none}}`}</style>
      <span className="gl inline-block [animation:gl-c_var(--gl-speed)_steps(1)_infinite_paused]">{children}</span>
      <span aria-hidden className="gl pointer-events-none absolute inset-0 text-[oklch(0.65_0.25_25)] [animation:gl-a_var(--gl-speed)_steps(1)_infinite_paused]" style={{ clipPath: "inset(0 0 100% 0)" }}>
        {children}
      </span>
      <span aria-hidden className="gl pointer-events-none absolute inset-0 text-[oklch(0.8_0.14_200)] [animation:gl-b_var(--gl-speed)_steps(1)_infinite_paused]" style={{ clipPath: "inset(100% 0 0 0)" }}>
        {children}
      </span>
    </Tag>
  );
}
