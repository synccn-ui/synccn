"use client";

import type * as React from "react";
import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Search } from "lucide-react";
import { useAutoSide, useClickOutside, useControllable, useEscape } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface CascaderOption {
  value: string;
  label: string;
  children?: CascaderOption[];
  disabled?: boolean;
}

export interface CascaderProps {
  options: CascaderOption[];
  /** Controlled value: the path of values from the top level down. */
  value?: string[];
  /** Initial value when uncontrolled. */
  defaultValue?: string[];
  /** Called with the full path when a final option is picked. */
  onValueChange?: (value: string[], options: CascaderOption[]) => void;
  /**
   * Lets people pick an option that has children, not just the last level.
   * @default false
   */
  changeOnSelect?: boolean;
  /**
   * Adds a search box that finds options at any depth.
   * @default true
   */
  searchable?: boolean;
  /** Shown when nothing is picked. */
  placeholder?: string;
  /** Accessible name for the trigger. */
  "aria-label"?: string;
  /** Extra classes for the trigger. */
  className?: string;
}

const pathFor = (options: CascaderOption[], values: string[]) => {
  const out: CascaderOption[] = [];
  let level = options;
  for (const v of values) {
    const o = level.find((x) => x.value === v);
    if (!o) break;
    out.push(o);
    level = o.children ?? [];
  }
  return out;
};

const flatten = (options: CascaderOption[], trail: CascaderOption[] = []): CascaderOption[][] =>
  options.flatMap((o) => (o.disabled ? [] : o.children?.length ? flatten(o.children, [...trail, o]) : [[...trail, o]]));

/**
 * Pick from nested options in side-by-side columns: region → city → office, category →
 * subcategory. Arrow keys move through columns, and search finds options at any depth.
 */
