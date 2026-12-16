"use client";

import { useState } from "react";
import { ChevronUp, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  /** Column id this item sits in. */
  column: string;
  tags?: string[];
  votes?: number;
  comments?: number;
}

export interface RoadmapColumn {
  id: string;
  title: string;
  /** e.g. "This month" */
  hint?: string;
  /** CSS colour for the column dot. */
  color?: string;
}

export interface RoadmapProps {
  columns: RoadmapColumn[];
  items: RoadmapItem[];
  /** Called when someone upvotes; omit to hide voting. */
  onVote?: (item: RoadmapItem) => void;
  /** Ids the viewer has voted for. */
  voted?: string[];
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A public roadmap in Now, Next and Later columns (or any columns you like), with tags and
 * upvotes so people can tell you what matters to them. Filter by tag.
 */
export function Roadmap({ columns, items, onVote, voted = [], className }: RoadmapProps) {
  const tags = Array.from(new Set(items.flatMap((i) => i.tags ?? [])));
  const [tag, setTag] = useState<string | null>(null);
  const shown = items.filter((i) => !tag || i.tags?.includes(tag));

  return (
    <div className={cn("grid w-full gap-4", className)}>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
          {[null, ...tags].map((t) => (
            <button key={t ?? "all"} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors", tag === t ? "border-foreground bg-foreground text-background" : "hover:bg-accent")}>
              {t ?? "All"}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((c) => {
          const list = shown.filter((i) => i.column === c.id).sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
          return (
            <section key={c.id} aria-label={c.title} className="grid content-start gap-2 rounded-2xl bg-muted/40 p-3">
              <header className="flex items-center gap-2 px-1 pb-1">
                <span className="size-2 rounded-full" style={{ background: c.color ?? "var(--primary)" }} />
                <h3 className="text-sm font-semibold">{c.title}</h3>
                {c.hint && <span className="text-xs text-muted-foreground">{c.hint}</span>}
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">{list.length}</span>
              </header>
              {list.map((i) => {
                const mine = voted.includes(i.id);
                return (
                  <article key={i.id} className="flex gap-3 rounded-xl border bg-card p-3 shadow-xs">
                    {onVote && (
                      <button type="button" aria-pressed={mine} aria-label={`Upvote ${i.title}, ${i.votes ?? 0} votes`} onClick={() => onVote(i)} className={cn("flex h-12 w-10 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-medium tabular-nums transition-colors", mine ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent")}>
                        <ChevronUp className="size-4" />
                        {i.votes ?? 0}
                      </button>
                    )}
                    <div className="grid min-w-0 flex-1 content-start gap-1">
                      <p className="text-sm font-medium leading-snug">{i.title}</p>
                      {i.description && <p className="text-xs leading-relaxed text-muted-foreground">{i.description}</p>}
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {i.tags?.map((t) => (
                          <span key={t} className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {t}
                          </span>
                        ))}
                        {i.comments ? (
                          <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
                            <MessageSquare className="size-3" /> {i.comments}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
              {list.length === 0 && <p className="px-1 py-4 text-center text-xs text-muted-foreground">Nothing here</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
