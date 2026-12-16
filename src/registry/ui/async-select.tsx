"use client";

import type * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Plus, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAutoSide, useClickOutside, useControllable, usePresence } from "@/lib/hooks";

export interface AsyncSelectOption {
  /** Unique value. */
  value: string;
  /** Text shown in the list and in the field. */
  label: string;
  /** Second line or hint shown under the label. */
  description?: React.ReactNode;
  /** Leading visual, such as an avatar. */
  icon?: React.ReactNode;
  /** Options with the same group are listed under that heading. */
  group?: string;
  /** Shown but can't be picked. */
  disabled?: boolean;
}

/** What `loadOptions` receives besides the query. */
export interface AsyncSelectLoadContext {
  /** Aborted when a newer query replaces this one or the list closes. */
  signal: AbortSignal;
}

/** The value shape: one option (or null), or an array in multiple mode. */
export type AsyncSelectValue<M extends boolean> = M extends true ? AsyncSelectOption[] : AsyncSelectOption | null;

/** State passed to `renderOption`. */
export interface AsyncSelectRenderState {
  /** The option is highlighted by keyboard or pointer. */
  active: boolean;
  /** The option is part of the current value. */
  selected: boolean;
}

export interface AsyncSelectProps<M extends boolean = false> {
  /** Fetches options for a query. Pass the signal to fetch so stale requests are cancelled. */
  loadOptions: (query: string, context: AsyncSelectLoadContext) => Promise<AsyncSelectOption[]>;
  /** Options shown before typing. Pass true to call loadOptions("") on open. */
  defaultOptions?: AsyncSelectOption[] | boolean;
  /** Pick several options; they show as chips and Backspace removes the last one. */
  multiple?: M;
  /** Controlled value: an option or null, or an array in multiple mode. */
  value?: AsyncSelectValue<M>;
  /** Initial value when uncontrolled. */
  defaultValue?: AsyncSelectValue<M>;
  /** Called with the new value. */
  onValueChange?: (value: AsyncSelectValue<M>) => void;
  /** Milliseconds to wait after typing before loading. */
  debounce?: number;
  /** Characters needed before loadOptions runs. */
  minChars?: number;
  /** Remember results per query so repeated searches are instant. */
  cacheOptions?: boolean;
  /** Offer a “Create” option for text that matches nothing. */
  creatable?: boolean;
  /** Called when the user creates an option. Return an option to use instead of { value: input, label: input }. */
  onCreate?: (input: string) => AsyncSelectOption | void | Promise<AsyncSelectOption | void>;
  /** Custom content for an option row. */
  renderOption?: (option: AsyncSelectOption, state: AsyncSelectRenderState) => React.ReactNode;
  /** Shows a button that clears the value. */
  clearable?: boolean;
  /** Most options that can be picked in multiple mode. */
  max?: number;
  /** Shown when nothing is selected. */
  placeholder?: string;
  /** Shown when a search returns nothing. */
  empty?: React.ReactNode;
  /** Turns a load error into a message. */
  errorMessage?: (error: unknown) => React.ReactNode;
  /** Disables the field. */
  disabled?: boolean;
  /** Marks the field invalid for styling and assistive tech. */
  invalid?: boolean;
  /** Id for the input, so a label can point at it. */
  id?: string;
  /** Accessible name when there's no visible label. */
  "aria-label"?: string;
  /** Ids of elements that describe the field. */
  "aria-describedby"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

type Status = "idle" | "loading" | "done" | "error";
type Row = { kind: "option"; option: AsyncSelectOption } | { kind: "create"; input: string };

/**
 * Searchable select that loads its options from an async function, with debouncing,
 * cancellation, caching, multiple selection and creatable options.
 */
export function AsyncSelect<M extends boolean = false>({
  loadOptions,
  defaultOptions,
  multiple,
  value,
  defaultValue,
  onValueChange,
  debounce = 300,
  minChars = 0,
  cacheOptions = true,
  creatable = false,
  onCreate,
  renderOption,
  clearable = true,
  max,
  placeholder = "Search…",
  empty = "No results.",
  errorMessage = () => "Couldn't load results.",
  disabled,
  invalid,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  className,
}: AsyncSelectProps<M>) {
  const isMulti = !!multiple;
  const [current, setCurrent] = useControllable<AsyncSelectValue<M>>({
    value,
    defaultValue: (defaultValue ?? (isMulti ? [] : null)) as AsyncSelectValue<M>,
    onChange: onValueChange,
  });
  const selected: AsyncSelectOption[] = isMulti ? ((current as AsyncSelectOption[]) ?? []) : current ? [current as AsyncSelectOption] : [];
  const isSelected = (o: AsyncSelectOption) => selected.some((s) => s.value === o.value);
  const full = isMulti && max != null && selected.length >= max;

  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{ status: Status; options: AsyncSelectOption[]; error?: unknown }>({ status: "idle", options: [] });

  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<string, AsyncSelectOption[]>());
  const load = useRef(loadOptions);
  load.current = loadOptions;

  const { mounted, closing } = usePresence(open, 120);
  const side = useAutoSide(root, panel, mounted);
  useClickOutside(root, () => setOpen(false), open);

