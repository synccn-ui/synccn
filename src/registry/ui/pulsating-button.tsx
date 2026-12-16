import type * as React from "react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface PulsatingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Pulse colour.
   * @default "var(--primary)"
   */
  pulseColor?: string;
  /**
   * Seconds per pulse.
   * @default 1.6
   */
  duration?: number;
}

/**
 * A button with a soft ring that keeps pulsing outward, to draw the eye to one action such
 * as "Start trial" or "Join call". Still with reduced motion.
 */
export const PulsatingButton = forwardRef<HTMLButtonElement, PulsatingButtonProps>(function PulsatingButton({ pulseColor = "var(--primary)", duration = 1.6, className, children, style, ...props }, ref) {
  return (
    <button
      ref={ref}
      className={cn("relative inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-50 [&_svg]:size-4", className)}
      style={{ ["--pulse" as string]: pulseColor, ["--pd" as string]: `${duration}s`, ...style }}
      {...props}
    >
      <style>{`@keyframes pulse-ring{0%{box-shadow:0 0 0 0 color-mix(in oklch,var(--pulse) 60%,transparent)}70%{box-shadow:0 0 0 12px color-mix(in oklch,var(--pulse) 0%,transparent)}100%{box-shadow:0 0 0 0 transparent}}`}</style>
      <span aria-hidden className="absolute inset-0 rounded-[inherit] motion-safe:animate-[pulse-ring_var(--pd)_ease-out_infinite]" />
      {children}
    </button>
  );
});
