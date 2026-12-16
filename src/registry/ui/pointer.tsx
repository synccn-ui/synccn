"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface PointerProps {
  /** The area that gets the custom pointer. */
  children: React.ReactNode;
  /** Label in the pill that follows the pointer, e.g. a name or "View". */
  label?: React.ReactNode;
  /** Custom content instead of the default arrow and pill. */
  cursor?: React.ReactNode;
  /** Pill colour. */
  color?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Swaps the system cursor for a custom one inside an area: an arrow with a name tag, a
 * "View" bubble over a gallery, anything. Touch devices keep normal behavior.
 */
export function Pointer({ children, label, cursor, color = "var(--primary)", className }: PointerProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={root}
      className={cn("relative", pos && "cursor-none", className)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = root.current!.getBoundingClientRect();
        setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onPointerLeave={() => setPos(null)}
    >
      {children}
      {pos && (
        <div aria-hidden className="pointer-events-none absolute left-0 top-0 z-50 animate-in" style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}>
          {cursor ?? (
            <>
              <svg width="20" height="22" viewBox="0 0 20 22" className="-translate-x-[3px] -translate-y-[2px] drop-shadow-md" style={{ color }}>
                <path d="M2 2 L18 10 L10 12 L7 20 Z" fill="currentColor" stroke="white" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
              {label && (
                <span className="ml-4 -mt-1 inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white shadow-md" style={{ background: color }}>
                  {label}
                </span>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
