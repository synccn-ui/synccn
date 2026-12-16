"use client";

import type * as React from "react";
import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, MessageSquareText, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { Kbd } from "@/registry/ui/kbd";

export type EditDecision = "accept" | "reject";

export interface EditHunk {
  /** Position among the hunks, from 0. */
  index: number;
  /** Lines taken out. */
  removed: string[];
  /** Lines put in. */
  added: string[];
}

type Segment = { type: "same"; lines: string[] } | ({ type: "hunk" } & EditHunk);

/** Line diff of two texts, grouped into unchanged runs and hunks of removed and added lines. */
export function diffHunks(original: string, suggested: string): Segment[] {
  const A = original.split("\n");
  const B = suggested.split("\n");
  const L = Array.from({ length: A.length + 1 }, () => new Uint32Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Segment[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  let index = 0;
  const flush = () => {
    if (removed.length || added.length) out.push({ type: "hunk", index: index++, removed, added });
    removed = [];
    added = [];
  };
  let i = 0;
  let j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) {
      flush();
      const last = out[out.length - 1];
      if (last?.type === "same") last.lines.push(A[i]);
      else out.push({ type: "same", lines: [A[i]] });
      i++;
      j++;
    } else if (j < B.length && (i >= A.length || L[i][j + 1] >= L[i + 1][j])) added.push(B[j++]);
    else removed.push(A[i++]);
  }
  flush();
  return out;
}

export interface SuggestedEditsProps {
  /** The text before the suggestion. */
  original: string;
  /** The text the AI suggests. */
  suggested: string;
  /** Why each change was made, by hunk order. Shown under the change. */
  reasons?: (React.ReactNode | undefined)[];
  /** Called with the merged text whenever a change is accepted, rejected or undone. Undecided changes keep the original. */
  onChange?: (text: string) => void;
  /** Called with the final text once every change has been decided. */
  onResolve?: (text: string) => void;
  /** Shown in the header, e.g. a filename. */
  title?: React.ReactNode;
  /**
   * Unchanged runs longer than this fold away, keeping this many lines on each side.
   * @default 3
   */
  context?: number;
  /**
   * Use a monospace font, for code.
   * @default true
   */
  mono?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const lineCls = "flex min-w-max whitespace-pre px-3";
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/**
 * Track-changes review for AI-suggested edits to text or code. Each change can be accepted or
 * rejected on its own, or all at once, with keyboard navigation between changes.
 */
export function SuggestedEdits({ original, suggested, reasons, onChange, onResolve, title, context = 3, mono = true, className }: SuggestedEditsProps) {
  const segments = useMemo(() => diffHunks(original, suggested), [original, suggested]);
  const hunks = segments.filter((s): s is Extract<Segment, { type: "hunk" }> => s.type === "hunk");
  const [decided, setDecided] = useState<Record<number, EditDecision>>({});
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const pending = hunks.filter((h) => !decided[h.index]).length;

  const merge = (d: Record<number, EditDecision>) =>
    segments.flatMap((s) => (s.type === "same" ? s.lines : d[s.index] === "accept" ? s.added : s.removed)).join("\n");

  const commit = (next: Record<number, EditDecision>) => {
    setDecided(next);
    const text = merge(next);
    onChange?.(text);
    if (hunks.length && hunks.every((h) => next[h.index])) onResolve?.(text);
  };

  const go = (i: number) => {
    if (!hunks.length) return;
    const k = (i + hunks.length) % hunks.length;
    setActive(k);
    refs.current[k]?.focus();
    refs.current[k]?.scrollIntoView({ block: "nearest" });
  };

  const decide = (i: number, v: EditDecision | null) => {
    const next = { ...decided };
    if (v) next[i] = v;
    else delete next[i];
    commit(next);
    // Move on to the next undecided change.
    if (v) {
      const after = hunks.find((h) => h.index > i && !next[h.index]) ?? hunks.find((h) => !next[h.index]);
      if (after) go(after.index);
    }
  };

  const all = (v: EditDecision) => commit(Object.fromEntries(hunks.map((h) => [h.index, decided[h.index] ?? v])));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if ((!e.altKey && key === "j") || (e.altKey && e.key === "ArrowDown")) {
      e.preventDefault();
      go(active + 1);
      return;
    }
    if ((!e.altKey && key === "k") || (e.altKey && e.key === "ArrowUp")) {
      e.preventDefault();
      go(active - 1);
      return;
    }
    const hunkEl = (e.target as HTMLElement).closest<HTMLElement>("[data-hunk]");
    if (!hunkEl || e.altKey) return;
    const i = Number(hunkEl.dataset.hunk);
    if (key === "a") (e.preventDefault(), decide(i, "accept"));
    else if (key === "r") (e.preventDefault(), decide(i, "reject"));
  };

  const renderSame = (lines: string[], key: number, first: boolean, last: boolean) => {
    const fold = lines.length > context * 2 + 1 && !open[key];
    const head = first ? [] : lines.slice(0, context);
    const tail = last ? [] : lines.slice(lines.length - context);
    const show = (ls: string[]) =>
      ls.map((l, k) => (
        <div key={k} className={cn(lineCls, "text-muted-foreground")}>
          <span className="w-4 shrink-0 select-none" aria-hidden />
          {l || " "}
        </div>
      ));
    if (!fold) return <div key={`s${key}`}>{show(lines)}</div>;
    const hidden = lines.length - head.length - tail.length;
    return (
      <div key={`s${key}`}>
        {show(head)}
        <button
          type="button"
          onClick={() => setOpen((o) => ({ ...o, [key]: true }))}
          className="my-0.5 flex w-full items-center gap-2 bg-muted/50 px-3 py-1 font-sans text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <ChevronDown className="size-3.5" aria-hidden />
          {plural(hidden, "unchanged line")}
        </button>
        {show(tail)}
      </div>
    );
  };

