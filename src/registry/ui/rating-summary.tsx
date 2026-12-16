import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RatingSummaryProps {
  /** How many ratings each star level got, from 5 stars down to 1: [n5, n4, n3, n2, n1]. */
  counts: [number, number, number, number, number];
  /** Called with a star level when its row is clicked, e.g. to filter reviews. */
  onSelect?: (stars: number) => void;
  /** The selected star level, highlighted. */
  selected?: number | null;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The average score, stars and a bar per star level, as on app store and product pages.
 * Rows can act as filters.
 */
export function RatingSummary({ counts, onSelect, selected, className }: RatingSummaryProps) {
  const total = counts.reduce((a, b) => a + b, 0);
  const avg = total ? counts.reduce((a, n, i) => a + n * (5 - i), 0) / total : 0;
  const Row = onSelect ? "button" : "div";
  return (
    <div className={cn("flex w-full max-w-md flex-wrap items-center gap-6", className)}>
      <div className="grid justify-items-center gap-1">
        <span className="text-5xl font-semibold tracking-tight tabular-nums">{avg.toFixed(1)}</span>
        <span className="relative inline-flex" role="img" aria-label={`${avg.toFixed(1)} out of 5 stars`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="size-4 fill-muted text-muted" />
          ))}
          <span className="absolute inset-0 flex overflow-hidden" style={{ width: `${(avg / 5) * 100}%` }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="size-4 shrink-0 fill-amber-400 text-amber-400" />
            ))}
          </span>
        </span>
        <span className="text-xs text-muted-foreground">{total.toLocaleString("en-US")} ratings</span>
      </div>
      <div className="grid min-w-48 flex-1 gap-1">
        {counts.map((n, i) => {
          const stars = 5 - i;
          const pct = total ? (n / total) * 100 : 0;
          return (
            <Row
              key={stars}
              {...(onSelect ? { type: "button" as const, onClick: () => onSelect(stars), "aria-pressed": selected === stars } : {})}
              aria-label={`${stars} stars: ${n} ratings, ${Math.round(pct)}%`}
              className={cn("grid grid-cols-[1.5rem_1fr_2.5rem] items-center gap-2 rounded-md px-1 py-0.5 text-xs", onSelect && "transition-colors hover:bg-accent", selected === stars && "bg-accent", selected && selected !== stars && "opacity-50")}
            >
              <span className="flex items-center gap-0.5 tabular-nums text-muted-foreground">
                {stars}
                <Star className="size-3 fill-current" />
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-right tabular-nums text-muted-foreground">{Math.round(pct)}%</span>
            </Row>
          );
        })}
      </div>
    </div>
  );
}
