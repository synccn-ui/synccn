"use client";

import type * as React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/ui/copy-button";
import { EditableText } from "@/registry/ui/editable-text";

export interface DetailItem {
  /** Stable key; falls back to the label when it's a string. */
  id?: string;
  label: React.ReactNode;
  /** The value. Empty strings, null and undefined show the placeholder. */
  value?: React.ReactNode;
  /** Shows a copy button on hover. Copies `copyValue`, or the value when it's a string or number. */
  copyable?: boolean;
  /** Text to copy when the value isn't plain text. */
  copyValue?: string;
  /** Short help shown as a tooltip on an info icon next to the label. */
  hint?: string;
  /** Columns this item spans in the grid layout. */
  span?: number;
  /** Allows inline editing when the list has `onEdit` and the value is a string. */
  editable?: boolean;
  /** Shows the value in a monospace font, for IDs and keys. */
  mono?: boolean;
}

export interface DetailPanelProps {
  items: DetailItem[];
  /**
   * "stacked" puts labels above values, "inline" puts them side by side, "grid" lays items out in columns.
   * @default "inline"
   */
  layout?: "stacked" | "inline" | "grid";
  /**
   * Columns for the grid layout on wide screens. Drops to one column on phones.
   * @default 2
   */
  columns?: 1 | 2 | 3 | 4;
  /** Heading above the list. */
  title?: React.ReactNode;
  /** Short text under the heading. */
  description?: React.ReactNode;
  /** Buttons shown on the right of the heading. */
  actions?: React.ReactNode;
  /** Called with the item and its new text after an inline edit. */
  onEdit?: (item: DetailItem, value: string) => void;
  /**
   * Shown for empty values.
   * @default "—"
   */
  placeholder?: React.ReactNode;
  /**
   * Draws a card border around the list.
   * @default true
   */
  bordered?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const GRID = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };
const SPAN: Record<number, string> = { 2: "sm:col-span-2", 3: "sm:col-span-2 lg:col-span-3", 4: "sm:col-span-2 lg:col-span-4" };
const isEmpty = (v: React.ReactNode) => v === null || v === undefined || v === "" || v === false;

/**
 * The key and value details panel for records: customers, invoices, servers. Values can be
 * copied on hover or edited inline, and empty ones show a dash.
 */
export function DetailPanel({
  items,
  layout = "inline",
  columns = 2,
  title,
  description,
  actions,
  onEdit,
  placeholder = "—",
  bordered = true,
  className,
}: DetailPanelProps) {
  return (
    <section className={cn("w-full text-sm", bordered && "rounded-xl border bg-card", className)}>
      {(title || actions || description) && (
        <header className={cn("flex flex-wrap items-start justify-between gap-3", bordered ? "border-b px-4 py-3" : "pb-3")}>
          <div className="grid min-w-0 gap-0.5">
            {title && <h3 className="text-base font-semibold leading-tight tracking-tight">{title}</h3>}
            {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <dl className={cn(layout === "grid" ? cn("grid grid-cols-1 gap-x-6 gap-y-4", GRID[columns]) : "grid", bordered && (layout === "grid" ? "p-4" : "px-4"))}>
        {items.map((it, i) => {
          const key = it.id ?? (typeof it.label === "string" ? it.label : String(i));
          const empty = isEmpty(it.value);
          const text = it.copyValue ?? (typeof it.value === "string" || typeof it.value === "number" ? String(it.value) : undefined);
          const canEdit = it.editable && !!onEdit && (typeof it.value === "string" || empty);
          const value = canEdit ? (
            <EditableText
              value={typeof it.value === "string" ? it.value : ""}
              placeholder="Add a value"
              onValueChange={(v) => onEdit?.(it, v)}
              className={cn(it.mono && "font-mono text-[13px]")}
              inputClassName={cn(it.mono && "font-mono")}
            />
          ) : empty ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <span className={cn("min-w-0 break-words", it.mono && "font-mono text-[13px]")}>{it.value}</span>
          );
          return (
            <div
              key={key}
              className={cn(
                "group min-w-0",
                layout === "inline" && "grid gap-1 border-b py-3 last:border-b-0 sm:grid-cols-[minmax(8rem,1fr)_2fr] sm:gap-4",
                layout === "stacked" && "grid gap-1 border-b py-3 last:border-b-0",
                layout === "grid" && cn("grid content-start gap-1", it.span && SPAN[Math.min(it.span, columns)])
              )}
            >
              <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                {it.label}
                {it.hint && (
                  <span title={it.hint} className="inline-flex">
                    <Info className="size-3.5" aria-hidden />
                    <span className="sr-only">({it.hint})</span>
                  </span>
                )}
              </dt>
              <dd className="flex min-h-7 min-w-0 items-center gap-1 font-medium text-foreground">
                {value}
                {it.copyable && text && !empty && (
                  <CopyButton
                    value={text}
                    label={`Copy ${typeof it.label === "string" ? it.label.toLowerCase() : "value"}`}
                    className="size-7 shrink-0 opacity-100 sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100"
                  />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
