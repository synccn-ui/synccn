"use client";

import type * as React from "react";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, ChevronsDownUp, ChevronsUpDown, Loader2 } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/registry/ui/checkbox";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/ui/table";

export interface TreeTableRow {
  id: string;
  /** Child rows, when they are known up front. */
  children?: TreeTableRow[];
  /** Marks a row as expandable before its children are loaded with `loadChildren`. */
  hasChildren?: boolean;
  [key: string]: unknown;
}

export type TreeTableAggregate = "sum" | "avg" | "min" | "max" | "count" | ((values: number[]) => number);

export interface TreeTableColumn<T extends TreeTableRow = TreeTableRow> {
  /** Field read from each row; also the sort key. */
  key: string;
  header: React.ReactNode;
  /** Custom cell. `value` is the row's own value, or the aggregate for parent rows. */
  cell?: (row: T, value: unknown, info: { depth: number; isParent: boolean }) => React.ReactNode;
  /** Formats the value when there's no `cell`. */
  format?: (value: unknown) => React.ReactNode;
  align?: "left" | "center" | "right";
  /** CSS width, e.g. 120 or "30%". */
  width?: number | string;
  /** Lets the header sort rows within each level. */
  sortable?: boolean;
  /** Fills parent rows with a value computed from the leaf rows below them. */
  aggregate?: TreeTableAggregate;
}

export interface TreeTableProps<T extends TreeTableRow = TreeTableRow> {
  /** Column definitions; the first column holds the tree. */
  columns: TreeTableColumn<T>[];
  /** Top-level rows. */
  data: T[];
  /** Loads children for a row marked `hasChildren`. A spinner row shows while it runs. */
  loadChildren?: (row: T) => Promise<T[]>;
  /** Controlled expanded row ids. */
  expanded?: string[];
  /**
   * Expanded row ids at first, when uncontrolled.
   * @default []
   */
  defaultExpanded?: string[];
  /** Called with the new expanded ids. */
  onExpandedChange?: (ids: string[]) => void;
  /**
   * Shows tri-state checkboxes that cascade to children.
   * @default false
   */
  selectable?: boolean;
  /** Controlled selected leaf ids. */
  selected?: string[];
  /**
   * Selected leaf ids at first, when uncontrolled.
   * @default []
   */
  defaultSelected?: string[];
  /** Called with the new selected leaf ids. */
  onSelectedChange?: (ids: string[]) => void;
  /**
   * Shows the expand all and collapse all buttons.
   * @default true
   */
  toolbar?: boolean;
  /** Extra content on the right of the toolbar. */
  actions?: React.ReactNode;
  /** Max height of the scroll area; the header stays pinned while it scrolls. */
  maxHeight?: number | string;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
  /** Accessible name for the grid. */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

type Flat<T> = { row: T; depth: number; parent: string | null; pos: number; size: number; parentRow: boolean };

const reduce = (agg: TreeTableAggregate, v: number[]): number => {
  if (typeof agg === "function") return agg(v);
  if (agg === "count") return v.length;
  if (!v.length) return 0;
  if (agg === "sum") return v.reduce((a, b) => a + b, 0);
  if (agg === "avg") return v.reduce((a, b) => a + b, 0) / v.length;
  return agg === "min" ? Math.min(...v) : Math.max(...v);
};

const compare = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true });

/**
 * Table with hierarchical rows: expand and collapse, lazy children, sums on parent rows,
 * sorting within each level and cascading selection. Use it for costs, budgets and org data.
 */
