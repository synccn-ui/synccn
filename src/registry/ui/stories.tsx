"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { useFocusTrap, useLockScroll } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface Story {
  id: string;
  /** Name under the ring. */
  title: string;
  /** Small picture inside the ring. */
  thumbnail: React.ReactNode;
  /** One element per slide. */
  slides: React.ReactNode[];
}

export interface StoriesProps {
  stories: Story[];
  /**
   * Seconds per slide.
   * @default 5
   */
  duration?: number;
  /** Extra classes for the row of rings. */
  className?: string;
}

/**
 * Instagram-style stories: a row of rings that open a full-screen viewer with progress bars.
 * Tap the sides or use the arrow keys to skip, hold to pause, and Escape to close. Seen stories turn grey.
 */
export function Stories({ stories, duration = 5, className }: StoriesProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const viewer = useRef<HTMLDivElement>(null);
  const held = useRef(0);
  const prog = useRef(0);
  useLockScroll(open !== null);
  useFocusTrap(viewer, open !== null);

  const story = open !== null ? stories[open] : null;
  const go = (dir: 1 | -1) => {
    if (open === null || !story) return;
    prog.current = 0;
    setProgress(0);
    if (slide + dir >= 0 && slide + dir < story.slides.length) return setSlide(slide + dir);
    const next = open + dir;
    setSeen((s) => new Set(s).add(story.id));
    if (next < 0) return setSlide(0);
    if (next >= stories.length) return setOpen(null);
    setOpen(next);
    setSlide(dir === 1 ? 0 : stories[next].slides.length - 1);
  };

  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    if (open === null || paused) return;
    let raf = 0;
    let lastT = performance.now();
    const tick = (t: number) => {
      prog.current = Math.min(1, prog.current + (t - lastT) / 1000 / duration);
      lastT = t;
      setProgress(prog.current);
      if (prog.current >= 1) return goRef.current(1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, slide, paused, duration]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") (setSeen((s) => new Set(s).add(stories[open].id)), setOpen(null));
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === " ") (e.preventDefault(), setPaused((p) => !p));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <>
      <ul className={cn("flex gap-4 overflow-x-auto p-1 scrollbar-none", className)}>
        {stories.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => ((prog.current = 0), setOpen(i), setSlide(0), setProgress(0), setPaused(false))}
              aria-label={`${s.title} story${seen.has(s.id) ? ", seen" : ""}`}
              className="grid w-16 justify-items-center gap-1.5 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <span className={cn("grid size-16 place-items-center rounded-full p-[2.5px]", seen.has(s.id) ? "bg-border" : "bg-[conic-gradient(from_200deg,oklch(0.75_0.18_60),oklch(0.65_0.24_15),oklch(0.6_0.24_330),oklch(0.75_0.18_60))]")}>
                <span className="grid size-full place-items-center overflow-hidden rounded-full border-[2.5px] border-background bg-muted">{s.thumbnail}</span>
              </span>
              <span className="w-full truncate text-center text-xs">{s.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {story &&
        createPortal(
          <div ref={viewer} role="dialog" aria-modal="true" aria-label={`${story.title} story`} className="fixed inset-0 z-[100] grid animate-fade place-items-center bg-black/90 backdrop-blur-md">
            <div className="relative aspect-[9/16] h-[min(88vh,780px)] max-w-[94vw] overflow-hidden rounded-2xl bg-neutral-900 text-white shadow-2xl">
              <div className="absolute inset-0">{story.slides[slide]}</div>
              <div className="absolute inset-x-0 top-0 z-10 grid gap-3 bg-gradient-to-b from-black/50 to-transparent p-3 pb-8">
                <div className="flex gap-1" aria-hidden>
                  {story.slides.map((_, i) => (
                    <span key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35">
                      <span className="block h-full bg-white" style={{ width: `${i < slide ? 100 : i === slide ? progress * 100 : 0}%` }} />
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center overflow-hidden rounded-full bg-white/20">{story.thumbnail}</span>
                  <span className="text-sm font-medium">{story.title}</span>
                  <span className="sr-only" aria-live="polite">
                    Slide {slide + 1} of {story.slides.length}
                  </span>
                  <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"} className="ml-auto grid size-8 place-items-center rounded-full hover:bg-white/15">
                    {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
                  </button>
                  <button type="button" onClick={() => (setSeen((s) => new Set(s).add(story.id)), setOpen(null))} aria-label="Close" className="grid size-8 place-items-center rounded-full hover:bg-white/15">
                    <X className="size-4" />
                  </button>
                </div>
              </div>
              {/* Tap zones: left third goes back, the rest goes forward; holding pauses. */}
              <div
                className="absolute inset-0 top-20 grid grid-cols-[1fr_2fr]"
                onPointerDown={() => ((held.current = performance.now()), setPaused(true))}
                onPointerUp={() => setPaused(false)}
                onPointerLeave={() => held.current && setPaused(false)}
              >
                <button type="button" aria-label="Previous" tabIndex={-1} onClick={() => performance.now() - held.current < 250 && go(-1)} className="outline-none" />
                <button type="button" aria-label="Next" tabIndex={-1} onClick={() => performance.now() - held.current < 250 && go(1)} className="outline-none" />
              </div>
            </div>
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className="absolute left-4 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className="absolute right-4 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid">
              <ChevronRight className="size-5" />
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
