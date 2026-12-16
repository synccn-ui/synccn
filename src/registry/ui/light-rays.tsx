import type * as React from "react";
import { cn } from "@/lib/utils";

export interface LightRaysProps {
  /**
   * Number of rays.
   * @default 7
   */
  count?: number;
  /**
   * Colour of the light.
   * @default "oklch(0.85 0.08 230)"
   */
  color?: string;
  /**
   * Seconds for one slow sway.
   * @default 12
   */
  speed?: number;
  /** Extra classes for the root element. */
  className?: string;
  /** Content shown under the light. */
  children?: React.ReactNode;
}

/**
 * Soft beams of light falling from the top edge and slowly swaying, like a spotlight on
 * stage. Pure CSS (blurred gradients), so it renders on the server and costs almost nothing.
 */
export function LightRays({ count = 7, color = "oklch(0.85 0.08 230)", speed = 12, className, children }: LightRaysProps) {
  // Deterministic spread, so the server and browser draw the same rays.
  const rays = Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return { left: 10 + t * 80, rotate: -28 + t * 56, width: 6 + ((i * 7) % 5) * 2, delay: -((i * 2.3) % speed), opacity: 0.25 + ((i * 13) % 5) * 0.08 };
  });
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <style>{`@keyframes ray-sway{0%,100%{transform:translateX(-50%) rotate(var(--r))}50%{transform:translateX(-50%) rotate(calc(var(--r) + 6deg))}}@keyframes ray-pulse{0%,100%{opacity:var(--o)}50%{opacity:calc(var(--o) * .55)}}`}</style>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,white,transparent_85%)]">
        {rays.map((r, i) => (
          <span
            key={i}
            className="absolute -top-[10%] h-[130%] origin-top rounded-full blur-2xl motion-safe:animate-[ray-sway_var(--s)_ease-in-out_infinite,ray-pulse_calc(var(--s)*0.7)_ease-in-out_infinite]"
            style={
              {
                left: `${r.left}%`,
                width: `${r.width}%`,
                "--r": `${r.rotate}deg`,
                "--o": r.opacity,
                "--s": `${speed}s`,
                opacity: r.opacity,
                transform: `translateX(-50%) rotate(${r.rotate}deg)`,
                animationDelay: `${r.delay}s, ${r.delay}s`,
                background: `linear-gradient(to bottom, ${color}, transparent)`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      {children}
    </div>
  );
}
