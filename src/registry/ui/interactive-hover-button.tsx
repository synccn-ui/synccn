import type * as React from "react";
import { forwardRef } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InteractiveHoverButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon that slides in on hover. Defaults to an arrow. */
  icon?: React.ReactNode;
}

/**
 * A pill button with a dot that grows to fill it on hover, while the label slides out and an
 * arrow slides in. Simple, tactile call to action.
 */
export const InteractiveHoverButton = forwardRef<HTMLButtonElement, InteractiveHoverButtonProps>(function InteractiveHoverButton({ icon, className, children, ...props }, ref) {
  return (
    <button ref={ref} className={cn("group relative inline-flex h-11 min-w-36 items-center justify-center overflow-hidden rounded-full border bg-background px-6 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40", className)} {...props}>
      <span aria-hidden className="absolute left-5 top-1/2 size-2 -translate-y-1/2 rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(.6,0,.3,1)] group-hover:scale-[60] group-focus-visible:scale-[60]" />
      <span className="relative inline-block pl-3 transition-[transform,opacity] duration-300 group-hover:translate-x-12 group-hover:opacity-0 group-focus-visible:translate-x-12 group-focus-visible:opacity-0">{children}</span>
      <span aria-hidden className="absolute inset-0 z-10 flex -translate-x-12 items-center justify-center gap-2 text-primary-foreground opacity-0 transition-[transform,opacity] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        {children}
        {icon ?? <ArrowRight className="size-4" />}
      </span>
    </button>
  );
});
