import type * as React from "react";
import { Children } from "react";
import { cn } from "@/lib/utils";

export interface Marquee3DProps {
  /** Tiles: screenshots, logos or cards. Repeated to fill the columns. */
  children: React.ReactNode;
  /**
   * Number of columns.
   * @default 4
   */
  columns?: number;
  /**
   * Seconds per loop.
   * @default 40
   */
  duration?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A tilted wall of tiles with columns scrolling in opposite directions, for showing off lots
 * of screenshots or templates at once. Pure CSS; still with reduced motion.
 */
export function Marquee3D({ children, columns = 4, duration = 40, className }: Marquee3DProps) {
  const items = Children.toArray(children);
  const cols = Array.from({ length: columns }, (_, c) => items.filter((_, i) => i % columns === c));
  return (
    <div className={cn("relative overflow-hidden [perspective:900px]", className)} aria-hidden>
      <style>{`@keyframes m3d-up{from{transform:translateY(0)}to{transform:translateY(-50%)}}@keyframes m3d-down{from{transform:translateY(-50%)}to{transform:translateY(0)}}`}</style>
      <div className="absolute left-1/2 top-1/2 grid w-[140%] gap-4 [transform:translate(-50%,-50%)_rotateX(42deg)_rotateZ(-28deg)]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {cols.map((col, c) => (
          <div key={c} className="overflow-visible">
            <div className={cn("grid gap-4", c % 2 ? "motion-safe:animate-[m3d-down_var(--m3d)_linear_infinite]" : "motion-safe:animate-[m3d-up_var(--m3d)_linear_infinite]")} style={{ ["--m3d" as string]: `${duration + c * 4}s` }}>
              {[...col, ...col, ...col, ...col].map((it, i) => (
                <div key={i} className="overflow-hidden rounded-xl shadow-lg ring-1 ring-black/5 dark:ring-white/10">
                  {it}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,var(--background)_100%)]" />
    </div>
  );
}