  return (
    <div className={cn("w-full overflow-hidden rounded-xl border bg-card text-sm", className)} onKeyDown={onKeyDown}>
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <div className="mr-auto grid min-w-0">
          {title && <span className="truncate font-medium">{title}</span>}
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {hunks.length === 0 ? "No changes" : pending ? `Change ${active + 1} of ${hunks.length} · ${pending} to review` : `All ${plural(hunks.length, "change")} reviewed`}
          </span>
        </div>
        <div className="flex items-center">
          <button type="button" aria-label="Previous change" disabled={hunks.length < 2} onClick={() => go(active - 1)} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40">
            <ChevronUp className="size-4" />
          </button>
          <button type="button" aria-label="Next change" disabled={hunks.length < 2} onClick={() => go(active + 1)} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40">
            <ChevronDown className="size-4" />
          </button>
        </div>
        <Button size="sm" variant="outline" disabled={!pending} onClick={() => all("reject")}>
          <X /> Reject all
        </Button>
        <Button size="sm" disabled={!pending} onClick={() => all("accept")}>
          <Check /> Accept all
        </Button>
      </div>

      <div className={cn("overflow-x-auto py-2 leading-6 scrollbar-thin", mono ? "font-mono text-[12.5px]" : "text-[13.5px]")}>
        {segments.map((s, k) => {
          if (s.type === "same") return renderSame(s.lines, k, k === 0, k === segments.length - 1);
          const d = decided[s.index];
          const reason = reasons?.[s.index];
          const summary = [s.removed.length && `removes ${plural(s.removed.length, "line")}`, s.added.length && `adds ${plural(s.added.length, "line")}`].filter(Boolean).join(", ");
          return (
            <div
              key={`h${s.index}`}
              ref={(el) => {
                refs.current[s.index] = el;
              }}
              data-hunk={s.index}
              role="group"
              tabIndex={0}
              aria-label={`Change ${s.index + 1} of ${hunks.length}: ${summary}${d ? `, ${d === "accept" ? "accepted" : "rejected"}` : ". Press A to accept, R to reject"}`}
              onFocus={() => setActive(s.index)}
              className={cn(
                "group/hunk relative my-1 border-l-2 outline-none transition-colors",
                active === s.index ? "border-primary bg-muted/30" : "border-transparent",
                "focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              )}
            >
              {d ? (
                <div className={cn(d === "accept" ? "bg-success/8" : "bg-muted/40")}>
                  {(d === "accept" ? s.added : s.removed).map((l, i) => (
                    <div key={i} className={lineCls}>
                      <span className="w-4 shrink-0 select-none" aria-hidden />
                      {l || " "}
                    </div>
                  ))}
                  {d === "accept" && s.added.length === 0 && <div className={cn(lineCls, "font-sans text-xs italic text-muted-foreground")}>{plural(s.removed.length, "line")} removed</div>}
                  {d === "reject" && s.removed.length === 0 && <div className={cn(lineCls, "font-sans text-xs italic text-muted-foreground")}>Addition rejected</div>}
                </div>
              ) : (
                <>
                  {s.removed.map((l, i) => (
                    <div key={`r${i}`} className={cn(lineCls, "bg-destructive/10 text-destructive")}>
                      <span className="w-4 shrink-0 select-none" aria-hidden>
                        −
                      </span>
                      <del className="no-underline">{l || " "}</del>
                    </div>
                  ))}
                  {s.added.map((l, i) => (
                    <div key={`a${i}`} className={cn(lineCls, "bg-success/12 text-success")}>
                      <span className="w-4 shrink-0 select-none" aria-hidden>
                        +
                      </span>
                      <ins className="no-underline">{l || " "}</ins>
                    </div>
                  ))}
                </>
              )}
              <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 font-sans">
                {reason && (
                  <p className="flex min-w-0 flex-1 items-start gap-1.5 text-xs text-muted-foreground">
                    <MessageSquareText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span>{reason}</span>
                  </p>
                )}
                <div className="ml-auto flex items-center gap-1">
                  {d ? (
                    <>
                      <span className={cn("text-xs font-medium", d === "accept" ? "text-success" : "text-muted-foreground")}>{d === "accept" ? "Accepted" : "Rejected"}</span>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => decide(s.index, null)}>
                        <RotateCcw /> Undo
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => decide(s.index, "reject")}>
                        <X /> Reject <Kbd className="ml-0.5 hidden sm:inline-flex">R</Kbd>
                      </Button>
                      <Button size="sm" className="h-7 px-2 text-xs" onClick={() => decide(s.index, "accept")}>
                        <Check /> Accept <Kbd className="ml-0.5 hidden border-primary-foreground/20 bg-primary-foreground/15 text-primary-foreground sm:inline-flex">A</Kbd>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {hunks.length > 1 && (
        <p className="hidden items-center gap-1.5 border-t px-3 py-1.5 text-[11px] text-muted-foreground sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> next and previous change · <Kbd>A</Kbd> accept · <Kbd>R</Kbd> reject
        </p>
      )}
    </div>
  );
}
