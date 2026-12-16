"use client";

import type * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Globe, MapPin, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAutoSide, useClickOutside, useControllable, useEscape, useNow, usePresence } from "@/lib/hooks";

/** One time zone with its display details, worked out for a given moment. */
export interface TimezoneInfo {
  /** IANA name, e.g. "Asia/Kolkata". */
  id: string;
  /** City part of the name, e.g. "Kolkata". */
  city: string;
  /** Region heading, e.g. "Asia". */
  region: string;
  /** Minutes ahead of UTC (negative when behind). */
  offset: number;
  /** Offset label, e.g. "GMT+5:30". */
  offsetLabel: string;
  /** Short name where the locale has one, e.g. "PST"; otherwise the offset label. */
  abbr: string;
  /** Long name, e.g. "India Standard Time". */
  longName: string;
}

const FALLBACK_ZONES = [
  "Pacific/Honolulu",
  "America/Anchorage",
  "America/Los_Angeles",
  "America/Vancouver",
  "America/Denver",
  "America/Phoenix",
  "America/Chicago",
  "America/Mexico_City",
  "America/New_York",
  "America/Toronto",
  "America/Bogota",
  "America/Lima",
  "America/Halifax",
  "America/Santiago",
  "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires",
  "America/St_Johns",
  "Atlantic/Azores",
  "Atlantic/Reykjavik",
  "Europe/London",
  "Europe/Dublin",
  "Europe/Lisbon",
  "Africa/Lagos",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Europe/Athens",
  "Europe/Helsinki",
  "Europe/Kyiv",
  "Europe/Istanbul",
  "Europe/Moscow",
  "Africa/Nairobi",
  "Asia/Riyadh",
  "Asia/Tehran",
  "Asia/Dubai",
  "Asia/Kabul",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Dhaka",
  "Asia/Yangon",
  "Asia/Bangkok",
  "Asia/Jakarta",
  "Asia/Ho_Chi_Minh",
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Singapore",
  "Asia/Taipei",
  "Asia/Manila",
  "Australia/Perth",
  "Asia/Seoul",
  "Asia/Tokyo",
  "Australia/Darwin",
  "Australia/Adelaide",
  "Australia/Brisbane",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Guam",
  "Pacific/Noumea",
  "Pacific/Auckland",
  "Pacific/Fiji",
  "Pacific/Chatham",
  "Pacific/Tongatapu",
  "Pacific/Kiritimati",
  "UTC",
];

const REGION_ORDER = ["America", "Europe", "Africa", "Asia", "Australia", "Pacific", "Atlantic", "Indian", "Antarctica", "Other"];

/** Every IANA zone the runtime knows, or a list of common ones on older runtimes. */
export function getTimezoneIds(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone");
    if (list && list.length) return list.includes("UTC") ? list : [...list, "UTC"];
  } catch {
    // fall through
  }
  return FALLBACK_ZONES;
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
const fmt = (timeZone: string, opts: Intl.DateTimeFormatOptions, key: string) => {
  const k = `${timeZone}|${key}`;
  let f = fmtCache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone, ...opts });
    fmtCache.set(k, f);
  }
  return f;
};
const part = (f: Intl.DateTimeFormat, d: Date) => f.formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "";

