"use client";

import { useMemo, useState } from "react";
import { useControllable, useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface CronInputProps {
  /** Controlled cron expression (5 fields: minute hour day month weekday). */
  value?: string;
  /** Initial expression when uncontrolled. */
  defaultValue?: string;
  /** Called with the new expression. */
  onValueChange?: (value: string) => void;
  /**
   * How many upcoming runs to list.
   * @default 3
   */
  preview?: number;
  /** Extra classes for the root element. */
  className?: string;
}

type Mode = "minutes" | "hourly" | "daily" | "weekly" | "monthly" | "custom";
const MODES: { id: Mode; label: string }[] = [
  { id: "minutes", label: "Minutes" },
  { id: "hourly", label: "Hourly" },
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "custom", label: "Custom" },
];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const LIMITS: [number, number][] = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6],
];

/** Expands one cron field into the set of numbers it matches, or null if it's invalid. */
function expand(field: string, [lo, hi]: [number, number]): Set<number> | null {
  const out = new Set<number>();
  for (const part of field.split(",")) {
    const m = part.match(/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/);
    if (!m) return null;
    let [a, b] = [lo, hi];
    if (m[1] !== "*") {
      const [x, y] = m[1].split("-").map(Number);
      [a, b] = [x, y ?? (m[2] ? hi : x)];
    }
    const by = m[2] ? Number(m[2]) : 1;
    if (a < lo || b > (hi === 6 ? 7 : hi) || a > b || by < 1) return null;
    for (let n = a; n <= b; n += by) out.add(hi === 6 && n === 7 ? 0 : n);
  }
  return out;
}

/** Checks a 5-field cron expression. */
export function isValidCron(expr: string) {
  const f = expr.trim().split(/\s+/);
  return f.length === 5 && f.every((x, i) => expand(x, LIMITS[i]) !== null);
}