export function TreeTable<T extends TreeTableRow = TreeTableRow>({
  columns,
  data,
  loadChildren,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  selectable = false,
  selected,
  defaultSelected = [],
  onSelectedChange,
  toolbar = true,
  actions,
  maxHeight,
  empty = "No rows",
  "aria-label": ariaLabel = "Tree table",
  className,
}: TreeTableProps<T>) {
  const [open, setOpen] = useControllable<string[]>({ value: expanded, defaultValue: defaultExpanded, onChange: onExpandedChange });
  const [sel, setSel] = useControllable<string[]>({ value: selected, defaultValue: defaultSelected, onChange: onSelectedChange });
  const [loaded, setLoaded] = useState<Record<string, T[]>>({});
  const [loading, setLoading] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const root = useRef<HTMLTableElement>(null);
  const openSet = useMemo(() => new Set(open), [open]);
  const selSet = useMemo(() => new Set(sel), [sel]);

  const kids = (r: T): T[] | undefined => (r.children as T[] | undefined) ?? loaded[r.id];
  const expandable = (r: T) => !!kids(r)?.length || (!!loadChildren && !!r.hasChildren && !loaded[r.id]);
  const leaves = (r: T): T[] => {
    const k = kids(r);
    return k?.length ? k.flatMap(leaves) : [r];
  };
  const value = (r: T, c: TreeTableColumn<T>) => {
    const k = kids(r);
    if (!c.aggregate || !k?.length) return r[c.key];
    return reduce(c.aggregate, leaves(r).map((l) => Number(l[c.key])).filter((n) => !Number.isNaN(n)));
  };

  const sortCol = sort && columns.find((c) => c.key === sort.key);
  const ordered = (rows: T[]) => {
    if (!sortCol || !sort) return rows;
    const s = [...rows].sort((a, b) => compare(value(a, sortCol), value(b, sortCol)));
    return sort.dir === "desc" ? s.reverse() : s;
  };

  const flat: Flat<T>[] = [];
  const walk = (rows: T[], depth: number, parent: string | null) =>
    ordered(rows).forEach((row, i) => {
      flat.push({ row, depth, parent, pos: i + 1, size: rows.length, parentRow: expandable(row) });
      const k = kids(row);
      if (openSet.has(row.id) && k?.length) walk(k, depth + 1, row.id);
    });
  walk(data, 0, null);

  const load = async (r: T) => {
    if (!loadChildren || loaded[r.id] || r.children || loading.has(r.id)) return;
    setLoading((s) => new Set(s).add(r.id));
    try {
      const rows = await loadChildren(r);
      setLoaded((l) => ({ ...l, [r.id]: rows }));
      // A selected placeholder row hands its selection down to the rows it loaded.
      if (selSet.has(r.id)) setSel((p) => [...p.filter((id) => id !== r.id), ...rows.map((c) => c.id)]);
    } finally {
      setLoading((s) => {
        const n = new Set(s);
        n.delete(r.id);
        return n;
      });
    }
  };

  const toggle = (r: T, force?: boolean) => {
    const next = force ?? !openSet.has(r.id);
    if (next) load(r);
    setOpen((p) => (next ? (p.includes(r.id) ? p : [...p, r.id]) : p.filter((id) => id !== r.id)));
  };

  const allParents = () => {
    const ids: string[] = [];
    const go = (rows: T[]) =>
      rows.forEach((r) => {
        const k = kids(r);
        if (k?.length) (ids.push(r.id), go(k));
      });
    go(data);
    return ids;
  };

  const checkState = (r: T): boolean | "indeterminate" => {
    const l = leaves(r);
    const on = l.filter((x) => selSet.has(x.id)).length;
    return on === 0 ? false : on === l.length ? true : "indeterminate";
  };
  const toggleCheck = (r: T) => {
    const ids = leaves(r).map((l) => l.id);
    const all = checkState(r) === true;
    const n = new Set(sel);
    ids.forEach((id) => (all ? n.delete(id) : n.add(id)));
    setSel([...n]);
  };
  const allRows = data.flatMap(leaves);
  const headState: boolean | "indeterminate" = (() => {
    const on = allRows.filter((r) => selSet.has(r.id)).length;
    return on === 0 ? false : on === allRows.length ? true : "indeterminate";
  })();

  const moveTo = (id: string) => {
    setFocus(id);
    root.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"]`)?.focus();
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.target !== e.currentTarget) return;
    const { row, parent, parentRow } = flat[i];
    const isOpen = openSet.has(row.id);
    if (e.key === "ArrowDown" && flat[i + 1]) (e.preventDefault(), moveTo(flat[i + 1].row.id));
    else if (e.key === "ArrowUp" && flat[i - 1]) (e.preventDefault(), moveTo(flat[i - 1].row.id));
    else if (e.key === "ArrowRight" && parentRow) (e.preventDefault(), isOpen ? flat[i + 1]?.depth > flat[i].depth && moveTo(flat[i + 1].row.id) : toggle(row, true));
    else if (e.key === "ArrowLeft") (e.preventDefault(), parentRow && isOpen ? toggle(row, false) : parent && moveTo(parent));
    else if (e.key === "Home") (e.preventDefault(), moveTo(flat[0].row.id));
    else if (e.key === "End") (e.preventDefault(), moveTo(flat[flat.length - 1].row.id));
    else if (e.key === "Enter" && parentRow) (e.preventDefault(), toggle(row));
    else if (e.key === " " && selectable) (e.preventDefault(), toggleCheck(row));
  };

  const onSort = (k: string) =>
    setSort((s) => (s?.key !== k ? { key: k, dir: "asc" } : s.dir === "asc" ? { key: k, dir: "desc" } : null));

  const align = (c: TreeTableColumn<T>) => (c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left");
  const tabStop = focus && flat.some((f) => f.row.id === focus) ? focus : flat[0]?.row.id;
  const colSpan = columns.length + (selectable ? 1 : 0);

  return (
    <div className={cn("grid w-full overflow-hidden rounded-xl border bg-card text-sm", className)}>
      {(toolbar || actions) && (
        <div className="flex flex-wrap items-center gap-1.5 border-b px-2 py-1.5">
          {toolbar && (
            <>
              <button type="button" onClick={() => setOpen(allParents())} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                <ChevronsUpDown className="size-3.5" aria-hidden /> Expand all
              </button>
              <button type="button" onClick={() => setOpen([])} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                <ChevronsDownUp className="size-3.5" aria-hidden /> Collapse all
              </button>
            </>
          )}
          {actions && <div className="ml-auto flex items-center gap-1.5">{actions}</div>}
        </div>
      )}
      <div className="relative w-full overflow-auto scrollbar-thin" style={{ maxHeight }}>
        <table ref={root} role="treegrid" aria-label={ariaLabel} aria-multiselectable={selectable || undefined} className="w-full caption-bottom text-sm">
          <TableHeader className="sticky top-0 z-[2] bg-card shadow-[inset_0_-1px_0_var(--border)]">
            <tr>
              {selectable && (
                <TableHead className="w-10 pr-0">
                  <Checkbox aria-label="Select all rows" checked={headState} onCheckedChange={() => setSel(headState === true ? [] : allRows.map((r) => r.id))} />
                </TableHead>
              )}
              {columns.map((c) => {
                const dir = sort?.key === c.key ? sort.dir : null;
                return (
                  <TableHead key={c.key} className={align(c)} style={{ width: c.width }} aria-sort={c.sortable ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined}>
                    {c.sortable ? (
                      <button type="button" onClick={() => onSort(c.key)} className={cn("-mx-1 inline-flex items-center gap-1 rounded px-1 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", dir && "text-foreground", c.align === "right" && "flex-row-reverse")}>
                        {c.header}
                        {dir === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : dir === "desc" ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUp className="size-3.5 opacity-0" aria-hidden />}
                      </button>
                    ) : (
                      c.header
                    )}
                  </TableHead>
                );
              })}
            </tr>
          </TableHeader>
          <TableBody>
            {!flat.length && (
              <tr>
                <td colSpan={colSpan} className="h-24 text-center text-muted-foreground">
                  {empty}
                </td>
              </tr>
            )}
            {flat.map((f, i) => {
              const { row, depth, pos, size, parentRow } = f;
              const isOpen = openSet.has(row.id);
              const st = checkState(row);
              const isLoading = loading.has(row.id);
              return [
                <TableRow
                  key={row.id}
                  data-id={row.id}
                  data-state={selectable && st === true ? "selected" : undefined}
                  aria-level={depth + 1}
                  aria-posinset={pos}
                  aria-setsize={size}
                  aria-expanded={parentRow ? isOpen : undefined}
                  aria-selected={selectable ? st === true : undefined}
                  aria-busy={isLoading || undefined}
                  tabIndex={row.id === tabStop ? 0 : -1}
                  onKeyDown={(e) => onKey(e, i)}
                  onFocus={(e) => e.target === e.currentTarget && setFocus(row.id)}
                  className={cn("outline-none focus-visible:bg-accent focus-visible:shadow-[inset_0_0_0_1.5px_var(--ring)]", parentRow && "font-medium")}
                >
                  {selectable && (
                    <TableCell role="gridcell" className="w-10 pr-0">
                      <Checkbox aria-label="Select row" checked={st} onCheckedChange={() => toggleCheck(row)} />
                    </TableCell>
                  )}
                  {columns.map((c, ci) => {
                    const v = value(row, c);
                    const content = c.cell ? c.cell(row, v, { depth, isParent: parentRow }) : c.format ? c.format(v) : (v as React.ReactNode);
                    if (ci > 0)
                      return (
                        <TableCell key={c.key} role="gridcell" className={cn("tabular-nums", align(c), !parentRow && "text-muted-foreground")}>
                          {content}
                        </TableCell>
                      );
                    return (
                      <TableCell key={c.key} role="gridcell" className="py-0">
                        <span className="flex h-10 items-center">
                          {Array.from({ length: depth }, (_, d) => (
                            <span key={d} aria-hidden className="relative h-full w-5 shrink-0">
                              <span className="absolute inset-y-0 left-1/2 w-px bg-border" />
                            </span>
                          ))}
                          <span
                            aria-hidden
                            onClick={() => parentRow && toggle(row)}
                            className={cn("mr-1 grid size-5 shrink-0 place-items-center rounded text-muted-foreground", parentRow && "cursor-pointer hover:bg-accent hover:text-foreground")}
                          >
                            {parentRow && <ChevronRight className={cn("size-3.5 transition-transform duration-150", isOpen && "rotate-90")} />}
                          </span>
                          <span className="min-w-0 truncate">{content}</span>
                        </span>
                      </TableCell>
                    );
                  })}
                </TableRow>,
                isLoading && isOpen ? (
                  <tr key={`${row.id}-loading`} aria-level={depth + 2} className="border-b">
                    <td colSpan={colSpan} role="gridcell" className="h-10 px-3 text-muted-foreground" style={{ paddingLeft: 12 + (depth + 1) * 20 + (selectable ? 40 : 0) }}>
                      <span role="status" className="inline-flex items-center gap-2 text-xs">
                        <Loader2 className="size-3.5 animate-spin" aria-hidden /> Loading…
                      </span>
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </TableBody>
        </table>
      </div>
    </div>
  );
}
