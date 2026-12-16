"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type LaneActivity = "thinking" | "tool" | "waiting" | "idle" | "error";

export interface LaneSegment {
  start: number;
  end: number;
  activity: LaneActivity;
  label?: string;
}

export interface AgentLane {
  id: string;
  name: string;
  segments: LaneSegment[];
}

export interface LaneHandoff {
  from: string;
  to: string;
  /** Time of the handoff, same units as segments. */
  at: number;
  label?: string;
}

export interface AgentLanesProps {
  lanes: AgentLane[];
  handoffs?: LaneHandoff[];
  /** Length of the timeline. Defaults to the last segment's end. */
  duration?: number;
  /** "Now" marker, for live runs. */
  now?: number;
  /** Formats times on the axis. @default seconds */
  format?: (t: number) => string;
  /** Extra classes for the root element. */
  className?: string;
}

const ACT: Record<LaneActivity, { label: string; cls: string }> = {
  thinking: { label: "Thinking", cls: "bg-[oklch(0.65_0.16_290)]" },
  tool: { label: "Tool call", cls: "bg-[oklch(0.7_0.14_170)]" },
  waiting: { label: "Waiting on you", cls: "bg-warning [background-image:repeating-linear-gradient(135deg,transparent_0_4px,rgb(0_0_0/0.12)_4px_8px)]" },
  idle: { label: "Idle", cls: "bg-muted" },
  error: { label: "Error", cls: "bg-destructive" },
};

/**
 * A multi-agent run as swimlanes: one row per agent showing when it was thinking, calling
 * tools, idle or waiting on you, with arrows where work was handed from one agent to another.
 */
export function AgentLanes({ lanes, handoffs = [], duration, now, format = (t) => `${Math.round(t)}s`, className }: AgentLanesProps) {
  const [hover, setHover] = useState<{ lane: string; seg: LaneSegment } | null>(null);
  const end = duration ?? Math.max(1, ...lanes.flatMap((l) => l.segments.map((s) => s.end)));
  const pct = (t: number) => `${(t / end) * 100}%`;
  const ROW = 40;
  const idx = (id: string) => lanes.findIndex((l) => l.id === id);

  return (
    <figure className={cn("grid w-full gap-3 rounded-2xl border bg-card p-4", className)}>
      <div className="grid grid-cols-[6.5rem_1fr] gap-x-3">
        <div className="grid" style={{ gridAutoRows: ROW }}>
          {lanes.map((l) => (
            <span key={l.id} className="flex items-center truncate text-sm font-medium">
              {l.name}
            </span>
          ))}
        </div>
        <div className="relative" style={{ height: lanes.length * ROW }} onPointerLeave={() => setHover(null)}>
          {[0.25, 0.5, 0.75].map((t) => (
            <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-border" style={{ left: pct(end * t) }} />
          ))}
          {lanes.map((l, i) =>
            l.segments.map((s, k) => (
              <span
                key={`${l.id}-${k}`}
                onPointerEnter={() => setHover({ lane: l.id, seg: s })}
                className={cn("absolute h-5 rounded-[4px] transition-opacity", ACT[s.activity].cls, hover && hover.seg !== s && "opacity-50")}
                style={{ left: pct(s.start), width: `max(2px, ${((s.end - s.start) / end) * 100}%)`, top: i * ROW + (ROW - 20) / 2 }}
              />
            ))
          )}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <defs>
              <marker id="lanes-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0 L8 4 L0 8 Z" fill="var(--foreground)" />
              </marker>
            </defs>
            {handoffs.map((h, i) => {
              const a = idx(h.from);
              const b = idx(h.to);
              if (a < 0 || b < 0) return null;
              const y1 = a * ROW + ROW / 2 + (b > a ? 10 : -10);
              const y2 = b * ROW + ROW / 2 + (b > a ? -10 : 10);
              return <line key={i} x1={pct(h.at)} x2={pct(h.at)} y1={y1} y2={y2} stroke="var(--foreground)" strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#lanes-arrow)" />;
            })}
          </svg>
          {now !== undefined && (
            <span aria-hidden className="absolute -top-1 bottom-0 w-0.5 bg-primary" style={{ left: pct(now) }}>
              <span className="absolute -left-[3px] -top-1 size-2 rounded-full bg-primary" />
            </span>
          )}
          {hover && (
            <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md" style={{ left: pct((hover.seg.start + hover.seg.end) / 2), top: idx(hover.lane) * ROW + 6 }}>
              <span className="font-medium">{hover.seg.label ?? ACT[hover.seg.activity].label}</span>
              <span className="text-muted-foreground">
                {" "}
                · {format(hover.seg.start)}–{format(hover.seg.end)}
              </span>
            </span>
          )}
        </div>
        <span />
        <div className="relative h-4 text-[11px] tabular-nums text-muted-foreground">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <span key={t} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: pct(end * t) }}>
              {format(end * t)}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(Object.keys(ACT) as LaneActivity[]).map((a) => (
          <span key={a} className="flex items-center gap-1.5">
            <span className={cn("h-2.5 w-4 rounded-sm", ACT[a].cls)} />
            {ACT[a].label}
          </span>
        ))}
        {handoffs.length > 0 && <span className="flex items-center gap-1.5">⇣ Handoff</span>}
      </figcaption>
      <table className="sr-only">
        <caption>Agent activity over time</caption>
        <tbody>
          {lanes.flatMap((l) =>
            l.segments.map((s, k) => (
              <tr key={`${l.id}-${k}`}>
                <th scope="row">{l.name}</th>
                <td>{s.label ?? ACT[s.activity].label}</td>
                <td>
                  {format(s.start)} to {format(s.end)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </figure>
  );
}
