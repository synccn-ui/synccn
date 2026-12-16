"use client";

import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { History, Redo2, Undo2 } from "lucide-react";
import { useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Kbd } from "@/registry/ui/kbd";
import { formatRelative } from "@/registry/ui/relative-time";

export interface HistoryEntry<T> {
  /** The value at this point. */
  value: T;
  /** What changed, e.g. "Moved shape". */
  label: string;
  /** When it happened, in milliseconds since the epoch. 0 for the initial entry on the server. */
  time: number;
}

export interface UseHistoryOptions {
  /**
   * Most entries kept. The oldest are dropped first.
   * @default 100
   */
  limit?: number;
  /** Changes with the same label within this many milliseconds merge into one entry, e.g. while dragging a slider. */
  mergeWithin?: number;
  /** Wires Ctrl/⌘+Z to undo and Ctrl/⌘+Shift+Z or Ctrl+Y to redo, except while typing in a field. */
  enableShortcuts?: boolean;
  /**
   * Label of the first entry.
   * @default "Opened"
   */
  initialLabel?: string;
}

export interface UseHistoryResult<T> {
  /** The current value. */
  value: T;
  /** Records a new value. Any redo entries are dropped. */
  set: (next: T | ((prev: T) => T), label?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Every entry, oldest first. */
  entries: HistoryEntry<T>[];
  /** Position of the current entry in entries. */
  index: number;
  /** Moves to any entry, keeping the rest for redo. */
  jump: (index: number) => void;
  /** Starts over with one entry. */
  reset: (value?: T) => void;
}

type Stack<T> = { entries: HistoryEntry<T>[]; index: number };

const isTyping = (el: Element | null) => {
  if (!el) return false;
  const h = el as HTMLElement;
  if (h.isContentEditable) return true;
  if (h.tagName === "TEXTAREA" || h.tagName === "SELECT") return true;
  if (h.tagName === "INPUT") return !/^(button|checkbox|radio|range|color|submit|reset|file|image)$/.test((h as HTMLInputElement).type);
  return false;
};

/** Undo and redo for any value, with labelled entries, merging of rapid changes and optional keyboard shortcuts. */
export function useHistory<T>(initial: T, { limit = 100, mergeWithin = 0, enableShortcuts = false, initialLabel = "Opened" }: UseHistoryOptions = {}): UseHistoryResult<T> {
  const [stack, setStack] = useState<Stack<T>>(() => ({ entries: [{ value: initial, label: initialLabel, time: 0 }], index: 0 }));
  const ref = useRef(stack);
  ref.current = stack;

  // The initial entry's time is filled in after mount, so server and client render the same.
  useEffect(() => {
    setStack((s) => (s.entries[0].time ? s : { ...s, entries: [{ ...s.entries[0], time: Date.now() }, ...s.entries.slice(1)] }));
  }, []);

  const set = useCallback(
    (next: T | ((prev: T) => T), label = "Edit") => {
      setStack((s) => {
        const cur = s.entries[s.index];
        const value = typeof next === "function" ? (next as (prev: T) => T)(cur.value) : next;
        if (Object.is(value, cur.value)) return s;
        const now = Date.now();
        const kept = s.entries.slice(0, s.index + 1);
        if (mergeWithin > 0 && s.index > 0 && cur.label === label && now - cur.time <= mergeWithin) {
          kept[kept.length - 1] = { value, label, time: now };
          return { entries: kept, index: kept.length - 1 };
        }
        kept.push({ value, label, time: now });
        const drop = Math.max(0, kept.length - Math.max(1, limit));
        const entries = drop ? kept.slice(drop) : kept;
        return { entries, index: entries.length - 1 };
      });
    },
    [limit, mergeWithin]
  );

  const jump = useCallback((i: number) => setStack((s) => ({ ...s, index: Math.min(Math.max(0, i), s.entries.length - 1) })), []);
  const undo = useCallback(() => setStack((s) => (s.index > 0 ? { ...s, index: s.index - 1 } : s)), []);
  const redo = useCallback(() => setStack((s) => (s.index < s.entries.length - 1 ? { ...s, index: s.index + 1 } : s)), []);
  const reset = useCallback(
    (value?: T) => setStack((s) => ({ entries: [{ value: value === undefined ? s.entries[s.index].value : value, label: initialLabel, time: Date.now() }], index: 0 })),
    [initialLabel]
  );

  useEffect(() => {
    if (!enableShortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTyping(document.activeElement)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || (k === "y" && e.ctrlKey && !e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enableShortcuts, undo, redo]);

  return {
    value: stack.entries[stack.index].value,
    set,
    undo,
    redo,
    canUndo: stack.index > 0,
    canRedo: stack.index < stack.entries.length - 1,
    entries: stack.entries,
    index: stack.index,
    jump,
    reset,
  };
}

export interface HistoryPanelProps {
  /** Entries from useHistory, oldest first. Only label and time are read. */
  entries: Pick<HistoryEntry<unknown>, "label" | "time">[];
  /** Position of the current entry. */
  index: number;
  /** Called with the entry to move to. */
  onJump?: (index: number) => void;
  /** Shows an undo button. */
  onUndo?: () => void;
  /** Shows a redo button. */
  onRedo?: () => void;
  /** Icon per entry, e.g. by label. Return nothing for the default dot. */
  icon?: (entry: Pick<HistoryEntry<unknown>, "label" | "time">, index: number) => React.ReactNode;
  /**
   * Shown in the header.
   * @default "History"
   */
  title?: React.ReactNode;
  /**
   * Newest entry at the top.
   * @default true
   */
  newestFirst?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The list of changes behind undo and redo: the current step highlighted, undone steps dimmed,
 * and any step a click away. Pair it with useHistory.
 */
export function HistoryPanel({ entries, index, onJump, onUndo, onRedo, icon, title = "History", newestFirst = true, className }: HistoryPanelProps) {
  const now = useNow(15_000);
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), []);
  const mod = mac ? "⌘" : "Ctrl";
  const order = entries.map((_, i) => i);
  if (newestFirst) order.reverse();
  const listRef = useRef<HTMLOListElement>(null);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-entry]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : Math.min(items.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)));
    e.preventDefault();
    items[next]?.focus();
  };

  return (
    <div className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-sm", className)}>
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <History className="size-4 text-muted-foreground" aria-hidden />
        <span className="mr-auto font-medium">{title}</span>
        {onUndo && (
          <button type="button" onClick={onUndo} disabled={index === 0} aria-label="Undo" aria-keyshortcuts="Control+Z Meta+Z" title={`Undo (${mod}+Z)`} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40">
            <Undo2 className="size-4" />
            <Kbd className="hidden sm:inline-flex">{mod}Z</Kbd>
          </button>
        )}
        {onRedo && (
          <button type="button" onClick={onRedo} disabled={index >= entries.length - 1} aria-label="Redo" aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" title={`Redo (${mod}+Shift+Z)`} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40">
            <Redo2 className="size-4" />
            <Kbd className="hidden sm:inline-flex">{mod}⇧Z</Kbd>
          </button>
        )}
      </div>
      <ol ref={listRef} aria-label="History entries" onKeyDown={onListKey} className="min-h-0 flex-1 overflow-y-auto p-1 scrollbar-thin">
        {order.map((i) => {
          const e = entries[i];
          const current = i === index;
          const future = i > index;
          return (
            <li key={i}>
              <button
                type="button"
                data-entry
                disabled={!onJump}
                aria-current={current ? "step" : undefined}
                aria-label={`${e.label}${future ? ", undone" : ""}${current ? ", current" : ""}`}
                onClick={() => onJump?.(i)}
                className={cn(
                  "flex w-full min-w-0 items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-default",
                  current ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted/60",
                  future && "text-muted-foreground opacity-60"
                )}
              >
                <span className={cn("grid size-5 shrink-0 place-items-center [&_svg]:size-3.5 [&_svg]:shrink-0", current ? "text-primary" : "text-muted-foreground")} aria-hidden>
                  {icon?.(e, i) ?? <span className={cn("size-2 rounded-full border-[1.5px] border-current", current && "bg-current")} />}
                </span>
                <span className={cn("min-w-0 flex-1 truncate", future && "line-through decoration-muted-foreground/40")}>{e.label}</span>
                <time className="shrink-0 text-xs font-normal tabular-nums text-muted-foreground" dateTime={e.time ? new Date(e.time).toISOString() : undefined}>
                  {now && e.time ? formatRelative(new Date(e.time), now, "en", "narrow") : ""}
                </time>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
