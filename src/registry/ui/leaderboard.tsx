import type * as React from "react";
import { ArrowDown, ArrowUp, Crown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LeaderboardEntry {
  id: string;
  name: string;
  /** Avatar, logo or icon. */
  avatar?: React.ReactNode;
  score: number;
  /** Places moved since last period: positive is up. */
  change?: number;
  /** Second line, e.g. a team. */
  meta?: string;
  /** Marks the viewer's own row. */
  you?: boolean;
}

export interface LeaderboardProps {
  entries: LeaderboardEntry[];
  /** Formats scores. */
  format?: (v: number) => string;
  /** Rows to show before collapsing; the viewer's own row is always shown. @default 10 */
  limit?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const MEDAL = ["bg-amber-400 text-amber-950", "bg-zinc-300 text-zinc-800", "bg-orange-400 text-orange-950"];

/**
 * A ranked list with medals for the top three, a bar for each score, movement since last time,
 * and your own row pinned even when you're not in the top ten.
 */
export function Leaderboard({ entries, format = (v) => v.toLocaleString("en-US"), limit = 10, className }: LeaderboardProps) {
  const ranked = [...entries].sort((a, b) => b.score - a.score).map((e, i) => ({ ...e, rank: i + 1 }));
  const top = ranked[0]?.score || 1;
  const visible = ranked.slice(0, limit);
  const me = ranked.find((e) => e.you);
  const pinned = me && me.rank > limit ? me : null;

  const row = (e: (typeof ranked)[number]) => (
    <li key={e.id} className={cn("grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-xl px-3 py-2", e.you && "bg-primary/10 ring-1 ring-primary/30")}>
      <span className={cn("grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums", e.rank <= 3 ? MEDAL[e.rank - 1] : "text-muted-foreground")} aria-label={`Rank ${e.rank}`}>
        {e.rank === 1 ? <Crown className="size-3.5" /> : e.rank}
      </span>
      <span className="flex min-w-0 items-center gap-2.5">
        {e.avatar && <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-semibold">{e.avatar}</span>}
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-sm font-medium">{e.name}</span>
            {e.you && <span className="shrink-0 rounded bg-primary/15 px-1 text-[10px] font-semibold uppercase text-primary">You</span>}
            {e.meta && <span className="truncate text-xs text-muted-foreground">{e.meta}</span>}
          </span>
          <span className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className={cn("block h-full rounded-full", e.rank <= 3 ? "bg-primary" : "bg-primary/50")} style={{ width: `${(e.score / top) * 100}%` }} />
          </span>
        </span>
      </span>
      <span className="flex items-center gap-2 text-right">
        <span className="text-sm font-semibold tabular-nums">{format(e.score)}</span>
        {e.change !== undefined && (
          <span className={cn("flex w-8 items-center justify-end gap-0.5 text-[11px] tabular-nums", e.change > 0 ? "text-success" : e.change < 0 ? "text-destructive" : "text-muted-foreground")} aria-label={e.change ? `${e.change > 0 ? "Up" : "Down"} ${Math.abs(e.change)}` : "No change"}>
            {e.change > 0 ? <ArrowUp className="size-3" /> : e.change < 0 ? <ArrowDown className="size-3" /> : <Minus className="size-3" />}
            {e.change ? Math.abs(e.change) : ""}
          </span>
        )}
      </span>
    </li>
  );

  return (
    <ol className={cn("grid w-full gap-1", className)} aria-label="Leaderboard">
      {visible.map(row)}
      {pinned && (
        <>
          <li aria-hidden className="py-1 text-center text-xs text-muted-foreground">
            ···
          </li>
          {row(pinned)}
        </>
      )}
    </ol>
  );
}
