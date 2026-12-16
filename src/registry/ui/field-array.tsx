"use client";

import type * as React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Copy, GripVertical, Plus, Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";
import { Button } from "@/registry/ui/button";

/** Helpers passed to `renderItem` for one row. */
export interface FieldArrayItemHelpers<T> {
  /** Position of the row, starting at 0. */
  index: number;
  /** Replace the row, or pass an updater function. */
  update: (next: T | ((prev: T) => T)) => void;
  /** Remove the row (it can be undone for a few seconds). */
  remove: () => void;
  /** Insert a copy right after the row. */
  duplicate: () => void;
  /** Accessible name of the row, e.g. “Recipient 2 of 3”. */
  label: string;
}

export interface FieldArrayProps<T> {
  /** Controlled rows. */
  value?: T[];
  /** Initial rows when uncontrolled. */
  defaultValue?: T[];
  /** Called with the new rows. */
  onChange?: (value: T[]) => void;
  /** Renders the fields for one row. */
  renderItem: (item: T, helpers: FieldArrayItemHelpers<T>) => React.ReactNode;
  /** Makes a blank row for the add button. */
  createItem: () => T;
  /** Copies a row for the duplicate action. Defaults to a shallow copy. */
  duplicateItem?: (item: T) => T;
  /** Fewest rows; remove is disabled at this count. */
  min?: number;
  /** Most rows; add and duplicate are disabled at this count. */
  max?: number;
  /** Text on the add button. */
  addLabel?: React.ReactNode;
  /** Noun used for screen readers and button names, e.g. “Recipient” gives “Recipient 2 of 3”. */
  itemLabel?: string;
  /** Show the drag handle and allow reordering. */
  sortable?: boolean;
  /** Show the duplicate button on each row. */
  duplicable?: boolean;
  /** How long the “Removed · Undo” row stays, in ms. */
  undoTimeout?: number;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
  /** Extra content beside the add button, such as a total. */
  footer?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

interface Pending<T> {
  item: T;
  index: number;
  key: number;
}

const FOCUSABLE = 'input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],button:not([disabled])';
const FIELD = 'input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"]';

/**
 * Repeatable groups of fields with add, remove (with undo), duplicate and reorder.
 * renderItem(item, { index, update, remove }) returns the fields for one row.
 */
export function FieldArray<T>({
  value,
  defaultValue,
  onChange,
  renderItem,
  createItem,
  duplicateItem,
  min = 0,
  max = Infinity,
  addLabel = "Add item",
  itemLabel = "Item",
  sortable = true,
  duplicable = true,
  undoTimeout = 5000,
  empty = "Nothing here yet.",
  footer,
  className,
}: FieldArrayProps<T>) {
  const [items, setItemsRaw] = useControllable<T[]>({ value, defaultValue: defaultValue ?? [], onChange });
  const latest = useRef(items);
  latest.current = items;

  // Stable keys that follow rows through reorders, so inputs keep focus and state.
  const seq = useRef(0);
  const keys = useRef<number[]>([]);
  if (keys.current.length !== items.length) {
    if (keys.current.length > items.length) keys.current = keys.current.slice(0, items.length);
    while (keys.current.length < items.length) keys.current.push(seq.current++);
  }

  const [pending, setPending] = useState<Pending<T> | null>(null);
  const [live, setLive] = useState("");
  const [dragKey, setDragKey] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  const startY = useRef(0);
  const focusNext = useRef<{ key: number; target: "field" | "handle" | "undo" } | null>(null);

  const set = (next: T[], nextKeys: number[]) => {
    keys.current = nextKeys;
    latest.current = next;
    setItemsRaw(next);
  };

  const n = items.length;
  const full = n >= max;
  const label = (i: number, total = n) => `${itemLabel} ${i + 1} of ${total}`;

  const add = () => {
    if (latest.current.length >= max) return;
    const k = seq.current++;
    const next = [...latest.current, createItem()];
    set(next, [...keys.current, k]);
    focusNext.current = { key: k, target: "field" };
    setLive(`Added ${label(next.length - 1, next.length)}`);
  };

  const insertCopy = (i: number) => {
    const cur = latest.current;
    if (cur.length >= max) return;
    const src = cur[i];
    const copy = duplicateItem
      ? duplicateItem(src)
      : Array.isArray(src)
        ? ([...src] as T)
        : src && typeof src === "object"
          ? { ...src }
          : src;
    const k = seq.current++;
    set([...cur.slice(0, i + 1), copy, ...cur.slice(i + 1)], [...keys.current.slice(0, i + 1), k, ...keys.current.slice(i + 1)]);
    focusNext.current = { key: k, target: "field" };
    setLive(`Duplicated ${itemLabel} ${i + 1}`);
  };

  const update = (i: number, next: T | ((prev: T) => T)) => {
    const cur = latest.current;
    const v = typeof next === "function" ? (next as (prev: T) => T)(cur[i]) : next;
    const copy = [...cur];
    copy[i] = v;
    set(copy, keys.current);
  };

  const remove = (i: number) => {
    const cur = latest.current;
    if (cur.length <= min) return;
    const k = keys.current[i];
    set(
      cur.filter((_, j) => j !== i),
      keys.current.filter((_, j) => j !== i)
    );
    setPending({ item: cur[i], index: i, key: k });
    focusNext.current = { key: k, target: "undo" };
    setLive(`Removed ${itemLabel} ${i + 1}. Undo is available for ${Math.round(undoTimeout / 1000)} seconds.`);
  };

  const undo = () => {
    if (!pending) return;
    const cur = latest.current;
    if (cur.length >= max) return;
    const at = Math.min(pending.index, cur.length);
    set([...cur.slice(0, at), pending.item, ...cur.slice(at)], [...keys.current.slice(0, at), pending.key, ...keys.current.slice(at)]);
    focusNext.current = { key: pending.key, target: "field" };
    setPending(null);
    setLive(`Restored ${itemLabel} ${at + 1}`);
  };

  const move = (from: number, to: number) => {
    const cur = latest.current;
    if (to < 0 || to >= cur.length || from === to) return false;
    const next = [...cur];
    const ks = [...keys.current];
    const [x] = next.splice(from, 1);
    const [kx] = ks.splice(from, 1);
    next.splice(to, 0, x);
    ks.splice(to, 0, kx);
    setPending(null);
    set(next, ks);
    return true;
  };

  // The undo row expires after a while; if it had focus, move focus somewhere sensible.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => {
      const row = list.current?.querySelector<HTMLElement>("[data-undo-row]");
      const hadFocus = !!row && row.contains(document.activeElement);
      const at = pending.index;
      setPending(null);
      if (!hadFocus) return;
      requestAnimationFrame(() => {
        const rows = list.current?.querySelectorAll<HTMLElement>("[data-row]");
        const target = rows?.[Math.min(at, rows.length - 1)];
        (target?.querySelector<HTMLElement>(FIELD) ?? addBtn.current)?.focus();
      });
    }, undoTimeout);
    return () => clearTimeout(t);
  }, [pending, undoTimeout]);

  useLayoutEffect(() => {
    const f = focusNext.current;
    if (!f || !list.current) return;
    focusNext.current = null;
    const el = list.current.querySelector<HTMLElement>(`[data-key="${f.key}"]`);
    if (!el) return;
    const target =
      f.target === "field"
        ? (el.querySelector<HTMLElement>(FIELD) ?? el.querySelector<HTMLElement>(FOCUSABLE))
        : f.target === "handle"
          ? el.querySelector<HTMLElement>("[data-handle]")
          : el.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: false });
  });

  const onDown = (e: React.PointerEvent<HTMLElement>, k: number) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragKey(k);
    startY.current = e.clientY;
    setOffset(0);
  };
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (dragKey == null || !list.current) return;
    const dy = e.clientY - startY.current;
    const i = keys.current.indexOf(dragKey);
    const rows = [...list.current.querySelectorAll<HTMLElement>("[data-row]")];
    const below = rows[i + 1];
    const above = rows[i - 1];
    const gap = 8;
    if (below && dy > (below.offsetHeight + gap) / 2) {
      const h = below.offsetHeight + gap;
      move(i, i + 1);
      startY.current += h;
      setOffset(dy - h);
    } else if (above && dy < -(above.offsetHeight + gap) / 2) {
      const h = above.offsetHeight + gap;
      move(i, i - 1);
      startY.current -= h;
      setOffset(dy + h);
    } else setOffset(dy);
  };
  const onUp = () => {
    if (dragKey != null) setLive(`${itemLabel} moved to position ${keys.current.indexOf(dragKey) + 1} of ${latest.current.length}`);
    setDragKey(null);
    setOffset(0);
  };

  const iconBtn =
    "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:pointer-events-none disabled:opacity-40";

  const undoRow = pending && (
    <li
      key={`undo-${pending.key}`}
      data-undo-row
      data-key={pending.key}
      className="flex animate-in items-center justify-between gap-3 rounded-xl border border-dashed px-3 py-2 text-sm text-muted-foreground"
    >
      <span className="truncate">
        Removed {itemLabel.toLowerCase()} {pending.index + 1}
      </span>
      <button
        type="button"
        onClick={undo}
        disabled={full}
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:opacity-40"
      >
        <Undo2 className="size-3.5" />
        Undo
      </button>
    </li>
  );

  const rows: React.ReactNode[] = items.map((it, i) => {
    const k = keys.current[i];
    const name = label(i);
    const dragging = dragKey === k;
    return (
      <li
        key={k}
        data-row
        data-key={k}
        role="group"
        aria-label={name}
        className={cn(
          "flex items-start gap-2 rounded-xl border bg-card p-3 transition-[box-shadow,transform] sm:gap-3",
          dragging ? "relative z-10 shadow-xl shadow-black/20 transition-none" : "duration-200"
        )}
        style={dragging ? { transform: `translateY(${offset}px) scale(1.01)` } : undefined}
      >
        {sortable && (
          <button
            type="button"
            data-handle
            aria-label={`Reorder ${name}. Use Alt and arrow keys.`}
            onPointerDown={(e) => onDown(e, k)}
            onKeyDown={(e) => {
              if (!e.altKey) return;
              const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
              if (!d) return;
              e.preventDefault();
              if (move(i, i + d)) {
                focusNext.current = { key: k, target: "handle" };
                setLive(`${itemLabel} moved to position ${i + d + 1} of ${n}`);
              }
            }}
            className={cn(iconBtn, "-ml-1 size-7 cursor-grab touch-none active:cursor-grabbing")}
          >
            <GripVertical className="size-4" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          {renderItem(it, {
            index: i,
            update: (next) => update(keys.current.indexOf(k), next),
            remove: () => remove(keys.current.indexOf(k)),
            duplicate: () => insertCopy(keys.current.indexOf(k)),
            label: name,
          })}
        </div>
        <div className="-mr-1 flex shrink-0 items-center">
          {duplicable && (
            <button
              type="button"
              aria-label={`Duplicate ${itemLabel} ${i + 1}`}
              title="Duplicate"
              disabled={full}
              onClick={() => insertCopy(i)}
              className={iconBtn}
            >
              <Copy className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={`Remove ${itemLabel} ${i + 1}`}
            title="Remove"
            disabled={n <= min}
            onClick={() => remove(i)}
            className={cn(iconBtn, "hover:bg-destructive/10 hover:text-destructive")}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </li>
    );
  });
  if (undoRow) rows.splice(Math.min(pending!.index, rows.length), 0, undoRow);

  return (
    <div className={cn("grid w-full gap-3", className)}>
      {n === 0 && !pending ? (
        <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul ref={list} className="grid gap-2" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {rows}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button ref={addBtn} type="button" variant="outline" size="sm" onClick={add} disabled={full}>
          <Plus />
          {addLabel}
        </Button>
        {(footer || max !== Infinity) && (
          <div className="ml-auto text-sm text-muted-foreground">
            {footer ?? (
              <span className="tabular-nums">
                {n} of {max}
              </span>
            )}
          </div>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {live}
      </span>
    </div>
  );
}
