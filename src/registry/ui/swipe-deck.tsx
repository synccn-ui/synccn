"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { Heart, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SwipeDeckItem {
  id: string;
  content: React.ReactNode;
}

export interface SwipeDeckProps {
  items: SwipeDeckItem[];
  /** Called when a card leaves the deck. */
  onSwipe?: (item: SwipeDeckItem, direction: "left" | "right") => void;
  /**
   * Labels for the two directions.
   * @default ["Nope", "Like"]
   */
  labels?: [string, string];
  /** Shown when every card has been swiped. */
  empty?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A stack of cards you drag left or right (or use the buttons or arrow keys) to decide on,
 * with tilt, a stamp that fades in as you drag, and undo. Touch-friendly.
 */
export function SwipeDeck({ items, onSwipe, labels = ["Nope", "Like"], empty, className }: SwipeDeckProps) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const [history, setHistory] = useState<number[]>([]);

  const top = items[index];
  const fly = (dir: "left" | "right") => {
    if (!top || leaving) return;
    setLeaving(dir);
    onSwipe?.(top, dir);
    setTimeout(() => {
      setIndex((i) => i + 1);
      setHistory((h) => [...h, index]);
      setLeaving(null);
      setDrag({ x: 0, y: 0, active: false });
    }, 260);
  };
  const undo = () => {
    const prev = history[history.length - 1];
    if (prev === undefined) return;
    setHistory((h) => h.slice(0, -1));
    setIndex(prev);
  };

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0, active: true });
  };
  const onMove = (e: React.PointerEvent) => drag.active && setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true });
  const onUp = () => {
    if (!drag.active) return;
    if (Math.abs(drag.x) > 110) fly(drag.x > 0 ? "right" : "left");
    else setDrag({ x: 0, y: 0, active: false });
  };

  const x = leaving ? (leaving === "right" ? 600 : -600) : drag.x;
  const strength = Math.min(1, Math.abs(x) / 110);

  return (
    <div className={cn("grid w-full max-w-xs justify-items-center gap-5", className)}>
      <div
        className="relative aspect-[3/4] w-full outline-none"
        tabIndex={0}
        role="group"
        aria-roledescription="swipe deck"
        aria-label={top ? `Card ${index + 1} of ${items.length}. Left arrow for ${labels[0]}, right arrow for ${labels[1]}.` : "No more cards"}
        onKeyDown={(e) => (e.key === "ArrowLeft" ? fly("left") : e.key === "ArrowRight" ? fly("right") : null)}
      >
        {!top && <div className="grid size-full place-items-center rounded-3xl border border-dashed text-sm text-muted-foreground">{empty ?? "That's everything"}</div>}
        {items
          .slice(index, index + 3)
          .reverse()
          .map((it) => {
            const depth = items.indexOf(it) - index;
            const isTop = depth === 0;
            return (
              <div
                key={it.id}
                onPointerDown={isTop ? onDown : undefined}
                onPointerMove={isTop ? onMove : undefined}
                onPointerUp={isTop ? onUp : undefined}
                onPointerCancel={isTop ? onUp : undefined}
                className={cn("absolute inset-0 touch-none select-none overflow-hidden rounded-3xl border bg-card shadow-xl", isTop && "cursor-grab active:cursor-grabbing", (!drag.active || leaving) && "transition-transform duration-300 ease-out")}
                style={{
                  transform: isTop ? `translate(${x}px, ${drag.y * 0.3}px) rotate(${x / 18}deg)` : `translateY(${depth * 10}px) scale(${1 - depth * 0.05})`,
                  zIndex: 10 - depth,
                }}
              >
                {it.content}
                {isTop && (
                  <>
                    <span aria-hidden className="absolute left-5 top-6 -rotate-12 rounded-lg border-[3px] border-success px-2 py-0.5 text-xl font-black uppercase text-success" style={{ opacity: x > 0 ? strength : 0 }}>
                      {labels[1]}
                    </span>
                    <span aria-hidden className="absolute right-5 top-6 rotate-12 rounded-lg border-[3px] border-destructive px-2 py-0.5 text-xl font-black uppercase text-destructive" style={{ opacity: x < 0 ? strength : 0 }}>
                      {labels[0]}
                    </span>
                  </>
                )}
              </div>
            );
          })}
      </div>
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => fly("left")} disabled={!top} aria-label={labels[0]} className="grid size-14 place-items-center rounded-full border bg-card text-destructive shadow-md transition-transform hover:scale-105 active:scale-95 disabled:opacity-40">
          <X className="size-6" strokeWidth={2.5} />
        </button>
        <button type="button" onClick={undo} disabled={!history.length} aria-label="Undo" className="grid size-10 place-items-center rounded-full border bg-card text-muted-foreground shadow-sm transition-transform hover:scale-105 active:scale-95 disabled:opacity-40">
          <RotateCcw className="size-4" />
        </button>
        <button type="button" onClick={() => fly("right")} disabled={!top} aria-label={labels[1]} className="grid size-14 place-items-center rounded-full border bg-card text-success shadow-md transition-transform hover:scale-105 active:scale-95 disabled:opacity-40">
          <Heart className="size-6" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