const pad = (n: number) => String(n).padStart(2, "0");
const time12 = (h: number, m: number) => `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
const list = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const ordinal = (n: number) => `${n}${[, "st", "nd", "rd"][(n % 100 >> 3) ^ 1 && n % 10] || "th"}`;

/** Describes a cron expression in plain English, e.g. "At 9:00 AM on Monday through Friday". */
export function describeCron(expr: string): string {
  if (!isValidCron(expr)) return "Not a valid schedule";
  const [mi, ho, dom, mon, dow] = expr.trim().split(/\s+/);
  const num = (s: string) => /^\d+$/.test(s);
  let when: string;
  if (num(mi) && num(ho)) when = `At ${time12(+ho, +mi)}`;
  else if (mi === "*" && ho === "*") when = "Every minute";
  else if (/^\*\/\d+$/.test(mi) && ho === "*") when = `Every ${mi.slice(2)} minutes`;
  else if (num(mi) && ho === "*") when = +mi === 0 ? "Every hour, on the hour" : `At ${mi} minutes past every hour`;
  else if (num(mi) && /^\*\/\d+$/.test(ho)) when = +mi === 0 ? `Every ${ho.slice(2)} hours` : `At ${mi} minutes past every ${ho.slice(2)} hours`;
  else if (num(mi) && /^\d+(,\d+)+$/.test(ho)) when = `At ${list(ho.split(",").map((h) => time12(+h, +mi)))}`;
  else when = `At minute ${mi} past hour ${ho}`;
  const parts = [when];
  if (dow !== "*") {
    const r = dow.match(/^(\d)-(\d)$/);
    parts.push(r ? `on ${DAY_NAMES[+r[1] % 7]} through ${DAY_NAMES[+r[2] % 7]}` : `on ${list([...(expand(dow, LIMITS[4]) ?? [])].sort().map((d) => DAY_NAMES[d]))}`);
  }
  if (dom !== "*") parts.push(`${dow !== "*" ? "or " : ""}on the ${list([...(expand(dom, LIMITS[2]) ?? [])].map(ordinal))} of the month`);
  if (mon !== "*") parts.push(`in ${list([...(expand(mon, LIMITS[3]) ?? [])].map((m) => MONTH_NAMES[m - 1]))}`);
  return parts.join(" ");
}

/** The next `count` times the expression fires after `from` (local time). */
export function nextCronRuns(expr: string, from: Date, count = 3): Date[] {
  if (!isValidCron(expr)) return [];
  const f = expr.trim().split(/\s+/);
  const [mins, hours, doms, mons, dows] = f.map((x, i) => expand(x, LIMITS[i])!);
  const domAll = f[2] === "*";
  const dowAll = f[4] === "*";
  const out: Date[] = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let day = 0; day < 366 * 5 && out.length < count; day++, d.setDate(d.getDate() + 1)) {
    if (!mons.has(d.getMonth() + 1)) continue;
    const domOk = doms.has(d.getDate());
    const dowOk = dows.has(d.getDay());
    if (!(domAll && dowAll ? true : domAll ? dowOk : dowAll ? domOk : domOk || dowOk)) continue;
    for (const h of [...hours].sort((a, b) => a - b))
      for (const m of [...mins].sort((a, b) => a - b)) {
        const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
        if (t > from && out.length < count) out.push(t);
      }
  }
  return out;
}

function detect(expr: string): Mode {
  const [mi, ho, dom, mon, dow] = expr.trim().split(/\s+/);
  if (mon !== "*") return "custom";
  if (/^\*\/\d+$/.test(mi) && ho === "*" && dom === "*" && dow === "*") return "minutes";
  if (/^\d+$/.test(mi) && ho === "*" && dom === "*" && dow === "*") return "hourly";
  if (/^\d+$/.test(mi) && /^\d+$/.test(ho)) {
    if (dom === "*" && dow === "*") return "daily";
    if (dom === "*" && /^[\d,-]+$/.test(dow)) return "weekly";
    if (/^\d+$/.test(dom) && dow === "*") return "monthly";
  }
  return "custom";
}

const field = "h-9 rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/25";

/**
 * Build a cron schedule without remembering the syntax: pick how often, then the details.
 * It shows the expression, a plain-English description and the next few run times.
 */
export function CronInput({ value, defaultValue = "0 9 * * 1-5", onValueChange, preview = 3, className }: CronInputProps) {
  const [expr, setExpr] = useControllable({ value, defaultValue, onChange: onValueChange });
  const [mode, setMode] = useState<Mode>(() => detect(expr));
  const [draft, setDraft] = useState(expr);
  const now = useNow(60_000);
  const valid = isValidCron(expr);
  const [mi, ho, dom, , dow] = expr.trim().split(/\s+/).concat(["*", "*", "*", "*", "*"]);
  const num = (s: string, fallback: number) => (/^\d+$/.test(s) ? Number(s) : fallback);
  const minute = num(mi, 0);
  const hour = num(ho, 9);
  const time = `${pad(hour)}:${pad(minute)}`;
  const days = useMemo(() => (/^[\d,-]+$/.test(dow) ? [...(expand(dow, LIMITS[4]) ?? [])] : [1]), [dow]);
  const runs = useMemo(() => (now ? nextCronRuns(expr, now, preview) : []), [expr, now, preview]);

  const update = (e: string) => {
    setExpr(e);
    setDraft(e);
  };
  const switchMode = (m: Mode) => {
    setMode(m);
    if (m === "minutes") update("*/15 * * * *");
    if (m === "hourly") update(`${minute} * * * *`);
    if (m === "daily") update(`${minute} ${hour} * * *`);
    if (m === "weekly") update(`${minute} ${hour} * * ${days.sort().join(",") || 1}`);
    if (m === "monthly") update(`${minute} ${hour} ${num(dom, 1)} * *`);
    if (m === "custom") setDraft(expr);
  };
  const setTime = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    if (Number.isNaN(h)) return;
    const f = expr.trim().split(/\s+/);
    f[0] = String(m);
    f[1] = String(h);
    update(f.join(" "));
  };

  return (
    <div className={cn("grid w-full max-w-lg gap-4", className)}>
      <div role="tablist" aria-label="Frequency" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
        {MODES.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} onClick={() => switchMode(m.id)} className={cn("h-7 flex-1 rounded-md px-2 text-xs font-medium transition-colors", mode === m.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-9 flex-wrap items-center gap-2 text-sm">
        {mode === "minutes" && (
          <>
            Every
            <select aria-label="Minutes" value={mi.slice(2)} onChange={(e) => update(`*/${e.target.value} * * * *`)} className={field}>
              {[1, 2, 5, 10, 15, 20, 30].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            minutes
          </>
        )}
        {mode === "hourly" && (
          <>
            At
            <select aria-label="Minute" value={minute} onChange={(e) => update(`${e.target.value} * * * *`)} className={field}>
              {Array.from({ length: 12 }, (_, i) => i * 5).map((n) => (
                <option key={n} value={n}>
                  :{pad(n)}
                </option>
              ))}
            </select>
            past every hour
          </>
        )}
        {(mode === "daily" || mode === "weekly" || mode === "monthly") && (
          <>
            {mode === "monthly" && (
              <>
                On day
                <select aria-label="Day of month" value={num(dom, 1)} onChange={(e) => update(`${minute} ${hour} ${e.target.value} * *`)} className={field}>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </>
            )}
            at
            <input type="time" aria-label="Time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </>
        )}
        {mode === "weekly" && (
          <div role="group" aria-label="Days" className="flex w-full gap-1">
            {DAY_NAMES.map((d, i) => {
              const on = days.includes(i);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={d}
                  onClick={() => {
                    const next = on ? days.filter((x) => x !== i) : [...days, i];
                    if (next.length) update(`${minute} ${hour} * * ${next.sort((a, b) => a - b).join(",")}`);
                  }}
                  className={cn("h-8 flex-1 rounded-md border text-xs font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}
                >
                  {d.slice(0, 2)}
                </button>
              );
            })}
          </div>
        )}
        {mode === "custom" && (
          <input
            aria-label="Cron expression"
            aria-invalid={!isValidCron(draft)}
            value={draft}
            spellCheck={false}
            onChange={(e) => {
              setDraft(e.target.value);
              if (isValidCron(e.target.value)) setExpr(e.target.value.trim().replace(/\s+/g, " "));
            }}
            placeholder="*/5 * * * *"
            className={cn(field, "w-full font-mono", !isValidCron(draft) && "border-destructive")}
          />
        )}
      </div>

      <div className="grid gap-2 rounded-xl border bg-muted/40 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <code className="font-mono text-sm">{expr}</code>
          <span className="text-[11px] text-muted-foreground">minute · hour · day · month · weekday</span>
        </div>
        <p className={cn("text-sm font-medium", !valid && "text-destructive")} aria-live="polite">
          {describeCron(expr)}
        </p>
        {runs.length > 0 && (
          <ul className="grid gap-0.5 text-xs text-muted-foreground">
            {runs.map((r) => (
              <li key={r.getTime()} className="tabular-nums">
                {r.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
