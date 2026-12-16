import { cn } from "@/lib/utils";

export interface BulletChartProps {
  label: string;
  /** e.g. "this quarter" */
  sublabel?: string;
  value: number;
  /** The goal, drawn as a marker. */
  target?: number;
  /** Upper bounds of the qualitative bands, e.g. [poor, ok, good]. The last is the axis max. */
  ranges: number[];
  format?: (v: number) => string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A compact gauge for one measure against its target and bands (poor, okay, good), as in a
 * KPI dashboard. Fits many in a small space, unlike a dial.
 */
export function BulletChart({ label, sublabel, value, target, ranges, format = (v) => v.toLocaleString("en-US"), className }: BulletChartProps) {
  const max = Math.max(...ranges, value, target ?? 0);
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  const hit = target === undefined || value >= target;
  return (
    <div className={cn("grid w-full grid-cols-[minmax(6rem,9rem)_1fr_auto] items-center gap-3", className)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${format(value)}${target !== undefined ? ` of a ${format(target)} target` : ""}`}>
      <span className="grid text-right leading-tight">
        <span className="truncate text-sm font-medium">{label}</span>
        {sublabel && <span className="truncate text-[11px] text-muted-foreground">{sublabel}</span>}
      </span>
      <span className="relative h-6" aria-hidden>
        {[...ranges].sort((a, b) => b - a).map((r, i, arr) => (
          <span key={r} className="absolute inset-y-0 left-0 rounded-[3px] bg-foreground" style={{ width: pct(r), opacity: 0.06 + (arr.length - 1 - i) * 0.06 }} />
        ))}
        <span className={cn("absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-[2px] transition-[width] duration-700", hit ? "bg-primary" : "bg-warning")} style={{ width: pct(value) }} />
        {target !== undefined && <span className="absolute inset-y-0.5 w-[3px] -translate-x-1/2 rounded-full bg-foreground" style={{ left: pct(target) }} />}
      </span>
      <span className="w-16 text-sm font-semibold tabular-nums">{format(value)}</span>
    </div>
  );
}