  const term = q.trim();
  const belowMin = term.length < minChars;

  useEffect(() => {
    if (!open) return;
    if (term === "" && Array.isArray(defaultOptions)) {
      setResult({ status: "done", options: defaultOptions });
      return;
    }
    if (term === "" ? defaultOptions !== true : belowMin) {
      setResult({ status: "idle", options: [] });
      return;
    }
    const hit = cacheOptions ? cache.current.get(term) : undefined;
    if (hit) {
      setResult({ status: "done", options: hit });
      return;
    }
    setResult((r) => ({ status: "loading", options: r.options }));
    const ctrl = new AbortController();
    const t = setTimeout(
      () => {
        load.current(term, { signal: ctrl.signal }).then(
          (opts) => {
            if (ctrl.signal.aborted) return;
            if (cacheOptions) cache.current.set(term, opts);
            setResult({ status: "done", options: opts });
          },
          (error: unknown) => {
            if (ctrl.signal.aborted) return;
            setResult({ status: "error", options: [], error });
          }
        );
      },
      term === "" ? 0 : debounce
    );
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [open, term, nonce, belowMin, debounce, cacheOptions]); // eslint-disable-line react-hooks/exhaustive-deps

  // Group options by first appearance, then flatten in display order for keyboard nav.
  const groups = useMemo(() => {
    const map = new Map<string, AsyncSelectOption[]>();
    for (const o of result.options) {
      const g = o.group ?? "";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(o);
    }
    return [...map.entries()];
  }, [result.options]);

  const showCreate =
    creatable &&
    term !== "" &&
    result.status !== "loading" &&
    !result.options.some((o) => o.label.toLowerCase() === term.toLowerCase()) &&
    !selected.some((o) => o.label.toLowerCase() === term.toLowerCase());

  const rows: Row[] = [
    ...groups.flatMap(([, list]) => list.map((option): Row => ({ kind: "option", option }))),
    ...(showCreate ? [{ kind: "create", input: term } as Row] : []),
  ];
  const blocked = (r: Row) => (r.kind === "option" ? !!r.option.disabled || (full && !isSelected(r.option)) : full || creating);

  useEffect(() => setActive(0), [term, result.options]);
  useEffect(() => {
    if (open) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
  }, [active, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (o: AsyncSelectOption) => {
    if (isMulti) {
      const list = selected;
      const next = isSelected(o) ? list.filter((s) => s.value !== o.value) : full ? list : [...list, o];
      setCurrent(next as AsyncSelectValue<M>);
      setQ("");
    } else {
      setCurrent((isSelected(o) ? null : o) as AsyncSelectValue<M>);
      setQ("");
      setOpen(false);
    }
  };

  const create = async (text: string) => {
    setCreating(true);
    try {
      const made = (await onCreate?.(text)) || { value: text, label: text };
      if (cacheOptions) cache.current.clear();
      commit(made);
    } finally {
      setCreating(false);
    }
  };

  const pick = (r: Row | undefined) => {
    if (!r || blocked(r)) return;
    if (r.kind === "create") void create(r.input);
    else commit(r.option);
  };

  const step = (dir: 1 | -1) => {
    if (!rows.length) return;
    let i = active;
    for (let n = 0; n < rows.length; n++) {
      i = (i + dir + rows.length) % rows.length;
      if (!blocked(rows[i])) break;
    }
    setActive(i);
  };

  const remove = (o: AsyncSelectOption) => setCurrent(selected.filter((s) => s.value !== o.value) as AsyncSelectValue<M>);
  const clear = () => {
    setCurrent((isMulti ? [] : null) as AsyncSelectValue<M>);
    setQ("");
    input.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else step(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open) step(-1);
    } else if (e.key === "Enter") {
      if (!open) return;
      e.preventDefault();
      pick(rows[active]);
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (q) setQ("");
    } else if (e.key === "Backspace" && !q && isMulti && selected.length) {
      remove(selected[selected.length - 1]);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const loading = result.status === "loading" || creating;
  const singleLabel = !isMulti && selected[0] ? selected[0].label : null;
  const count = rows.length;
  let index = -1;

  const renderRow = (r: Row) => {
    index += 1;
    const i = index;
    const isActive = i === active;
    if (r.kind === "create") {
      return (
        <li
          key="__create"
          id={optId(i)}
          role="option"
          aria-selected={false}
          aria-disabled={blocked(r) || undefined}
          onPointerMove={() => setActive(i)}
          onClick={() => pick(r)}
          className={cn(
            "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm",
            isActive && "bg-accent",
            blocked(r) && "opacity-40"
          )}
        >
          <Plus className="size-4 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">
            Create <span className="font-medium">“{r.input}”</span>
          </span>
        </li>
      );
    }
    const o = r.option;
    const on = isSelected(o);
    const off = blocked(r);
    return (
      <li
        key={o.value}
        id={optId(i)}
        role="option"
        aria-selected={on}
        aria-disabled={off || undefined}
        onPointerMove={() => setActive(i)}
        onClick={() => pick(r)}
        className={cn(
          "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm",
          isActive && "bg-accent",
          off && "opacity-40"
        )}
      >
        {renderOption ? (
          renderOption(o, { active: isActive, selected: on })
        ) : (
          <>
            <Check className={cn("size-4 shrink-0 text-primary", on ? "opacity-100" : "opacity-0")} />
            {o.icon && <span className="flex shrink-0 items-center">{o.icon}</span>}
            <span className="grid min-w-0 flex-1">
              <span className="truncate">{o.label}</span>
              {o.description && <span className="truncate text-xs text-muted-foreground">{o.description}</span>}
            </span>
          </>
        )}
      </li>
    );
  };

  let message: React.ReactNode = null;
  if (result.status === "error") message = null;
  else if (belowMin && term !== "" && !count) message = `Type at least ${minChars} character${minChars === 1 ? "" : "s"}.`;
  else if (result.status === "loading" && !result.options.length) message = "Searching…";
  else if (result.status === "done" && !count) message = term ? empty : "Start typing to search.";
  else if (result.status === "idle" && !count)
    message = minChars > 0 ? `Type at least ${minChars} character${minChars === 1 ? "" : "s"}.` : "Start typing to search.";

  const status =
    result.status === "loading"
      ? "Loading results"
      : result.status === "error"
        ? "Couldn't load results"
        : open && result.status === "done"
          ? `${count} result${count === 1 ? "" : "s"} available`
          : "";

  return (
    <div ref={root} className={cn("relative w-full", className)}>
      <div
        onClick={() => {
          if (disabled) return;
          input.current?.focus();
          setOpen(true);
        }}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex min-h-9 w-full cursor-text items-center gap-1.5 rounded-md border border-input bg-background py-1 pr-2 text-sm shadow-xs transition-[border-color,box-shadow]",
          "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25",
          "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
          isMulti && selected.length ? "pl-1.5" : "pl-3",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {isMulti &&
            selected.map((o) => (
              <span
                key={o.value}
                className="inline-flex max-w-full animate-in items-center gap-1 rounded-md bg-secondary py-0.5 pl-2 pr-1 text-xs font-medium"
              >
                <span className="truncate">{o.label}</span>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Remove ${o.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(o);
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          {singleLabel && !q && (
            <span className="pointer-events-none absolute inset-y-0 left-0 flex max-w-full items-center truncate">{singleLabel}</span>
          )}
          <input
            ref={input}
            id={id}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open && rows[active] ? optId(active) : undefined}
            aria-label={ariaLabel}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            aria-busy={loading || undefined}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            value={q}
            placeholder={selected.length ? (isMulti ? "" : undefined) : placeholder}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={(e) => {
              if (!root.current?.contains(e.relatedTarget as Node)) setOpen(false);
            }}
            onKeyDown={onKeyDown}
            className="h-7 min-w-16 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
        </div>
        {loading && <Loader2 aria-hidden className="size-4 shrink-0 animate-spin text-muted-foreground" />}
        {clearable && selected.length > 0 && !disabled && (
          <button
            type="button"
            aria-label="Clear selection"
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
            className="rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
          >
            <X className="size-3.5" />
          </button>
        )}
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </div>
      {mounted && (
        <div
          ref={panel}
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "absolute z-50 w-full min-w-56 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg shadow-black/5",
            side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
            closing ? "animate-out" : "animate-in"
          )}
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={ariaLabel ? `${ariaLabel} options` : "Options"}
            aria-multiselectable={isMulti || undefined}
            aria-busy={loading || undefined}
            className={cn(
              "max-h-64 overflow-auto p-1 scrollbar-thin transition-opacity",
              result.status === "loading" && result.options.length > 0 && "opacity-60"
            )}
          >
            {result.status === "error" && (
              <li role="presentation" className="flex flex-col items-center gap-2 px-2 py-5 text-center text-sm text-muted-foreground">
                <span>{errorMessage(result.error)}</span>
                <button
                  type="button"
                  onClick={() => {
                    cache.current.delete(term);
                    setNonce((n) => n + 1);
                  }}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground shadow-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
                >
                  <RotateCw className="size-3" /> Retry
                </button>
              </li>
            )}
            {message && (
              <li
                role="presentation"
                className="flex items-center justify-center gap-2 px-2 py-6 text-center text-sm text-muted-foreground"
              >
                {result.status === "loading" && <Loader2 className="size-4 animate-spin" />}
                {message}
              </li>
            )}
            {groups.map(([g, list], gi) =>
              g ? (
                <li key={g} role="presentation">
                  <ul role="group" aria-labelledby={`${uid}-g${gi}`}>
                    <li id={`${uid}-g${gi}`} role="presentation" className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                      {g}
                    </li>
                    {list.map((option) => renderRow({ kind: "option", option }))}
                  </ul>
                </li>
              ) : (
                list.map((option) => renderRow({ kind: "option", option }))
              )
            )}
            {showCreate && renderRow({ kind: "create", input: term })}
          </ul>
          {isMulti && max != null && (
            <div className="border-t px-3 py-2 text-xs text-muted-foreground">
              {selected.length} of {max} selected
            </div>
          )}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </div>
  );
}
