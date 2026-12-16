"use client";

import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, CircleAlert, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAutoSide, useClickOutside, useControllable, usePresence } from "@/lib/hooks";

/** How a duration is written back into the field. */
export type DurationFormat = "short" | "long" | "clock";

/** A quick pick in the presets menu. */
export interface DurationPreset {
  /** Text shown in the menu. */
  label: string;
  /** Length in seconds. */
  seconds: number;
}

const UNITS: Record<string, number> = {
  w: 604800,
  wk: 604800,
  wks: 604800,
  week: 604800,
  weeks: 604800,
  d: 86400,
  day: 86400,
  days: 86400,
  h: 3600,
  hr: 3600,
  hrs: 3600,
  hour: 3600,
  hours: 3600,
  m: 60,
  min: 60,
  mins: 60,
  minute: 60,
  minutes: 60,
  s: 1,
  sec: 1,
  secs: 1,
  second: 1,
  seconds: 1,
};

/**
 * Parses text like "1h 30m", "90m", "1:30", "2.5h", "1d 4h" or "45" into seconds.
 * A bare number is read in `defaultUnit` (minutes unless given). Returns null when it can't be read.
 */
export function parseDuration(input: string, defaultUnit: "s" | "m" | "h" = "m"): number | null {
  const s = input.trim().toLowerCase().replace(/,/g, ".");
  if (!s) return null;
  // Clock: h:mm or h:mm:ss
  const clock = /^(-)?(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(s);
  if (clock) {
    const [, neg, h, m, sec] = clock;
    const total = +h * 3600 + +m * 60 + (sec ? +sec : 0);
    return neg ? -total : total;
  }
  // Bare number
  if (/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return Math.round(parseFloat(s) * UNITS[defaultUnit]);
  // Unit pairs: 1d 4h, 1h30m, 2.5 hours, 1 hr and 15 mins
  const cleaned = s.replace(/\band\b/g, " ");
  const re = /(\d+(?:\.\d+)?|\.\d+)\s*([a-z]+)/g;
  let total = 0;
  let used = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned))) {
    const unit = UNITS[m[2]];
    if (unit == null) return null;
    total += parseFloat(m[1]) * unit;
    used += m[0];
  }
  if (!used || cleaned.replace(re, "").replace(/\s+/g, "") !== "") return null;
  return Math.round(total);
}

/** Turns seconds into text: "1h 30m" (short), "1 hour 30 minutes" (long) or "1:30" (clock). */
export function formatDuration(seconds: number, format: DurationFormat = "short"): string {
  const neg = seconds < 0;
  let rest = Math.round(Math.abs(seconds));
  if (format === "clock") {
    const h = Math.floor(rest / 3600);
    const m = Math.floor((rest % 3600) / 60);
    const s = rest % 60;
    return `${neg ? "-" : ""}${h}:${String(m).padStart(2, "0")}${s ? `:${String(s).padStart(2, "0")}` : ""}`;
  }
  const parts: string[] = [];
  const units: [number, string, string][] = [
    [86400, "d", "day"],
    [3600, "h", "hour"],
    [60, "m", "minute"],
    [1, "s", "second"],
  ];
  for (const [size, short, long] of units) {
    const n = Math.floor(rest / size);
    rest -= n * size;
    if (n) parts.push(format === "long" ? `${n} ${long}${n === 1 ? "" : "s"}` : `${n}${short}`);
  }
  if (!parts.length) return format === "long" ? "0 minutes" : "0m";
  return (neg ? "-" : "") + parts.join(" ");
}

