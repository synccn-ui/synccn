"use client";

import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface InlineDiffProps {
  /** The original text. */
  before: string;
  /** The suggested text. */
  after: string;
  /** Called with the resulting text whenever a change is accepted or rejected. */
  onChange?: (text: string) => void;
  /** Extra classes for the root element. */
  className?: string;
}

type Part = { type: "same"; text: string } | { type: "change"; id: number; del: string; ins: string };

/** Word-level diff: equal runs, and change groups of removed and added words. */
export function diffWords(a: string, b: string): Part[] {
  const A = a.match(/\s+|[^\s]+/g) ?? [];
  const B = b.match(/\s+|[^\s]+/g) ?? [];
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Part[] = [];
  let id = 0;
  let del = "";
  let ins = "";
  const flush = () => {
    if (del || ins) out.push({ type: "change", id: id++, del, ins });
    del = ins = "";
  };
  let i = 0;
  let j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) {
      // A lone space between two changes belongs to the change, so edits read as one phrase.
      if ((del || ins) && /^\s+$/.test(A[i]) && i + 1 < A.length && j + 1 < B.length && A[i + 1] !== B[j + 1]) {
        del += A[i];
        ins += B[j];
      } else {
        flush();
        const last = out[out.length - 1];
        if (last?.type === "same") last.text += A[i];
        else out.push({ type: "same", text: A[i] });
      }
      i++;
      j++;
    } else if (j < B.length && (i >= A.length || L[i][j + 1] >= L[i + 1][j])) ins += B[j++];
    else del += A[i++];
  }
  flush();
  return out;
}

/**
 * Suggested edits to prose shown in place: removed words struck through, added words
 * highlighted, and accept or reject on each change, or all at once. For AI rewrites and reviews.
 */
export function InlineDiff({ before, after, onChange, className }: InlineDiffProps) {
  const parts = useMemo(() => diffWords(before, after), [before, after]);
  const [decided, setDecided] = useState<Record<number, "accept" | "reject">>({});
  const changes = parts.filter((p) => p.type === "change");
  const pending = changes.filter((c) => !decided[c.id]).length;

  const result = (d: Record<number, "accept" | "reject">) => parts.map((p) => (p.type === "same" ? p.text : d[p.id] === "reject" ? p.del : d[p.id] === "accept" ? p.ins : p.del)).join("");
  const decide = (next: Record<number, "accept" | "reject">) => {
    setDecided(next);
    onChange?.(result(next));
  };
  const all = (v: "accept" | "reject") => decide(Object.fromEntries(changes.map((c) => [c.id, decided[c.id] ?? v])));

  return (
    <div className={cn("grid w-full gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto text-muted-foreground" aria-live="polite">
          {pending ? `${pending} of ${changes.length} changes to review` : `All ${changes.length} changes reviewed`}
        </span>
        <Button size="sm" variant="outline" disabled={!pending} onClick={() => all("reject")}>
          <X /> Reject all
        </Button>
        <Button size="sm" disabled={!pending} onClick={() => all("accept")}>
          <Check /> Accept all
        </Button>
      </div>
      <p className="whitespace-pre-wrap text-[15px] leading-8">
        {parts.map((p, k) => {
          if (p.type === "same") return <span key={k}>{p.text}</span>;
          const d = decided[p.id];
          if (d) return <span key={k} className={cn("rounded-sm transition-colors", d === "accept" && p.ins && "bg-success/10")}>{d === "accept" ? p.ins : p.del}</span>;
          return (
            <span key={k} className="group relative rounded-sm" role="group" aria-label={`Change: ${p.del ? `remove “${p.del.trim()}”` : ""}${p.del && p.ins ? ", " : ""}${p.ins ? `add “${p.ins.trim()}”` : ""}`}>
              {p.del && <del className="rounded-sm bg-destructive/10 text-destructive decoration-destructive/60">{p.del}</del>}
              {p.ins && <ins className="rounded-sm bg-success/15 text-success no-underline">{p.ins}</ins>}
              <span className="absolute -top-8 left-0 z-10 hidden gap-0.5 rounded-md border bg-popover p-0.5 shadow-md group-hover:flex group-focus-within:flex">
                <button type="button" aria-label="Accept change" onClick={() => decide({ ...decided, [p.id]: "accept" })} className="grid size-6 place-items-center rounded text-success hover:bg-accent">
                  <Check className="size-3.5" />
                </button>
                <button type="button" aria-label="Reject change" onClick={() => decide({ ...decided, [p.id]: "reject" })} className="grid size-6 place-items-center rounded text-destructive hover:bg-accent">
                  <X className="size-3.5" />
                </button>
              </span>
            </span>
          );
        })}
      </p>
    </div>
  );
}
