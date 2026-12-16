"use client";

import type * as React from "react";
import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { useControllable } from "@/lib/hooks";

export type DataGridRow = Record<string, unknown>;

export interface DataGridColumn<T extends DataGridRow = DataGridRow> {
  /** Field on each row that this column reads and writes. */
  key: keyof T & string;
  /** Header text. */
  header: string;
  /**
   * Width in pixels.
   * @default 140
   */
  width?: number;
  /**
   * How cells are edited and how typed or pasted text is parsed.
   * @default "text"
   */
  type?: "text" | "number" | "select";
  /** Choices for `select` columns. Pasted text must match one of them. */
  options?: string[];
  /**
   * Whether cells can be edited, cleared and pasted into.
   * @default true
   */
  editable?: boolean;
  /** Text alignment. Number columns default to "right", others to "left". */
  align?: "left" | "center" | "right";
  /** Formats a value for display. Copying still uses the raw value. */
  format?(value: unknown, row: T): React.ReactNode;
}

/** A cell position, by row and column index. */
export interface DataGridCell {
  row: number;
  col: number;
}

export interface DataGridProps<T extends DataGridRow = DataGridRow> {
  /** Column definitions, left to right. */
  columns: DataGridColumn<T>[];
  /** Rows, when controlled. Pair with `onRowsChange`. */
  rows?: T[];
  /** Starting rows, when uncontrolled. */
  defaultRows?: T[];
  /** Called with a new array after every edit, paste, clear, undo or redo. */
  onRowsChange?: (rows: T[]) => void;
  /**
   * Shows a row number column on the left.
   * @default true
   */
  rowNumbers?: boolean;
  /**
   * Keeps the first column in view while scrolling sideways.
   * @default false
   */
  freezeFirstColumn?: boolean;
  /**
   * Maximum height of the scrolling area in pixels. The header stays put.
   * @default 400
   */
  height?: number;
  /**
   * Turns off editing, clearing and pasting for every column.
   * @default false
   */
  readOnly?: boolean;
  /** Stable key for a row. Defaults to its index. */
  rowKey?: (row: T, index: number) => React.Key;
  /**
   * Accessible name for the grid.
   * @default "Data grid"
   */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

type Change = [row: number, col: number, value: unknown];
type Editing = DataGridCell & { value: string };
type Api = {
  down: (r: number, c: number, e: React.PointerEvent) => void;
  enter: (r: number, c: number) => void;
  dbl: (r: number, c: number) => void;
  editChange: (value: string) => void;
  editKey: (e: React.KeyboardEvent) => void;
  editBlur: () => void;
};

const RN = 48;
const HISTORY = 100;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const fmtNum = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const toText = (v: unknown) => (v == null ? "" : String(v));
const quote = (s: string) => (/[\t\n\r"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** Parses tab-separated text as Excel and Google Sheets put it on the clipboard, quoted fields included. */
function parseTSV(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else q = false;
      } else field += ch;
    } else if (ch === '"' && field === "") q = true;
    else if (ch === "\t") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      out.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    out.push(row);
  }
  return out;
}

/** Turns text into a cell value for the column, or undefined when it doesn't fit. */
function parseValue<T extends DataGridRow>(col: DataGridColumn<T>, text: string): unknown {
  const s = text.trim();
  if (col.type === "number") {
    if (!s) return null;
    const n = Number(s.replace(/[,\s$€£%]/g, ""));
    return Number.isFinite(n) ? n : undefined;
  }
  if (col.type === "select") {
    if (!s) return "";
    return col.options?.find((o) => o.toLowerCase() === s.toLowerCase());
  }
  return text;
}

function display<T extends DataGridRow>(col: DataGridColumn<T>, row: T): React.ReactNode {
  const v = row[col.key];
  if (col.format) return col.format(v, row);
  if (typeof v === "number") return v.toLocaleString("en-US");
  return toText(v);
}

/**
 * Spreadsheet-style editable grid: arrow-key navigation, range selection, copy and paste
 * with Excel and Google Sheets, undo and redo, and live sum and average of the selection.
 */
