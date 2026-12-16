"use client";

import { useEffect, useState } from "react";
import { useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface FlipClockProps {
  /** Counts down to this date. Without it, shows the current time. */
  target?: Date;
  /**
   * Shows seconds.
   * @default true
   */
  seconds?: boolean;
  /** Shows days in countdown mode. @default true */
  days?: boolean;
  /** Called once when a countdown reaches zero. */
  onComplete?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

function Digit({ value }: { value: string }) {
  const [shown, setShown] = useState(value);
  const [prev, setPrev] = useState(value);
  const [flip, setFlip] = useState(0);
  useEffect(() => {
    if (value === shown) return;
    setPrev(shown);
    setShown(value);
    setFlip((f) => f + 1);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const half = "absolute inset-x-0 h-1/2 overflow-hidden bg-[oklch(0.22_0_0)] [backface-visibility:hidden]";
  const glyph = "absolute inset-x-0 h-[200%] grid place-items-center";
  return (
    <span className="relative inline-block h-[1.5em] w-[1.05em] rounded-[0.12em] text-white shadow-[0_0.08em_0.2em_rgb(0_0_0/0.35)] [perspective:4em]">
      {/* Static: new top half and old bottom half. */}
      <span className={cn(half, "top-0 rounded-t-[0.12em]")}>
        <span className={cn(glyph, "top-0")}>{shown}</span>
      </span>
      <span className={cn(half, "bottom-0 rounded-b-[0.12em]")}>
        <span className={cn(glyph, "bottom-0")}>{flip ? prev : shown}</span>
      </span>
      {flip > 0 && (
        <>
          <span key={`t${flip}`} className={cn(half, "top-0 origin-bottom rounded-t-[0.12em] motion-safe:animate-[flip-top_0.3s_ease-in_forwards]")}>
            <span className={cn(glyph, "top-0")}>{prev}</span>
          </span>
          <span key={`b${flip}`} className={cn(half, "bottom-0 origin-top rounded-b-[0.12em] [transform:rotateX(90deg)] motion-safe:animate-[flip-bottom_0.3s_0.3s_ease-out_forwards] motion-reduce:[transform:none]")}>
            <span className={cn(glyph, "bottom-0")}>{shown}</span>
          </span>
        </>
      )}
      <span aria-hidden className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/60" />
    </span>
  );
}

function Group({ value, label }: { value: string; label?: string }) {
  return (
    <span className="inline-grid justify-items-center gap-1.5">
      <span className="flex gap-[0.08em]">
        {value.split("").map((d, i) => (
          <Digit key={i} value={d} />
        ))}
      </span>
      {label && <span className="text-[0.22em] font-medium uppercase tracking-[0.2em] text-muted-foreground">{label}</span>}
    </span>
  );
}

/**
 * A split-flap clock whose cards flip down as each digit changes, like an old airport board.
 * Shows the time, or counts down to a date. Renders blank on the server and starts in the browser.
 */
export function FlipClock({ target, seconds = true, days = true, onComplete, className }: FlipClockProps) {
  const now = useNow(1000);
  const left = target && now ? Math.max(0, target.getTime() - now.getTime()) : 0;
  useEffect(() => {
    if (target && now && left === 0) onComplete?.();
  }, [left === 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const pad = (n: number) => String(n).padStart(2, "0");
  let groups: { v: string; l?: string }[];
  if (target) {
    const s = Math.floor(left / 1000);
    groups = [...(days ? [{ v: pad(Math.floor(s / 86400)), l: "days" }] : []), { v: pad(Math.floor((s % 86400) / 3600)), l: "hours" }, { v: pad(Math.floor((s % 3600) / 60)), l: "minutes" }, ...(seconds ? [{ v: pad(s % 60), l: "seconds" }] : [])];
  } else {
    const d = now ?? new Date(0);
    groups = [{ v: pad(d.getHours()) }, { v: pad(d.getMinutes()) }, ...(seconds ? [{ v: pad(d.getSeconds()) }] : [])];
  }
  const label = target ? groups.map((g) => `${Number(g.v)} ${g.l}`).join(", ") : now?.toLocaleTimeString("en-US");

  return (
    <div role="timer" aria-label={label ?? "Clock"} className={cn("inline-flex items-start gap-[0.2em] font-mono text-5xl font-semibold tabular-nums", !now && "invisible", className)}>
      <style>{`@keyframes flip-top{from{transform:rotateX(0)}to{transform:rotateX(-90deg)}}@keyframes flip-bottom{from{transform:rotateX(90deg)}to{transform:rotateX(0)}}`}</style>
      {groups.map((g, i) => (
        <span key={i} className="inline-flex items-start gap-[0.2em]">
          {i > 0 && (
            <span aria-hidden className="leading-[1.5em] text-muted-foreground">
              :
            </span>
          )}
          <Group value={g.v} label={g.l} />
        </span>
      ))}
    </div>
  );
}
