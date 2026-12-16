import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PagerLink {
  title: string;
  href: string;
  /** Small text above the title. Defaults to "Previous" or "Next". */
  label?: string;
}

export interface PagerProps {
  prev?: PagerLink;
  next?: PagerLink;
  /** Extra classes for the root element. */
  className?: string;
}

/** Previous and next links at the bottom of a docs page or article, with the page titles. */
export function Pager({ prev, next, className }: PagerProps) {
  const card = "group grid gap-1 rounded-xl border p-4 transition-colors hover:border-foreground/25 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30";
  return (
    <nav aria-label="Pages" className={cn("grid w-full gap-3 sm:grid-cols-2", className)}>
      {prev ? (
        <a href={prev.href} rel="prev" className={card}>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" /> {prev.label ?? "Previous"}
          </span>
          <span className="font-medium">{prev.title}</span>
        </a>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next && (
        <a href={next.href} rel="next" className={cn(card, "text-right")}>
          <span className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
            {next.label ?? "Next"} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="font-medium">{next.title}</span>
        </a>
      )}
    </nav>
  );
}
