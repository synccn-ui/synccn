"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useControllable } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface TimeSlot {
  /** The day, at any time. */
  date: Date;
  /** "HH:mm", 24-hour. */
  time: string;
}

export interface TimeSlotsProps {
  /** Days to offer, in order. */
  days: Date[];
  /** Times offered each day, "HH:mm" 24-hour, e.g. ["09:00", "09:30"]. */
  times: string[];
  /** Return false to show a slot as taken. */
  isAvailable?: (date: Date, time: string) => boolean;
  /** Controlled selection. */
  value?: TimeSlot | null;
  /** Initial selection when uncontrolled. */
  defaultValue?: TimeSlot | null;
  /** Called when a slot is picked. */
  onValueChange?: (value: TimeSlot | null) => void;
  /** Controlled day. Defaults to the first day with a free slot. */
  day?: Date;
  /** Called when another day is chosen. */
  onDayChange?: (day: Date) => void;
  /**
   * Shows times as 2:30 PM instead of 14:30.
   * @default true
   */
  hour12?: boolean;
  /** Time zone label shown under the times, e.g. "Pacific Time". */
  timeZoneLabel?: string;
  /** Extra classes for the root element. */
  className?: string;
}

const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const formatSlotTime = (t: string, hour12 = true) => {
  const [h, m] = t.split(":").map(Number);
  if (!hour12) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/**
 * An appointment picker like Cal.com's: a strip of days, then the free times for the chosen
 * day. Taken slots are shown struck out so people can see how busy a day is.
 */
export function TimeSlots({ days, times, isAvailable = () => true, value, defaultValue = null, onValueChange, day, onDayChange, hour12 = true, timeZoneLabel, className }: TimeSlotsProps) {
  const [sel, setSel] = useControllable<TimeSlot | null>({ value, defaultValue, onChange: onValueChange });
  const firstFree = days.find((d) => times.some((t) => isAvailable(d, t))) ?? days[0];
  const [active, setActive] = useControllable<Date | undefined>({ value: day, defaultValue: sel?.date ?? firstFree, onChange: (d) => d && onDayChange?.(d) });
  const strip = useRef<HTMLDivElement>(null);
  const current = active ?? days[0];
  const free = (d: Date) => times.filter((t) => isAvailable(d, t)).length;
  const scroll = (dir: number) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className={cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-4", className)}>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Earlier days" onClick={() => scroll(-1)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
          <ChevronLeft className="size-4" />
        </button>
        <div ref={strip} role="radiogroup" aria-label="Day" className="flex min-w-0 flex-1 snap-x gap-1.5 overflow-x-auto scroll-smooth py-1 scrollbar-none">
          {days.map((d) => {
            const on = current && same(d, current);
            const n = free(d);
            return (
              <button
                key={d.toDateString()}
                type="button"
                role="radio"
                aria-checked={!!on}
                disabled={!n}
                onClick={() => setActive(d)}
                className={cn(
                  "grid w-14 shrink-0 snap-start justify-items-center gap-0.5 rounded-xl border py-2 text-xs transition-colors disabled:opacity-35",
                  on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"
                )}
              >
                <span className={cn("text-[11px] uppercase", !on && "text-muted-foreground")}>{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                <span className="text-base font-semibold tabular-nums">{d.getDate()}</span>
                <span className={cn("size-1 rounded-full", n ? (on ? "bg-primary-foreground" : "bg-success") : "bg-transparent")} aria-hidden />
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="Later days" onClick={() => scroll(1)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{current?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        <div role="radiogroup" aria-label="Time" className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
          {times.map((t) => {
            const ok = current && isAvailable(current, t);
            const on = !!sel && !!current && same(sel.date, current) && sel.time === t;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={!ok}
                onClick={() => current && setSel({ date: current, time: t })}
                className={cn(
                  "h-9 rounded-lg border text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:line-through",
                  on ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:border-primary/60 enabled:hover:bg-accent"
                )}
              >
                {formatSlotTime(t, hour12)}
              </button>
            );
          })}
        </div>
        {timeZoneLabel && <p className="text-xs text-muted-foreground">Times in {timeZoneLabel}</p>}
      </div>
    </div>
  );
}
