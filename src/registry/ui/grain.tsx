import { cn } from "@/lib/utils";

export interface GrainProps {
  /**
   * Strength from 0 to 1.
   * @default 0.18
   */
  opacity?: number;
  /**
   * Grain size; lower is finer.
   * @default 0.8
   */
  frequency?: number;
  /** Animates the grain like film. Off with reduced motion. */
  animated?: boolean;
  /** Extra classes; place it inside a relative parent. */
  className?: string;
}

/**
 * A film-grain noise overlay that takes the flat, plasticky look off gradients and hero
 * backgrounds. One tiny inline SVG, no image files.
 */
export function Grain({ opacity = 0.18, frequency = 0.8, animated, className }: GrainProps) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.2 -0.1'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`;
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 z-10 mix-blend-overlay", animated && "motion-safe:animate-[grain-shift_0.9s_steps(6)_infinite]", className)}
      style={{ opacity, backgroundImage: `url("data:image/svg+xml,${svg.replace(/#/g, "%23").replace(/"/g, "'")}")`, backgroundSize: "220px 220px" }}
    >
      {animated && <style>{`@keyframes grain-shift{0%{background-position:0 0}20%{background-position:-60px 40px}40%{background-position:30px -70px}60%{background-position:-90px -20px}80%{background-position:50px 80px}100%{background-position:0 0}}`}</style>}
    </span>
  );
}
