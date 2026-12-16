"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControllable, useMediaQuery, useNow } from "@/lib/hooks";

const DAY = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfWeek = (d: Date, weekStartsOn: number) => addDays(d, -((d.getDay() - weekStartsOn + 7) % 7));

export interface DateStripProps {
  /** Controlled selected day. */
  value?: Date | null;
  /** Initial day when uncontrolled. Defaults to today. */
  defaultValue?: Date | null;
  /** Called with the newly picked day (at midnight local time). */
  onChange?: (date: Date) => void;
  /** First day shown. Defaults to two weeks before the starting day. */
  min?: Date;
  /** Last day shown. Defaults to twelve weeks after the starting day. */
  max?: Date;
  /** Return true to block a day. */
  disabled?: (date: Date) => boolean;
  /** Days with events: a list of dates, or a function returning true or an event count (up to three dots). */
  marked?: Date[] | ((date: Date) => boolean | number);
  /**
   * First day of the week, used by Home/End and the week buttons. 0 is Sunday, 1 is Monday.
   * @default 1
   */
  weekStartsOn?: 0 | 1;
  /** Locale for weekday and month names. */
  locale?: string;
  /** Accessible name for the strip. */
  label?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Horizontal, scrollable day picker as in booking and fitness apps: weekday and date pills, a today marker,
 * event dots and a month label that follows the scroll. Arrow keys move by day, Home and End jump within the week.
 */
export function DateStrip({
  value,
  defaultValue,
  onChange,
  min,
  max,
  disabled,
  marked,
  weekStartsOn = 1,
  locale = "en-US",
  label = "Choose a day",
  className,
}: DateStripProps) {
  const now = useNow();
  const today = now ? startOfDay(now) : null;
  const [sel, setSel] = useControllable<Date | null>({
    value,
    defaultValue: defaultValue === undefined ? null : defaultValue,
    onChange: onChange as ((d: Date | null) => void) | undefined,
  });
  // Uncontrolled with no default: select today once it's known in the browser.
  const selected = sel ?? (value === undefined && defaultValue === undefined ? today : null);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const scroller = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState("");
  const [focusKey, setFocusKey] = useState<string | null>(null);

  // The range is fixed from the first known anchor so it doesn't shift as the selection changes.
  const [anchor, setAnchor] = useState<Date | null>(null);
  const base = selected ?? today;
  useEffect(() => {
    if (!base) return;
    const b = startOfDay(base);
    setAnchor((a) => {
      if (!a) return b;
      // A controlled value outside the current window re-anchors it.
      const lo = min ? startOfDay(min) : addDays(a, -14);
      const hi = max ? startOfDay(max) : addDays(a, 84);
      return b < lo || b > hi ? b : a;
    });
  }, [base?.getTime(), min?.getTime(), max?.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => {
    if (!anchor) return [];
    const from = startOfWeek(min ? startOfDay(min) : addDays(anchor, -14), weekStartsOn);
    const to = max ? startOfDay(max) : addDays(anchor, 84);
    const out: Date[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
    return out;
  }, [anchor, min?.getTime(), max?.getTime(), weekStartsOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const markedSet = useMemo(() => (Array.isArray(marked) ? new Set(marked.map((d) => key(d))) : null), [marked]);
  const dots = (d: Date) => {
    if (!marked) return 0;
    if (markedSet) return markedSet.has(key(d)) ? 1 : 0;
    const r = (marked as (date: Date) => boolean | number)(d);
    return typeof r === "number" ? Math.min(3, Math.max(0, r)) : r ? 1 : 0;
  };
  const isOff = (d: Date) => (min && d < startOfDay(min)) || (max && d > startOfDay(max)) || !!disabled?.(d);

  const weekday = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short" }), [locale]);
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }), [locale]);
  const full = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" }), [locale]);

  const selKey = selected ? key(selected) : null;
  const tabKey = focusKey && days.some((d) => key(d) === focusKey) ? focusKey : selKey ?? (today ? key(today) : days[0] && key(days[0]));

  const pill = (k: string) => scroller.current?.querySelector<HTMLElement>(`[data-day="${k}"]`);

  const scrollToKey = (k: string, smooth = true) => {
    const s = scroller.current;
    const el = pill(k);
    if (!s || !el) return;
    const left = el.offsetLeft - (s.clientWidth - el.offsetWidth) / 2;
    s.scrollTo({ left, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
  };

  const updateMonth = () => {
    const s = scroller.current;
    if (!s || !days.length) return;
    const first = [...s.querySelectorAll<HTMLElement>("[data-day]")].find((el) => el.offsetLeft + el.offsetWidth / 2 >= s.scrollLeft);
    const d = first ? days[Number(first.dataset.index)] : days[0];
    if (d) setMonth(monthFmt.format(d));
  };

  // Keep the selected day centred whenever it changes (or once the strip first renders).
  const first = useRef(true);
  useEffect(() => {
    if (!days.length) return;
    const k = selKey ?? (today ? key(today) : null);
    if (k) scrollToKey(k, !first.current);
    first.current = false;
    updateMonth();
  }, [selKey, days]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (d: Date) => {
    if (isOff(d)) return;
    setSel(d);
    setFocusKey(key(d));
  };

  const focusDay = (d: Date) => {
    setFocusKey(key(d));
    requestAnimationFrame(() => pill(key(d))?.focus({ preventScroll: true }));
  };

  /** Nearest selectable day from `start`, stepping by `dir`. */
  const seek = (start: number, dir: number) => {
    for (let i = start; i >= 0 && i < days.length; i += dir) if (!isOff(days[i])) return days[i];
    return null;
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = days[i];
    let next: Date | null = null;
    if (e.key === "ArrowRight") next = seek(i + 1, 1);
    else if (e.key === "ArrowLeft") next = seek(i - 1, -1);
    else if (e.key === "Home" || e.key === "End") {
      const ws = startOfWeek(d, weekStartsOn);
      const wi = Math.round((ws.getTime() - days[0].getTime()) / DAY);
      next = e.key === "Home" ? seek(Math.max(0, wi), 1) : seek(Math.min(days.length - 1, wi + 6), -1);
    } else return;
    e.preventDefault();
    if (!next) return;
    pick(next);
    focusDay(next);
  };

  const scrollWeek = (dir: number) => {
    const s = scroller.current;
    const el = s?.querySelector<HTMLElement>("[data-day]");
    if (!s || !el) return;
    const step = (el.offsetWidth + 6) * 7;
    s.scrollBy({ left: dir * step, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const navBtn =
    "grid size-8 shrink-0 place-items-center rounded-md border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className={cn("grid w-full min-w-0 gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="min-h-5 text-sm font-semibold tabular-nums">{month}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => scrollWeek(-1)} aria-label="Previous week" className={navBtn}>
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => scrollWeek(1)} aria-label="Next week" className={navBtn}>
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div
        ref={scroller}
        role="listbox"
        aria-label={label}
        aria-orientation="horizontal"
        onScroll={updateMonth}
        className="relative flex snap-x snap-proximity gap-1.5 overflow-x-auto scroll-px-2 py-1 scrollbar-none"
      >
        {days.length === 0
          ? Array.from({ length: 7 }, (_, i) => <span key={i} aria-hidden className="h-[72px] w-12 shrink-0 rounded-xl bg-muted/60" />)
          : days.map((d, i) => {
              const k = key(d);
              const isSel = k === selKey;
              const isToday = !!today && k === key(today);
              const off = isOff(d);
              const n = dots(d);
              return (
                <button
                  key={k}
                  type="button"
                  role="option"
                  data-day={k}
                  data-index={i}
                  aria-selected={isSel}
                  aria-disabled={off || undefined}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`${full.format(d)}${isToday ? ", today" : ""}${n ? `, ${n === 1 ? "has events" : `${n} events`}` : ""}`}
                  tabIndex={k === tabKey ? 0 : -1}
                  onClick={() => pick(d)}
                  onFocus={() => setFocusKey(k)}
                  onKeyDown={(e) => onKey(e, i)}
                  className={cn(
                    "relative flex h-[72px] w-12 shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-xl border text-center transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSel
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-transparent hover:bg-accent",
                    !isSel && isToday && "border-primary/40",
                    off && "cursor-not-allowed opacity-40 hover:bg-transparent"
                  )}
                >
                  <span className={cn("text-[11px] font-medium uppercase", isSel ? "text-primary-foreground/80" : "text-muted-foreground")}>
                    {weekday.format(d)}
                  </span>
                  <span className={cn("text-lg font-semibold leading-none tabular-nums", off && "line-through decoration-1")}>{d.getDate()}</span>
                  <span aria-hidden className="flex h-1.5 items-center gap-0.5">
                    {Array.from({ length: n }, (_, j) => (
                      <span key={j} className={cn("size-1 rounded-full", isSel ? "bg-primary-foreground" : "bg-primary")} />
                    ))}
                  </span>
                  {isToday && !isSel && (
                    <span aria-hidden className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1 text-[9px] font-semibold leading-3 text-primary-foreground">
                      Today
                    </span>
                  )}
                </button>
              );
            })}
      </div>
    </div>
  );
}
