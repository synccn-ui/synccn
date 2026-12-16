import type * as React from "react";
import { cn } from "@/lib/utils";

export interface BookProps {
  title: string;
  /** Small text at the bottom of the cover. */
  author?: string;
  /** Cover colour. */
  color?: string;
  /** Cover art; replaces the plain colour. */
  cover?: React.ReactNode;
  /**
   * Width in pixels.
   * @default 180
   */
  width?: number;
  /** Shows the cover face-on with no tilt. */
  flat?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A 3D book with a spine and page edges that turns toward you on hover. For guides, ebooks,
 * docs and changelogs on landing pages.
 */
export function Book({ title, author, color = "oklch(0.45 0.14 265)", cover, width = 180, flat, className }: BookProps) {
  const h = width * 1.4;
  const depth = width * 0.16;
  return (
    <div className={cn("group inline-block [perspective:900px]", className)} style={{ width, height: h }} role="img" aria-label={`${title}${author ? ` by ${author}` : ""}`}>
      <div className={cn("relative size-full transition-transform duration-500 ease-out [transform-style:preserve-3d]", flat ? "" : "[transform:rotateY(-28deg)] group-hover:[transform:rotateY(-8deg)_translateX(-6px)]")}>
        <div className="absolute inset-0 overflow-hidden rounded-r-md rounded-l-sm shadow-[12px_16px_30px_-8px_rgb(0_0_0/0.45)]" style={{ background: color, transform: `translateZ(${depth / 2}px)` }}>
          {cover ?? (
            <div className="grid size-full content-between p-[12%] text-white">
              <span className="text-[0.78em] font-medium uppercase tracking-[0.2em] opacity-70" style={{ fontSize: width * 0.06 }}>
                Guide
              </span>
              <span className="font-semibold leading-tight tracking-tight" style={{ fontSize: width * 0.12 }}>
                {title}
              </span>
              {author && (
                <span className="opacity-75" style={{ fontSize: width * 0.065 }}>
                  {author}
                </span>
              )}
            </div>
          )}
          <span className="pointer-events-none absolute inset-y-0 left-[4%] w-[3%] bg-gradient-to-r from-black/25 via-white/10 to-transparent" />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/15" />
        </div>
        <div className="absolute right-[2px] top-[1.5%] bottom-[1.5%] bg-[repeating-linear-gradient(90deg,#f7f5f0_0_1px,#e3ddd1_1px_2px)]" style={{ width: depth - 2, transform: `translateZ(${-depth / 2 + 1}px) rotateY(90deg)`, transformOrigin: "right" }} />
        <div className="absolute inset-y-0 left-0" style={{ width: depth, background: `linear-gradient(90deg, color-mix(in oklch, ${color} 65%, black), ${color})`, transform: `translateZ(${-depth / 2}px) rotateY(-90deg)`, transformOrigin: "left" }} />
        <div className="absolute inset-0 rounded-r-md rounded-l-sm" style={{ background: `color-mix(in oklch, ${color} 80%, black)`, transform: `translateZ(${-depth / 2}px)` }} />
      </div>
    </div>
  );
}
