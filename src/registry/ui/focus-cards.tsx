"use client";

import type * as React from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface FocusCard {
  title: string;
  /** The card's background, usually an image. */
  media: React.ReactNode;
  href?: string;
}

export interface FocusCardsProps {
  cards: FocusCard[];
  /** Extra classes for the grid. */
  className?: string;
}

/**
 * A grid of cards where hovering or focusing one blurs and dims the rest, so attention lands
 * on it. Works with the keyboard; cards with an href are links.
 */
export function FocusCards({ cards, className }: FocusCardsProps) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className={cn("grid w-full gap-4 sm:grid-cols-3", className)} onPointerLeave={() => setActive(null)}>
      {cards.map((c, i) => {
        const Tag = c.href ? "a" : "div";
        return (
          <Tag
            key={c.title}
            {...(c.href ? { href: c.href } : { tabIndex: 0 })}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className={cn(
              "relative block aspect-[3/4] overflow-hidden rounded-2xl bg-muted outline-none transition-all duration-300 ease-out focus-visible:ring-2 focus-visible:ring-ring",
              active !== null && active !== i && "scale-[0.98] blur-sm opacity-60"
            )}
          >
            <div className="absolute inset-0">{c.media}</div>
            <div className={cn("absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-4 transition-opacity duration-300", active === i ? "opacity-100" : "opacity-0")}>
              <p className="text-lg font-semibold text-white">{c.title}</p>
            </div>
          </Tag>
        );
      })}
    </div>
  );
}
