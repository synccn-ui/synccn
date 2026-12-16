import type * as React from "react";
import { cn } from "@/lib/utils";

export interface LiveCursor {
  id: string;
  name: string;
  /** Position across the container, from 0 to 1. */
  x: number;
  /** Position down the container, from 0 to 1. */
  y: number;
  /** CSS colour. Picked from a palette when not given. */
  color?: string;
  /** A short chat bubble next to the cursor. */
  message?: string;
}

export interface LiveCursorsProps {
  cursors: LiveCursor[];
  /** What the cursors move over. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const PALETTE = ["oklch(0.65 0.2 25)", "oklch(0.62 0.17 250)", "oklch(0.65 0.16 150)", "oklch(0.7 0.16 60)", "oklch(0.6 0.2 300)"];

/**
 * Multiplayer cursors with name tags and chat bubbles, gliding smoothly between the positions
 * you give them. Bring your own realtime (Liveblocks, PartyKit, Supabase…) and pass positions in.
 */
export function LiveCursors({ cursors, children, className }: LiveCursorsProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20 [container-type:size]">
        {cursors.map((c, i) => {
          const color = c.color ?? PALETTE[i % PALETTE.length];
          return (
            <div key={c.id} className="absolute left-0 top-0 transition-transform duration-[450ms] ease-out" style={{ transform: `translate(${c.x * 100}cqw, ${c.y * 100}cqh)` }}>
              <svg width="18" height="20" viewBox="0 0 18 20" className="drop-shadow" style={{ color }}>
                <path d="M1 1 L16 9 L9 11 L6 18 Z" fill="currentColor" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              <span className="ml-3 -mt-1 flex w-max max-w-48 flex-col rounded-lg rounded-tl-sm px-2 py-1 text-xs font-medium text-white shadow-md" style={{ background: color }}>
                {c.name}
                {c.message && <span className="font-normal opacity-90">{c.message}</span>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
