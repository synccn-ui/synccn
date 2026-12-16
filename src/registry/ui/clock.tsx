"use client";

import { useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface ClockProps {
  /** IANA time zone, e.g. "Europe/London". Defaults to the viewer's. */
  timeZone?: string;
  /** Caption under the clock, such as a city. */
  label?: string;
  /**
   * Shows the seconds hand.
   * @default true
   */
  seconds?: boolean;
  /**
   * Diameter in pixels.
   * @default 140
   */
  size?: number;
  /** Extra classes for the root element. */
  className?: string;
}

const partsIn = (d: Date, timeZone?: string) => {
  const f = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => Number(f.find((p) => p.type === t)?.value ?? 0);
  return { h: get("hour"), m: get("minute"), s: get("second") };
};

/**
 * An analog clock for any time zone: handy on team pages, world clocks and status screens.
 * It renders an empty face on the server and starts ticking in the browser.
 */
export function Clock({ timeZone, label, seconds = true, size = 140, className }: ClockProps) {
  const now = useNow(1000);
  const t = now ? partsIn(now, timeZone) : null;
  const night = t ? t.h < 6 || t.h >= 19 : false;
  const hand = (deg: number, len: number, w: number, cls: string) => <line x1="50" y1="50" x2={50 + len * Math.sin((deg * Math.PI) / 180)} y2={50 - len * Math.cos((deg * Math.PI) / 180)} strokeWidth={w} strokeLinecap="round" className={cls} />;
  const digital = now?.toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });

  return (
    <figure className={cn("inline-grid justify-items-center gap-2", className)}>
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={digital ? `${label ? `${label}: ` : ""}${digital}` : label ?? "Clock"} className={cn("rounded-full border shadow-sm transition-colors duration-700", night ? "bg-[oklch(0.22_0.02_265)]" : "bg-card")}>
        {Array.from({ length: 60 }, (_, i) => {
          const big = i % 5 === 0;
          const a = (i * 6 * Math.PI) / 180;
          return <line key={i} x1={50 + 44 * Math.sin(a)} y1={50 - 44 * Math.cos(a)} x2={50 + (big ? 38 : 41.5) * Math.sin(a)} y2={50 - (big ? 38 : 41.5) * Math.cos(a)} strokeWidth={big ? 1.6 : 0.6} className={night ? "stroke-white/60" : "stroke-foreground/50"} />;
        })}
        {t && (
          <>
            {hand((t.h % 12) * 30 + t.m * 0.5, 22, 3.2, night ? "stroke-white" : "stroke-foreground")}
            {hand(t.m * 6 + t.s * 0.1, 32, 2.2, night ? "stroke-white" : "stroke-foreground")}
            {seconds && hand(t.s * 6, 36, 0.9, "stroke-destructive")}
          </>
        )}
        <circle cx="50" cy="50" r="2.2" className="fill-destructive" />
      </svg>
      {(label || digital) && (
        <figcaption className="grid justify-items-center leading-tight" aria-hidden>
          {label && <span className="text-sm font-medium">{label}</span>}
          <span className="h-4 text-xs tabular-nums text-muted-foreground">{digital}</span>
        </figcaption>
      )}
    </figure>
  );
}