export function DataGrid<T extends DataGridRow = DataGridRow>({
  columns,
  rows: rowsProp,
  defaultRows = [],
  onRowsChange,
  rowNumbers = true,
  freezeFirstColumn = false,
  height = 400,
  readOnly = false,
  rowKey,
  "aria-label": ariaLabel = "Data grid",
  className,
}: DataGridProps<T>) {
  const [rows, setRows] = useControllable<T[]>({ value: rowsProp, defaultValue: defaultRows, onChange: onRowsChange });
  const [sel, setSel] = useState<{ a: DataGridCell; f: DataGridCell }>({ a: { row: 0, col: 0 }, f: { row: 0, col: 0 } });
  const [editing, setEditingState] = useState<Editing | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef(rows);
  const editRef = useRef<Editing | null>(null);
  const wantFocus = useRef(false);
  const dragging = useRef(false);
  const past = useRef<T[][]>([]);
  const future = useRef<T[][]>([]);
  rowsRef.current = rows;

  const R = rows.length - 1;
  const C = columns.length - 1;
  const a = { row: clamp(sel.a.row, 0, Math.max(0, R)), col: clamp(sel.a.col, 0, Math.max(0, C)) };
  const f = { row: clamp(sel.f.row, 0, Math.max(0, R)), col: clamp(sel.f.col, 0, Math.max(0, C)) };
  const r0 = Math.min(a.row, f.row);
  const r1 = Math.max(a.row, f.row);
  const c0 = Math.min(a.col, f.col);
  const c1 = Math.max(a.col, f.col);
  const canEdit = (c: number) => !readOnly && columns[c]?.editable !== false;
  const firstLeft = rowNumbers ? RN : 0;

  const setEditing = (e: Editing | null) => {
    editRef.current = e;
    setEditingState(e);
  };

  const pushHistory = (base: T[], next: T[]) => {
    past.current.push(base);
    if (past.current.length > HISTORY) past.current.shift();
    future.current = [];
    rowsRef.current = next;
    setRows(next);
  };

  const writeCells = (changes: Change[]) => {
    const base = rowsRef.current;
    const next = base.slice();
    let changed = false;
    for (const [r, c, v] of changes) {
      const col = columns[c];
      const row = next[r];
      if (!col || !row || !canEdit(c) || Object.is(row[col.key], v)) continue;
      next[r] = { ...row, [col.key]: v };
      changed = true;
    }
    if (changed) pushHistory(base, next);
  };

  const undo = () => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(rowsRef.current);
    rowsRef.current = prev;
    setRows(prev);
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(rowsRef.current);
    rowsRef.current = next;
    setRows(next);
  };

  const startEdit = (cell: DataGridCell, initial?: string) => {
    const col = columns[cell.col];
    const row = rowsRef.current[cell.row];
    if (!col || !row || !canEdit(cell.col)) return;
    setSel({ a: cell, f: cell });
    setEditing({ ...cell, value: initial !== undefined && col.type !== "select" ? initial : toText(row[col.key]) });
  };

  const commitEdit = (dr = 0, dc = 0, move = true) => {
    const ed = editRef.current;
    if (!ed) return;
    setEditing(null);
    const v = parseValue(columns[ed.col], ed.value);
    if (v !== undefined) writeCells([[ed.row, ed.col, v]]);
    // On blur (a click elsewhere) the new selection is already set, so leave it alone.
    if (!move) return;
    const cell = { row: clamp(ed.row + dr, 0, Math.max(0, R)), col: clamp(ed.col + dc, 0, Math.max(0, C)) };
    setSel({ a: cell, f: cell });
    wantFocus.current = true;
  };

  const rangeCells = () => {
    const out: string[][] = [];
    for (let r = r0; r <= r1; r++) out.push(columns.slice(c0, c1 + 1).map((col) => toText(rows[r]?.[col.key])));
    return out;
  };

  const clearRange = () => {
    const changes: Change[] = [];
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) changes.push([r, c, columns[c].type === "number" ? null : ""]);
    writeCells(changes);
  };

  const paste = (text: string) => {
    const data = parseTSV(text);
    if (!data.length || R < 0) return;
    const single = data.length === 1 && data[0].length === 1;
    const h = single ? r1 - r0 + 1 : data.length;
    const w = single ? c1 - c0 + 1 : Math.max(...data.map((d) => d.length));
    const changes: Change[] = [];
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) {
        const r = r0 + i;
        const c = c0 + j;
        const s = single ? data[0][0] : data[i][j];
        if (r > R || c > C || s === undefined) continue;
        const v = parseValue(columns[c], s);
        if (v !== undefined) changes.push([r, c, v]);
      }
    writeCells(changes);
    setSel({ a: { row: r0, col: c0 }, f: { row: Math.min(r0 + h - 1, R), col: Math.min(c0 + w - 1, C) } });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (editRef.current || R < 0 || C < 0) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    const go = (row: number, col: number, extend = e.shiftKey) => {
      e.preventDefault();
      wantFocus.current = true;
      const nf = { row: clamp(row, 0, R), col: clamp(col, 0, C) };
      setSel({ a: extend ? a : nf, f: nf });
    };
    if (mod && k.toLowerCase() === "z") {
      e.preventDefault();
      return e.shiftKey ? redo() : undo();
    }
    if (mod && k.toLowerCase() === "y") {
      e.preventDefault();
      return redo();
    }
    if (mod && k.toLowerCase() === "a") {
      e.preventDefault();
      return setSel({ a: { row: 0, col: 0 }, f: { row: R, col: C } });
    }
    switch (k) {
      case "ArrowUp":
        return go(mod ? 0 : f.row - 1, f.col);
      case "ArrowDown":
        return go(mod ? R : f.row + 1, f.col);
      case "ArrowLeft":
        return go(f.row, mod ? 0 : f.col - 1);
      case "ArrowRight":
        return go(f.row, mod ? C : f.col + 1);
      case "Home":
        return go(mod ? 0 : f.row, 0);
      case "End":
        return go(mod ? R : f.row, C);
      case "PageUp":
        return go(f.row - 10, f.col);
      case "PageDown":
        return go(f.row + 10, f.col);
      case "Tab": {
        const idx = f.row * (C + 1) + f.col + (e.shiftKey ? -1 : 1);
        if (idx < 0 || idx > (R + 1) * (C + 1) - 1) return; // let Tab leave the grid at either end
        return go(Math.floor(idx / (C + 1)), idx % (C + 1), false);
      }
      case "Enter":
      case "F2":
        e.preventDefault();
        if (canEdit(f.col)) startEdit(f);
        else if (k === "Enter") go(f.row + (e.shiftKey ? -1 : 1), f.col, false);
        return;
      case "Delete":
      case "Backspace":
        e.preventDefault();
        return clearRange();
      case "Escape":
        if (a.row !== f.row || a.col !== f.col) {
          e.preventDefault();
          setSel({ a: f, f });
        }
        return;
    }
    if (k.length === 1 && !mod && !e.altKey && canEdit(f.col)) {
      e.preventDefault();
      startEdit(f, k);
    }
  };

  const api = useRef<Api>(null!) as RefObject<Api>;
  const clip = useRef<{ copy: () => string; cut: () => void; paste: (text: string) => void }>({ copy: () => "", cut: () => {}, paste: () => {} });
  clip.current = {
    copy: () => rangeCells().map((r) => r.map(quote).join("\t")).join("\n"),
    cut: clearRange,
    paste,
  };
  api.current = {
    down: (r, c, e) => {
      if (e.button !== 0) return;
      const ed = editRef.current;
      if (ed && ed.row === r && ed.col === c) return;
      const cell = { row: r, col: c };
      setSel((s) => (e.shiftKey ? { a: s.a, f: cell } : { a: cell, f: cell }));
      dragging.current = true;
      wantFocus.current = true;
    },
    enter: (r, c) => {
      if (dragging.current) setSel((s) => ({ a: s.a, f: { row: r, col: c } }));
    },
    dbl: (r, c) => startEdit({ row: r, col: c }),
    editChange: (value) => {
      if (editRef.current) setEditing({ ...editRef.current, value });
    },
    editKey: (e) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        setEditing(null);
        wantFocus.current = true;
      } else if (e.key === "Enter") {
        e.preventDefault();
        commitEdit(e.shiftKey ? -1 : 1, 0);
      } else if (e.key === "Tab") {
        e.preventDefault();
        commitEdit(0, e.shiftKey ? -1 : 1);
      }
    },
    editBlur: () => commitEdit(0, 0, false),
  };

  // Move DOM focus to the active cell after keyboard moves and when editing ends.
  useEffect(() => {
    if (!wantFocus.current || editing) return;
    wantFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${f.row}:${f.col}"]`)?.focus();
  }, [f.row, f.col, editing]);

  // Clipboard events give synchronous access to clipboard data without permission prompts.
  useEffect(() => {
    const inside = () => !editRef.current && !!gridRef.current?.contains(document.activeElement);
    const onCopy = (e: ClipboardEvent) => {
      if (!inside()) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", clip.current.copy());
    };
    const onCut = (e: ClipboardEvent) => {
      if (!inside()) return;
      onCopy(e);
      clip.current.cut();
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!inside()) return;
      const t = e.clipboardData?.getData("text/plain");
      if (t == null) return;
      e.preventDefault();
      clip.current.paste(t);
    };
    const onUp = () => {
      dragging.current = false;
    };
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("pointerup", onUp);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("pointerup", onUp);
    };
  }, []);

  const stats = useMemo(() => {
    let count = 0;
    let n = 0;
    let sum = 0;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const v = rows[r]?.[columns[c]?.key];
        if (v == null || v === "") continue;
        count++;
        if (typeof v === "number" && Number.isFinite(v)) {
          n++;
          sum += v;
        }
      }
    return { count, n, sum };
  }, [rows, columns, r0, r1, c0, c1]);

  const cellsSelected = (r1 - r0 + 1) * (c1 - c0 + 1);

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card text-sm text-card-foreground", className)}>
      <div className="relative overflow-auto overscroll-contain" style={{ maxHeight: height, scrollPaddingTop: 36, scrollPaddingLeft: freezeFirstColumn ? firstLeft + (columns[0]?.width ?? 140) : firstLeft }}>
        <div
          ref={gridRef}
          role="grid"
          aria-label={ariaLabel}
          aria-rowcount={rows.length + 1}
          aria-colcount={columns.length + (rowNumbers ? 1 : 0)}
          aria-multiselectable="true"
          aria-readonly={readOnly || undefined}
          onKeyDown={onKeyDown}
          className="w-max min-w-full select-none"
        >
          <div role="row" aria-rowindex={1} className="sticky top-0 z-20 flex bg-muted text-xs font-medium text-muted-foreground">
            {rowNumbers && (
              <div role="columnheader" aria-colindex={1} className="sticky left-0 z-10 flex h-9 shrink-0 items-center justify-center border-b border-r bg-muted" style={{ width: RN }}>
                <span className="sr-only">Row</span>
                <span aria-hidden>#</span>
              </div>
            )}
            {columns.map((col, c) => (
              <div
                key={col.key}
                role="columnheader"
                aria-colindex={c + 1 + (rowNumbers ? 1 : 0)}
                className={cn(
                  "flex h-9 shrink-0 items-center border-b border-r bg-muted px-2 last:border-r-0",
                  (col.align ?? (col.type === "number" ? "right" : "left")) === "right" && "justify-end",
                  col.align === "center" && "justify-center",
                  c >= c0 && c <= c1 && R >= 0 && "text-foreground",
                  freezeFirstColumn && c === 0 && "sticky z-10"
                )}
                style={{ width: col.width ?? 140, left: freezeFirstColumn && c === 0 ? firstLeft : undefined }}
              >
                <span className="truncate">{col.header}</span>
              </div>
            ))}
          </div>
          {rows.map((row, r) => {
            const inRange = r >= r0 && r <= r1;
            return (
              <GridRow
                key={rowKey ? rowKey(row, r) : r}
                row={row}
                r={r}
                columns={columns}
                rowNumbers={rowNumbers}
                freeze={freezeFirstColumn}
                firstLeft={firstLeft}
                readOnly={readOnly}
                selFrom={inRange ? c0 : -1}
                selTo={inRange ? c1 : -1}
                activeCol={r === f.row ? f.col : -1}
                edit={editing && editing.row === r ? editing : null}
                api={api}
              />
            );
          })}
          {rows.length === 0 && <div className="px-3 py-8 text-center text-sm text-muted-foreground">No rows</div>}
        </div>
      </div>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {R < 0 ? "0 rows" : cellsSelected > 1 ? `${r1 - r0 + 1} × ${c1 - c0 + 1} selected` : `${columns[f.col]?.header ?? ""} · row ${f.row + 1}`}
        </span>
        {stats.n > 0 && cellsSelected > 1 && (
          <span className="flex flex-wrap gap-x-3 tabular-nums">
            <span>
              Count <span className="text-foreground">{stats.count}</span>
            </span>
            <span>
              Sum <span className="text-foreground">{fmtNum(stats.sum)}</span>
            </span>
            <span>
              Avg <span className="text-foreground">{fmtNum(stats.sum / stats.n)}</span>
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

interface GridRowProps<T extends DataGridRow> {
  row: T;
  r: number;
  columns: DataGridColumn<T>[];
  rowNumbers: boolean;
  freeze: boolean;
  firstLeft: number;
  readOnly: boolean;
  selFrom: number;
  selTo: number;
  activeCol: number;
  edit: Editing | null;
  api: RefObject<Api>;
}

const SELECTED = "bg-[color-mix(in_oklch,var(--primary)_12%,var(--card))]";

const GridRow = memo(function GridRow<T extends DataGridRow>({ row, r, columns, rowNumbers, freeze, firstLeft, readOnly, selFrom, selTo, activeCol, edit, api }: GridRowProps<T>) {
  const rowSelected = selFrom >= 0;
  return (
    <div role="row" aria-rowindex={r + 2} className="flex">
      {rowNumbers && (
        <div
          role="rowheader"
          aria-colindex={1}
          className={cn("sticky left-0 z-[5] flex h-9 shrink-0 items-center justify-center border-b border-r bg-muted text-xs tabular-nums text-muted-foreground", rowSelected && "text-foreground")}
          style={{ width: RN }}
        >
          {r + 1}
        </div>
      )}
      {columns.map((col, c) => {
        const selected = c >= selFrom && c <= selTo;
        const active = c === activeCol;
        const editing = edit && edit.col === c;
        const align = col.align ?? (col.type === "number" ? "right" : "left");
        const editable = !readOnly && col.editable !== false;
        return (
          <div
            key={col.key}
            role="gridcell"
            aria-colindex={c + 1 + (rowNumbers ? 1 : 0)}
            aria-selected={selected}
            aria-readonly={!editable || undefined}
            tabIndex={active ? 0 : -1}
            data-cell={`${r}:${c}`}
            onPointerDown={(e) => api.current.down(r, c, e)}
            onPointerEnter={() => api.current.enter(r, c)}
            onDoubleClick={() => api.current.dbl(r, c)}
            className={cn(
              "relative flex h-9 shrink-0 cursor-cell items-center border-b border-r bg-card px-2 outline-none last:border-r-0",
              col.type === "number" && "tabular-nums",
              align === "right" && "justify-end",
              align === "center" && "justify-center",
              !editable && "text-muted-foreground",
              selected && SELECTED,
              active && "z-[1] shadow-[inset_0_0_0_2px_var(--primary)]",
              freeze && c === 0 && "sticky z-[4] shadow-[1px_0_0_var(--border)]",
              freeze && c === 0 && active && "shadow-[inset_0_0_0_2px_var(--primary)]"
            )}
            style={{ width: col.width ?? 140, left: freeze && c === 0 ? firstLeft : undefined }}
          >
            {editing ? <Editor col={col} value={edit.value} api={api} /> : <span className="truncate">{display(col, row)}</span>}
          </div>
        );
      })}
    </div>
  );
}) as <T extends DataGridRow>(props: GridRowProps<T>) => React.ReactElement;

function Editor<T extends DataGridRow>({ col, value, api }: { col: DataGridColumn<T>; value: string; api: RefObject<Api> }) {
  const base = "absolute inset-0 z-[2] h-full w-full select-text bg-background px-2 text-sm outline-none shadow-[inset_0_0_0_2px_var(--ring)]";
  if (col.type === "select")
    return (
      <select
        autoFocus
        aria-label={col.header}
        value={value}
        onChange={(e) => api.current.editChange(e.target.value)}
        onKeyDown={(e) => api.current.editKey(e)}
        onBlur={() => api.current.editBlur()}
        className={base}
      >
        {!col.options?.includes(value) && <option value={value}>{value || "—"}</option>}
        {col.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  return (
    <input
      autoFocus
      aria-label={col.header}
      value={value}
      inputMode={col.type === "number" ? "decimal" : undefined}
      onChange={(e) => api.current.editChange(e.target.value)}
      onKeyDown={(e) => api.current.editKey(e)}
      onBlur={() => api.current.editBlur()}
      onFocus={(e) => {
        const n = e.currentTarget.value.length;
        e.currentTarget.setSelectionRange(n, n);
      }}
      className={cn(base, col.type === "number" && "text-right tabular-nums")}
    />
  );
}
