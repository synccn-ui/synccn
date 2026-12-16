import type * as React from "react";
import { cn } from "@/lib/utils";

export interface WaveTextProps {
  children: string;
  /** "hover" waves when hovered, "always" loops. @default "hover" */
  trigger?: "hover" | "always";
  /**
   * How high letters jump, in em.
   * @default 0.25
   */
  height?: number;
  /** Element to render. */
  as?: React.ElementType;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Letters that rise and fall one after another like a wave. Pure CSS, reads as one word to
 * screen readers, and stays still with reduced motion.
 */
export function WaveText({ children, trigger = "hover", height = 0.25, as: Tag = "span", className }: WaveTextProps) {
  const chars = Array.from(children);
  return (
    <Tag className={cn("group inline-block", className)} aria-label={children} style={{ ["--wave-h" as string]: `-${height}em` }}>
      <style>{`@keyframes wave-up{0%,100%{transform:translateY(0)}40%{transform:translateY(var(--wave-h))}}`}</style>
      {chars.map((c, i) => (
        <span
          key={i}
          aria-hidden
          className={cn("inline-block", trigger === "always" ? "motion-safe:animate-[wave-up_1.4s_ease-in-out_infinite]" : "motion-safe:group-hover:animate-[wave-up_0.7s_ease-in-out]")}
          style={{ animationDelay: `${i * (trigger === "always" ? 0.08 : 0.035)}s` }}
        >
          {c === " " ? " " : c}
        </span>
      ))}
    </Tag>
  );
}
