import type * as React from "react";
import { cn } from "@/lib/utils";

export interface NeonCardProps {
  /**
   * The two colours of the glowing border.
   * @default ["oklch(0.7 0.25 340)", "oklch(0.78 0.15 210)"]
   */
  colors?: [string, string];
  /**
   * Border width in pixels.
   * @default 2
   */
  borderWidth?: number;
  /** Content to render. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/** A card with a glowing two-colour neon border that slowly shifts, plus a soft halo behind it. Pure CSS. */
export function NeonCard({ colors = ["oklch(0.7 0.25 340)", "oklch(0.78 0.15 210)"], borderWidth = 2, children, className }: NeonCardProps) {
  const grad = `linear-gradient(120deg, ${colors[0]}, ${colors[1]}, ${colors[0]})`;
  return (
    <div className={cn("relative isolate rounded-2xl", className)} style={{ padding: borderWidth }}>
      <style>{`@keyframes neon-shift{to{background-position:200% 50%}}`}</style>
      <div aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] motion-safe:animate-[neon-shift_6s_linear_infinite]" style={{ background: grad, backgroundSize: "200% 200%" }} />
      <div aria-hidden className="absolute inset-0 -z-20 rounded-[inherit] opacity-60 blur-2xl motion-safe:animate-[neon-shift_6s_linear_infinite]" style={{ background: grad, backgroundSize: "200% 200%" }} />
      <div className="relative h-full rounded-[calc(1rem-2px)] bg-card p-6">{children}</div>
    </div>
  );
}