export interface DurationInputProps {
  /** Controlled value in seconds (null when empty). */
  value?: number | null;
  /** Initial value in seconds when uncontrolled. */
  defaultValue?: number | null;
  /** Called with the parsed seconds, or null when cleared. Invalid text doesn't call it. */
  onValueChange?: (seconds: number | null) => void;
  /** How the value is shown after blur. */
  format?: DurationFormat;
  /** Seconds added or removed by ↑/↓. */
  step?: number;
  /** Seconds added or removed by Shift+↑/↓. Defaults to 12 × step. */
  largeStep?: number;
  /** Shortest allowed duration in seconds. */
  min?: number;
  /** Longest allowed duration in seconds. */
  max?: number;
  /** Unit for a bare number such as "45". */
  defaultUnit?: "s" | "m" | "h";
  /** Quick picks shown in a menu at the end of the field. */
  presets?: DurationPreset[];
  /** Shown when empty. */
  placeholder?: string;
  /** Error message to show; overrides the built-in parse and range messages. */
  error?: React.ReactNode;
  /** Marks the field invalid (set by FormField). */
  invalid?: boolean;
  /** Hides the built-in message line, e.g. when FormField shows the error. */
  hideMessage?: boolean;
  /** Disables the field. */
  disabled?: boolean;
  /** Id for the input, so a label can point at it. */
  id?: string;
  /** Name for form submission; the hidden value is in seconds. */
  name?: string;
  /** Accessible name when there's no visible label. */
  "aria-label"?: string;
  /** Ids of elements that describe the field. */
  "aria-describedby"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Duration field that understands "1h 30m", "90m", "1:30", "2.5h" and "1d 4h", stores seconds,
 * and tidies the text on blur. Arrow keys step the value; Shift steps further.
 */
export function DurationInput({
  value,
  defaultValue = null,
  onValueChange,
  format = "short",
  step = 300,
  largeStep,
  min = 0,
  max = Infinity,
  defaultUnit = "m",
  presets,
  placeholder = "e.g. 1h 30m",
  error,
  invalid,
  hideMessage,
  disabled,
  id: idProp,
  name,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  className,
}: DurationInputProps) {
  const [seconds, setSeconds] = useControllable<number | null>({ value, defaultValue, onChange: onValueChange });
  const show = (v: number | null) => (v == null ? "" : formatDuration(v, format));
  const [text, setText] = useState(() => show(seconds));
  const [focused, setFocused] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const msgId = `${uid}-msg`;
  const menuId = `${uid}-menu`;
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const { mounted, closing } = usePresence(open, 120);
  const side = useAutoSide(root, panel, mounted);
  useClickOutside(root, () => setOpen(false), open);
  const [activePreset, setActivePreset] = useState(0);

  // Reflect outside changes when the user isn't typing.
  useEffect(() => {
    if (!focused) setText(show(seconds));
  }, [seconds, format]); // eslint-disable-line react-hooks/exhaustive-deps

  const rangeError = (v: number) =>
    v < min ? `Must be at least ${formatDuration(min, "long")}.` : v > max ? `Must be at most ${formatDuration(max, "long")}.` : null;

  const commitText = (t: string, tidy: boolean) => {
    if (!t.trim()) {
      setProblem(null);
      setSeconds(null);
      return;
    }
    const v = parseDuration(t, defaultUnit);
    if (v == null) {
      setProblem("Try a format like 1h 30m, 90m or 1:30.");
      return;
    }
    const r = rangeError(v);
    setProblem(r);
    if (r) return;
    setSeconds(v);
    if (tidy) setText(show(v));
  };

  const bump = (dir: 1 | -1, big: boolean) => {
    const base = parseDuration(text, defaultUnit) ?? seconds ?? 0;
    const size = big ? (largeStep ?? step * 12) : step;
    // Snap to the step grid, then move one step.
    const snapped = dir > 0 ? Math.floor(base / size) * size + size : Math.ceil(base / size) * size - size;
    const v = Math.min(max, Math.max(min, snapped));
    setProblem(null);
    setSeconds(v);
    setText(show(v));
  };

  const choosePreset = (p: DurationPreset) => {
    const v = Math.min(max, Math.max(min, p.seconds));
    setProblem(null);
    setSeconds(v);
    setText(show(v));
    setOpen(false);
    field.current?.focus();
  };

  useEffect(() => {
    if (open) setActivePreset(Math.max(0, presets?.findIndex((p) => p.seconds === seconds) ?? 0));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const message = error ?? problem;
  const isInvalid = invalid || !!message;
  const hint = !focused && seconds != null && !message && format !== "long" ? formatDuration(seconds, "long") : null;

  return (
    <div className={cn("grid w-full gap-1.5", className)}>
      <div ref={root} className="relative">
        <div
          aria-invalid={isInvalid || undefined}
          className={cn(
            "flex h-9 w-full items-center overflow-hidden rounded-md border border-input bg-background shadow-xs transition-[border-color,box-shadow]",
            "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25",
            "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
            disabled && "pointer-events-none opacity-50"
          )}
        >
          <Clock aria-hidden className="ml-3 size-4 shrink-0 text-muted-foreground" />
          <input
            ref={field}
            id={id}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            role="spinbutton"
            aria-label={ariaLabel}
            aria-valuenow={seconds ?? undefined}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-valuetext={seconds != null ? formatDuration(seconds, "long") : undefined}
            aria-invalid={isInvalid || undefined}
            aria-describedby={[describedBy, message && !hideMessage ? msgId : null].filter(Boolean).join(" ") || undefined}
            disabled={disabled}
            placeholder={placeholder}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (problem) setProblem(null);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              commitText(text, true);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") (e.preventDefault(), bump(1, e.shiftKey));
              else if (e.key === "ArrowDown") (e.preventDefault(), bump(-1, e.shiftKey));
              else if (e.key === "Enter") commitText(text, true);
              else if (e.key === "Escape" && !open) setText(show(seconds));
            }}
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-base tabular-nums outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          {presets && presets.length > 0 && (
            <button
              type="button"
              aria-label="Duration presets"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={open ? menuId : undefined}
              disabled={disabled}
              onClick={() => setOpen((o) => !o)}
              onKeyDown={(e) => {
                if (!open) {
                  if (e.key === "ArrowDown") (e.preventDefault(), setOpen(true));
                  return;
                }
                if (e.key === "ArrowDown") (e.preventDefault(), setActivePreset((a) => Math.min(presets.length - 1, a + 1)));
                else if (e.key === "ArrowUp") (e.preventDefault(), setActivePreset((a) => Math.max(0, a - 1)));
                else if (e.key === "Enter" || e.key === " ") (e.preventDefault(), choosePreset(presets[activePreset]));
                else if (e.key === "Escape") (e.preventDefault(), setOpen(false));
                else if (e.key === "Tab") setOpen(false);
              }}
              aria-activedescendant={open ? `${uid}-p${activePreset}` : undefined}
              className="flex h-full shrink-0 items-center gap-1 border-l px-2.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:outline-none"
            >
              Presets
              <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
            </button>
          )}
        </div>
        {mounted && presets && (
          <div
            ref={panel}
            className={cn(
              "absolute right-0 z-50 w-44 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg shadow-black/5",
              side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
              closing ? "animate-out" : "animate-in"
            )}
          >
            <ul id={menuId} role="listbox" aria-label="Duration presets" className="max-h-60 overflow-auto p-1 scrollbar-thin">
              {presets.map((p, i) => (
                <li
                  key={p.label}
                  id={`${uid}-p${i}`}
                  role="option"
                  aria-selected={p.seconds === seconds}
                  onPointerMove={() => setActivePreset(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choosePreset(p)}
                  className={cn(
                    "flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm",
                    i === activePreset && "bg-accent"
                  )}
                >
                  <span>{p.label}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatDuration(p.seconds, "clock")}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {name && <input type="hidden" name={name} value={seconds ?? ""} />}
      {!hideMessage && message ? (
        <p id={msgId} role="alert" className="flex items-center gap-1.5 text-[13px] text-destructive">
          <CircleAlert className="size-3.5 shrink-0" />
          {message}
        </p>
      ) : (
        !hideMessage && hint && <p className="text-[13px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
