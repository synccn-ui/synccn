import type * as React from "react";
import { cn } from "@/lib/utils";

export interface MovingBorderProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Seconds for the light to go once around.
   * @default 3
   */
  duration?: number;
  /**
   * Colour of the travelling light.
   * @default "oklch(0.75 0.15 230)"
   */
  color?: string;
  /** Content to render. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Pill button with a point of light that travels around its border. Uses an animated CSS
 * custom property, so there's no JavaScript running. Stops for reduced motion.
 */
export function MovingBorder({ duration = 3, color = "oklch(0.75 0.15 230)", className, children, style, ...props }: MovingBorderProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "relative inline-flex h-11 items-center justify-center gap-2 rounded-full border border-transparent px-6 text-sm font-medium text-foreground transition-transform active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        "motion-safe:animate-[mb-spin_var(--mb-d)_linear_infinite] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
      style={
        {
          "--mb-d": `${duration}s`,
          background: `linear-gradient(var(--card), var(--card)) padding-box, conic-gradient(from var(--mb-angle), var(--border) 0deg, var(--border) 250deg, ${color} 320deg, var(--border) 360deg) border-box`,
          ...style,
        } as React.CSSProperties
      }
    >
      <style>{`@property --mb-angle{syntax:"<angle>";initial-value:0deg;inherits:false}@keyframes mb-spin{to{--mb-angle:360deg}}`}</style>
      {children}
    </button>
  );
}