export function Cascader({ options, value, defaultValue = [], onValueChange, changeOnSelect = false, searchable = true, placeholder = "Select…", "aria-label": ariaLabel, className }: CascaderProps) {
  const [sel, setSel] = useControllable<string[]>({ value, defaultValue });
  const [open, setOpen] = useState(false);
  const [trail, setTrail] = useState<string[]>([]);
  const [focus, setFocus] = useState<[number, number]>([0, 0]);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const side = useAutoSide(trigger, panel, open);
  useClickOutside(root, () => setOpen(false), open);
  useEscape(() => (setOpen(false), trigger.current?.focus()), open);

  const selected = pathFor(options, sel);
  const columns = useMemo(() => {
    const cols = [options];
    for (const o of pathFor(options, trail)) if (o.children?.length) cols.push(o.children);
    return cols;
  }, [options, trail]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? flatten(options).filter((p) => p.some((o) => o.label.toLowerCase().includes(q))).slice(0, 50) : [];
  }, [options, query]);

  const commit = (path: CascaderOption[]) => {
    const vals = path.map((o) => o.value);
    setSel(vals);
    onValueChange?.(vals, path);
    setOpen(false);
    setQuery("");
    trigger.current?.focus();
  };
  const show = () => {
    const path = pathFor(options, sel);
    const k = Math.max(0, path.length - 1);
    const col = k === 0 ? options : (path[k - 1]?.children ?? options);
    setTrail(sel);
    setFocus([k, Math.max(0, path.length ? col.indexOf(path[k]) : col.findIndex((o) => !o.disabled))]);
    setOpen(true);
  };
  const pick = (col: number, o: CascaderOption) => {
    if (o.disabled) return;
    const next = [...trail.slice(0, col), o.value];
    setTrail(next);
    setFocus([col, columns[col].indexOf(o)]);
    if (!o.children?.length || changeOnSelect) {
      if (!o.children?.length) return commit(pathFor(options, next));
      const vals = next;
      setSel(vals);
      onValueChange?.(vals, pathFor(options, vals));
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (query) return;
    const [c, r] = focus;
    const col = columns[c] ?? [];
    const o = col[r];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      let i = r;
      for (let n = 0; n < col.length; n++) {
        i = (i + d + col.length) % col.length;
        if (!col[i].disabled) break;
      }
      setFocus([c, i]);
      setTrail([...trail.slice(0, c), col[i].value]);
    } else if (e.key === "ArrowRight" && o?.children?.length) {
      e.preventDefault();
      setTrail([...trail.slice(0, c), o.value]);
      setFocus([c + 1, Math.max(0, o.children.findIndex((x) => !x.disabled))]);
    } else if (e.key === "ArrowLeft" && c > 0) {
      e.preventDefault();
      setFocus([c - 1, columns[c - 1].findIndex((x) => x.value === trail[c - 1])]);
    } else if ((e.key === "Enter" || e.key === " ") && o) {
      e.preventDefault();
      pick(c, o);
    }
  };

  return (
    <div ref={root} className="relative inline-block w-full max-w-sm">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => e.key === "ArrowDown" && !open && (e.preventDefault(), show())}
        className={cn("flex h-10 w-full items-center gap-2 rounded-lg border bg-background px-3 text-left text-sm shadow-xs transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25", className)}
      >
        <span className={cn("min-w-0 flex-1 truncate", !selected.length && "text-muted-foreground")}>{selected.length ? selected.map((o) => o.label).join(" / ") : placeholder}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div ref={panel} role="dialog" aria-label={ariaLabel ?? placeholder} onKeyDown={onKey} className={cn("absolute left-0 z-50 w-max min-w-full max-w-[calc(100vw-2rem)] animate-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl", side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5")}>
          {searchable && (
            <label className="flex items-center gap-2 border-b px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches[0]) commit(matches[0]);
                  if (!query && ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
                  e.stopPropagation();
                }}
                placeholder="Search"
                aria-label="Search options"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </label>
          )}
          {query ? (
            <ul role="listbox" aria-label="Results" className="max-h-72 overflow-y-auto p-1">
              {matches.length ? (
                matches.map((p) => (
                  <li key={p.map((o) => o.value).join("/")} role="option" aria-selected={false}>
                    <button type="button" onClick={() => commit(p)} className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-accent">
                      {p.map((o, i) => (
                        <span key={o.value} className={cn(i < p.length - 1 && "text-muted-foreground")}>
                          {o.label}
                          {i < p.length - 1 && <span className="px-1 text-muted-foreground/60">/</span>}
                        </span>
                      ))}
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">No matches</li>
              )}
            </ul>
          ) : (
            <div className="flex max-w-full overflow-x-auto" tabIndex={searchable ? -1 : 0} ref={(el) => {
              if (!searchable) el?.focus();
            }}>
              {columns.map((col, c) => (
                <ul key={c} role="listbox" aria-label={c === 0 ? "Options" : pathFor(options, trail)[c - 1]?.label} className="max-h-72 w-44 shrink-0 overflow-y-auto border-r p-1 last:border-r-0">
                  {col.map((o, r) => {
                    const inTrail = trail[c] === o.value;
                    const chosen = sel[c] === o.value && sel.length === c + 1;
                    const focused = focus[0] === c && focus[1] === r;
                    return (
                      <li key={o.value} role="option" aria-selected={inTrail} aria-disabled={o.disabled || undefined}>
                        <button
                          type="button"
                          tabIndex={-1}
                          disabled={o.disabled}
                          onClick={() => pick(c, o)}
                          onPointerEnter={() => o.children?.length && !o.disabled && (setTrail([...trail.slice(0, c), o.value]), setFocus([c, r]))}
                          className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors disabled:opacity-40", inTrail ? "bg-accent font-medium" : "hover:bg-accent/60", focused && "ring-2 ring-ring/40")}
                        >
                          <span className="min-w-0 flex-1 truncate">{o.label}</span>
                          {chosen && <Check className="size-3.5 shrink-0 text-primary" />}
                          {o.children?.length ? <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
