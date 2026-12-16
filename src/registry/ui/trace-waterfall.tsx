"use client";

import { useMemo, useState } from "react";
import { Bot, Brain, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TraceSpan {
  id: string;
  /** Parent span id; top-level spans have none. */
  parent?: string;
  name: string;
  kind: "agent" | "llm" | "tool";
  /** Start, in milliseconds from the start of the run. */
  start: number;
  /** Length in milliseconds. */
  duration: number;
  tokens?: number;
  cost?: number;
  /** Shows the span in red. */
  error?: boolean;
  /** Anything else to show when selected, e.g. the model or arguments. */
  detail?: string;
}

export interface TraceWaterfallProps {
  spans: TraceSpan[];
  /** Extra classes for the root element. */
  className?: string;
}

const KIND = {
  agent: { icon: Bot, bar: "bg-[oklch(0.62_0.15_250)]", label: "Agent" },
  llm: { icon: Brain, bar: "bg-[oklch(0.65_0.16_290)]", label: "Model call" },
  tool: { icon: Wrench, bar: "bg-[oklch(0.7_0.14_170)]", label: "Tool call" },
};
const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}s` : `${Math.round(n)}ms`);

/**
 * A timeline of an agent run, like the network tab in browser devtools: every model call, tool
 * call and sub-agent as a bar, nested under its parent, with the slowest call marked.
 */
export function TraceWaterfall({ spans, className }: TraceWaterfallProps) {
  const [sel, setSel] = useState<string | null>(null);
  const end = Math.max(1, ...spans.map((s) => s.start + s.duration));
  const ordered = useMemo(() => {
    const kids = (p?: string) => spans.filter((s) => s.parent === p).sort((a, b) => a.start - b.start);
    const out: { s: TraceSpan; depth: number }[] = [];
    const walk = (p: string | undefined, d: number) => kids(p).forEach((s) => (out.push({ s, depth: d }), walk(s.id, d + 1)));
    walk(undefined, 0);
    return out;
  }, [spans]);
  const slowest = spans.filter((s) => s.kind !== "agent").reduce<TraceSpan | null>((a, s) => (!a || s.duration > a.duration ? s : a), null);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const picked = spans.find((s) => s.id === sel);
  const totals = spans.reduce((a, s) => ({ tokens: a.tokens + (s.tokens ?? 0), cost: a.cost + (s.cost ?? 0) }), { tokens: 0, cost: 0 });

  return (
    <div className={cn("w-full overflow-hidden rounded-2xl border bg-card text-sm", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          <span className="font-medium text-foreground">{ms(end)}</span> total
        </span>
        <span>
          <span className="font-medium text-foreground">{totals.tokens.toLocaleString("en-US")}</span> tokens
        </span>
        <span>
          <span className="font-medium text-foreground">${totals.cost.toFixed(3)}</span>
        </span>
        <span className="ml-auto flex gap-3">
          {Object.values(KIND).map((k) => (
            <span key={k.label} className="flex items-center gap-1">
              <span className={cn("size-2 rounded-sm", k.bar)} /> {k.label}
            </span>
          ))}
        </span>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[30rem]">
          <div className="grid grid-cols-[minmax(8.5rem,34%)_1fr] border-b text-[11px] text-muted-foreground">
            <span className="px-4 py-1.5">Span</span>
            <span className="relative h-6">
              {ticks.map((t) => (
                <span key={t} className="absolute top-1.5 -translate-x-1/2 tabular-nums first:translate-x-0 last:-translate-x-full" style={{ left: `${t * 100}%` }}>
                  {ms(end * t)}
                </span>
              ))}
            </span>
          </div>
          <ul role="list">
            {ordered.map(({ s, depth }) => {
              const k = KIND[s.kind];
              const isSlow = slowest?.id === s.id;
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setSel(sel === s.id ? null : s.id)} aria-pressed={sel === s.id} aria-label={`${s.name}, ${k.label}, starts at ${ms(s.start)}, takes ${ms(s.duration)}${isSlow ? ", slowest call" : ""}`} className={cn("grid w-full grid-cols-[minmax(8.5rem,34%)_1fr] items-center text-left transition-colors hover:bg-accent/50", sel === s.id && "bg-accent")}>
                    <span className="flex min-w-0 items-center gap-1.5 py-1.5 pr-2" style={{ paddingLeft: 16 + depth * 16 }}>
                      <k.icon className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className={cn("truncate text-[13px]", s.error && "text-destructive")}>{s.name}</span>
                      {isSlow && <span className="shrink-0 rounded bg-warning/20 px-1 text-[10px] font-medium text-amber-700 dark:text-warning">slowest</span>}
                    </span>
                    <span className="relative h-7 border-l" style={{ backgroundImage: "linear-gradient(90deg, var(--border) 1px, transparent 1px)", backgroundSize: "25% 100%" }}>
                      <span className={cn("absolute top-1/2 h-3.5 -translate-y-1/2 rounded-[3px]", s.error ? "bg-destructive" : k.bar, isSlow && "ring-2 ring-warning")} style={{ left: `${(s.start / end) * 100}%`, width: `max(3px, ${(s.duration / end) * 100}%)` }} />
                      <span className="absolute top-1/2 -translate-y-1/2 pl-1.5 text-[10px] tabular-nums text-muted-foreground" style={{ left: `min(calc(${((s.start + s.duration) / end) * 100}% ), calc(100% - 3rem))` }}>
                        {ms(s.duration)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {picked && (
        <dl className="grid animate-in grid-cols-2 gap-x-6 gap-y-1 border-t bg-muted/30 px-4 py-3 text-xs sm:grid-cols-4">
          {[
            ["Span", picked.name],
            ["Duration", ms(picked.duration)],
            ["Tokens", picked.tokens?.toLocaleString("en-US") ?? "—"],
            ["Cost", picked.cost !== undefined ? `$${picked.cost.toFixed(4)}` : "—"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="truncate font-medium">{v}</dd>
            </div>
          ))}
          {picked.detail && <p className="col-span-full mt-1 font-mono text-[11px] text-muted-foreground">{picked.detail}</p>}
        </dl>
      )}
    </div>
  );
}
