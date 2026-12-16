"use client";

import type * as React from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface FolderProps {
  /** Up to three items that peek out when it opens: images, notes, previews. */
  items?: React.ReactNode[];
  /** Name under the folder, also its accessible name. */
  label: string;
  /** Item count or date under the name. */
  meta?: string;
  /** Folder colour. */
  color?: string;
  /**
   * Width in pixels.
   * @default 140
   */
  size?: number;
  /** Controlled open state. Opens on hover and focus otherwise. */
  open?: boolean;
  /** Called on click. */
  onClick?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A folder that opens on hover or focus, fanning out the papers inside. Nice for project
 * pickers, file galleries and "drop files here" moments.
 */
export function Folder({ items = [], label, meta, color = "oklch(0.72 0.14 75)", size = 140, open, onClick, className }: FolderProps) {
  const [hover, setHover] = useState(false);
  const isOpen = open ?? hover;
  const h = size * 0.78;
  const papers = items.slice(0, 3);

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-label={meta ? `${label}, ${meta}` : label}
      className={cn("group inline-grid justify-items-center gap-2 rounded-xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/30", className)}
    >
      <span className="relative block" style={{ width: size, height: h, perspective: 600 }} aria-hidden>
        <span className="absolute inset-x-0 bottom-0 top-[8%] rounded-[10%] brightness-[0.82]" style={{ background: color }} />
        <span className="absolute left-0 top-0 h-[18%] w-[42%] rounded-t-[30%] brightness-[0.82]" style={{ background: color }} />
        {papers.map((p, i) => {
          const angle = papers.length === 1 ? 0 : [-12, 0, 12][i];
          const x = papers.length === 1 ? 0 : [-22, 0, 22][i];
          return (
            <span
              key={i}
              className="absolute left-1/2 top-[14%] h-[70%] w-[64%] overflow-hidden rounded-md border border-black/5 bg-white shadow-md transition-transform duration-500 ease-[cubic-bezier(.3,1.4,.5,1)]"
              style={{ transform: isOpen ? `translate(calc(-50% + ${x}%), ${-28 - (i === 1 ? 6 : 0)}%) rotate(${angle}deg)` : `translate(-50%, ${i * 2}%) rotate(0deg)`, transitionDelay: `${i * 40}ms` }}
            >
              {p}
            </span>
          );
        })}
        <span
          className="absolute inset-x-0 bottom-0 top-[22%] origin-bottom rounded-[10%] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]"
          style={{ background: color, transform: isOpen ? "rotateX(-38deg)" : "rotateX(0deg)" }}
        />
      </span>
      <span className="grid justify-items-center leading-tight">
        <span className="text-sm font-medium">{label}</span>
        {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
      </span>
    </button>
  );
}
