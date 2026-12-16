import type * as React from "react";
import { cn } from "@/lib/utils";

export interface RainbowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * "default" is dark with a rainbow edge and glow; "outline" is light with the same edge.
   * @default "default"
   */
  variant?: "default" | "outline";
  /** Content to render. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/** Call-to-action button with a slowly flowing rainbow border and a soft rainbow glow underneath. Pure CSS. */
export function RainbowButton({ variant = "default", className, children, ...props }: RainbowButtonProps) {
  const rainbow = "linear-gradient(90deg, oklch(0.7 0.2 20), oklch(0.8 0.16 85), oklch(0.75 0.17 150), oklch(0.7 0.15 230), oklch(0.65 0.2 300), oklch(0.7 0.2 20))";
  const fill = variant === "default" ? "oklch(0.18 0 0)" : "var(--background)";
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "group/rb relative inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-transparent px-6 text-sm font-semibold transition-transform duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        "motion-safe:animate-[rainbow_4s_linear_infinite] [background-size:200%_100%]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        variant === "default" ? "text-white" : "text-foreground",
        className
      )}
      style={{ background: `linear-gradient(${fill}, ${fill}) padding-box, ${rainbow} border-box`, backgroundSize: "100% 100%, 200% 100%" }}
    >
      <style>{`@keyframes rainbow{to{background-position:0 0,-200% 0}}@keyframes rainbow-glow{to{background-position:-200% 0}}`}</style>
      <span
        aria-hidden
        className="absolute bottom-[-20%] left-1/2 -z-10 h-1/3 w-4/5 -translate-x-1/2 opacity-70 blur-[14px] motion-safe:animate-[rainbow-glow_4s_linear_infinite] group-hover/rb:opacity-100"
        style={{ background: rainbow, backgroundSize: "200% 100%" }}
      />
      {children}
    </button>
  );
}