/** Minutes the zone is ahead of UTC at `date`. */
export function getTimezoneOffset(timeZone: string, date: Date): number {
  const f = fmt(
    timeZone,
    { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" },
    "wall"
  );
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const wall = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  return Math.round((wall - Math.floor(date.getTime() / 60000) * 60000) / 60000);
}

/** Formats an offset in minutes as "GMT+5:30", "GMT-8" or "GMT". */
export function formatOffset(minutes: number): string {
  if (!minutes) return "GMT";
  const a = Math.abs(minutes);
  const h = Math.floor(a / 60);
  const m = a % 60;
  return `GMT${minutes < 0 ? "-" : "+"}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

/** Works out the city, region, offset and names of a zone at `date`. */
export function getTimezoneInfo(id: string, date: Date): TimezoneInfo {
  const segs = id.split("/");
  const region = segs.length > 1 && REGION_ORDER.includes(segs[0]) ? segs[0] : "Other";
  const city = (segs.length > 1 ? segs[segs.length - 1] : id).replace(/_/g, " ");
  let offset = 0;
  let abbr = "";
  let longName = "";
  try {
    offset = getTimezoneOffset(id, date);
    abbr = part(fmt(id, { timeZoneName: "short" }, "short"), date);
    longName = part(fmt(id, { timeZoneName: "long" }, "long"), date);
  } catch {
    // Unknown zone in this runtime.
  }
  const offsetLabel = formatOffset(offset);
  if (!abbr || /^(GMT|UTC)[+-]/.test(abbr)) abbr = offsetLabel;
  return { id, city, region, offset, offsetLabel, abbr, longName };
}

const initials = (s: string) =>
  s
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toLowerCase();

const matches = (z: TimezoneInfo, raw: string) => {
  const q = raw.trim().toLowerCase().replace(/^utc/, "gmt");
  if (!q) return true;
  if (/^[+\-−]?\d/.test(q) || q.startsWith("gmt")) {
    const norm = q.replace("−", "-").replace(/^gmt\s*/, "");
    const label = z.offsetLabel.toLowerCase().replace(/^gmt/, "");
    if (!norm) return z.offset === 0 || label.startsWith(norm);
    const signed = /^[+-]/.test(norm) ? norm : `+${norm}`;
    return label.startsWith(signed) || (norm === "0" && z.offset === 0);
  }
  return (
    z.city.toLowerCase().includes(q) ||
    z.id.toLowerCase().replace(/_/g, " ").includes(q) ||
    z.abbr.toLowerCase() === q ||
    z.longName.toLowerCase().includes(q) ||
    (q.length >= 2 && initials(z.longName) === q)
  );
};

export interface TimezoneSelectProps {
  /** Controlled IANA zone, e.g. "Europe/Berlin". */
  value?: string;
  /** Initial zone when uncontrolled. */
  defaultValue?: string;
  /** Called with the chosen zone. */
  onValueChange?: (timeZone: string) => void;
  /** Limit the list to these zones. Defaults to every zone the browser supports. */
  timeZones?: string[];
  /** Suggest the browser's zone at the top of the list after mount. */
  detect?: boolean;
  /** Show the current time in each zone. */
  showTime?: boolean;
  /** Use a 24-hour clock for the times. */
  hour12?: boolean;
  /** Shown when nothing is selected. */
  placeholder?: string;
  /** Placeholder for the search field. */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. */
  empty?: React.ReactNode;
  /** Disables the trigger. */
  disabled?: boolean;
  /** Marks the field invalid for styling and assistive tech. */
  invalid?: boolean;
  /** Id for the trigger, so a label can point at it. */
  id?: string;
  /** Accessible name when there's no visible label. */
  "aria-label"?: string;
  /** Ids of elements that describe the field. */
  "aria-describedby"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

type Row = { key: string; zone: TimezoneInfo; suggested?: boolean };

/**
 * Searchable time zone picker grouped by region and sorted by UTC offset, with the live time
 * in each zone. Search by city, abbreviation or offset; the browser's zone is suggested first.
 */
export function TimezoneSelect({
  value,
  defaultValue,
  onValueChange,
  timeZones,
  detect = true,
  showTime = true,
  hour12 = true,
  placeholder = "Select a time zone",
  searchPlaceholder = "Search city, abbreviation or GMT+5…",
  empty = "No time zones match.",
  disabled,
  invalid,
  id,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  className,
}: TimezoneSelectProps) {
  const [current, setCurrent] = useControllable<string | undefined>({
    value,
    defaultValue,
    onChange: onValueChange as (v: string | undefined) => void,
  });
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [local, setLocal] = useState<string | null>(null);
  const uid = useId();
  const listId = `${uid}-list`;
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { mounted, closing } = usePresence(open, 120);
  const side = useAutoSide(root, panel, mounted);
  const close = () => {
    setOpen(false);
  };
  useClickOutside(root, close, open);
  useEscape(() => (setOpen(false), trigger.current?.focus()), open);
  // Null on the server and during hydration, so offsets and times only appear in the browser.
  const now = useNow(open || showTime ? 30_000 : undefined);

  useEffect(() => {
    if (!detect) return;
    try {
      setLocal(Intl.DateTimeFormat().resolvedOptions().timeZone || null);
    } catch {
      setLocal(null);
    }
  }, [detect]);

  // Offsets only change at DST boundaries, so recompute at most hourly.
  const hourKey = now ? Math.floor(now.getTime() / 3_600_000) : null;
  const zones = useMemo(() => {
    if (hourKey == null || !mounted) return [];
    const d = new Date(hourKey * 3_600_000);
    const ids = timeZones ?? getTimezoneIds();
    return ids.map((z) => getTimezoneInfo(z, d)).sort((a, b) => a.offset - b.offset || a.city.localeCompare(b.city));
  }, [hourKey, mounted, timeZones]);

  const groups = useMemo(() => {
    const hits = zones.filter((z) => matches(z, q));
    const out: { name: string; rows: Row[] }[] = [];
    const localZone = local ? zones.find((z) => z.id === local) : undefined;
    if (localZone && matches(localZone, q))
      out.push({ name: "Your timezone", rows: [{ key: `s:${localZone.id}`, zone: localZone, suggested: true }] });
    for (const name of REGION_ORDER) {
      const rows = hits.filter((z) => z.region === name).map((zone) => ({ key: zone.id, zone }));
      if (rows.length) out.push({ name: name === "Other" ? "Other" : name, rows });
    }
    return out;
  }, [zones, q, local]);
  const flat = groups.flatMap((g) => g.rows);

  useEffect(() => {
    if (!open) return;
    setQ("");
    requestAnimationFrame(() => input.current?.focus());
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const i = q ? 0 : flat.findIndex((r) => r.zone.id === current && !r.suggested);
    setActive(Math.max(0, i));
  }, [q, open, zones.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open) document.getElementById(`${uid}-o${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);

  const choose = (z: TimezoneInfo) => {
    setCurrent(z.id);
    setOpen(false);
    trigger.current?.focus();
  };

  const timeOf = (tz: string) => (now ? fmt(tz, { hour: "numeric", minute: "2-digit", hour12 }, hour12 ? "t12" : "t24").format(now) : "");

  const selectedCity = current ? (current.split("/").pop() ?? current).replace(/_/g, " ") : null;
  const selectedOffset = current && now ? formatOffset(getTimezoneOffset(current, now)) : null;

  let idx = -1;
  return (
    <div ref={root} className={cn("relative w-full", className)}>
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => e.key === "ArrowDown" && (e.preventDefault(), setOpen(true))}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive"
      >
        <Globe aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn("min-w-0 flex-1 truncate text-left", !current && "text-muted-foreground")}>
          {selectedCity ?? placeholder}
          {selectedOffset && <span className="ml-1.5 text-muted-foreground tabular-nums">({selectedOffset})</span>}
        </span>
        {current && showTime && now && (
          <span className="hidden shrink-0 text-xs tabular-nums text-muted-foreground min-[400px]:inline">{timeOf(current)}</span>
        )}
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </button>
      {mounted && (
        <div
          ref={panel}
          className={cn(
            "absolute z-50 w-full min-w-[min(20rem,calc(100vw-2rem))]",
            side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
            "overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg shadow-black/5",
            closing ? "animate-out" : "animate-in"
          )}
        >
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={input}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={flat[active] ? `${uid}-o${active}` : undefined}
              aria-label="Search time zones"
              autoComplete="off"
              spellCheck={false}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(flat.length - 1, a + 1)));
                else if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(0, a - 1)));
                else if (e.key === "Home" && e.ctrlKey) (e.preventDefault(), setActive(0));
                else if (e.key === "End" && e.ctrlKey) (e.preventDefault(), setActive(flat.length - 1));
                else if (e.key === "PageDown") (e.preventDefault(), setActive((a) => Math.min(flat.length - 1, a + 8)));
                else if (e.key === "PageUp") (e.preventDefault(), setActive((a) => Math.max(0, a - 8)));
                else if (e.key === "Enter" && flat[active]) (e.preventDefault(), choose(flat[active].zone));
                else if (e.key === "Tab") setOpen(false);
              }}
              className="h-10 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
            />
          </div>
          <ul id={listId} role="listbox" aria-label="Time zones" className="max-h-72 overflow-auto p-1 scrollbar-thin">
            {flat.length === 0 && (
              <li role="presentation" className="px-2 py-6 text-center text-sm text-muted-foreground">
                {zones.length ? empty : "Loading time zones…"}
              </li>
            )}
            {groups.map((g, gi) => (
              <li key={g.name} role="presentation">
                <ul role="group" aria-labelledby={`${uid}-g${gi}`}>
                  <li id={`${uid}-g${gi}`} role="presentation" className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                    {g.name}
                  </li>
                  {g.rows.map((r) => {
                    idx += 1;
                    const i = idx;
                    const on = r.zone.id === current;
                    return (
                      <li
                        key={r.key}
                        id={`${uid}-o${i}`}
                        role="option"
                        aria-selected={on}
                        aria-label={`${r.zone.city}, ${r.zone.region === "Other" ? r.zone.id : r.zone.region}, ${r.zone.offsetLabel}${r.zone.longName ? `, ${r.zone.longName}` : ""}${showTime ? `, ${timeOf(r.zone.id)}` : ""}`}
                        onPointerMove={() => setActive(i)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => choose(r.zone)}
                        className={cn("flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm", i === active && "bg-accent")}
                      >
                        {r.suggested ? (
                          <MapPin className="size-4 shrink-0 text-primary" />
                        ) : (
                          <Check className={cn("size-4 shrink-0 text-primary", on ? "opacity-100" : "opacity-0")} />
                        )}
                        <span className="grid min-w-0 flex-1">
                          <span className="truncate">{r.zone.city}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {r.zone.abbr !== r.zone.offsetLabel ? `${r.zone.abbr} · ` : ""}
                            {r.zone.longName || r.zone.id}
                          </span>
                        </span>
                        <span className="grid shrink-0 justify-items-end text-xs tabular-nums">
                          <span className="text-muted-foreground">{r.zone.offsetLabel}</span>
                          {showTime && <span>{timeOf(r.zone.id)}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
