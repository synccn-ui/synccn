"use client";

import type * as React from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useControllable, useEscape, useFocusTrap, useIsClient, useLockScroll, usePresence } from "@/lib/hooks";

export interface BottomSheetProps {
  /** Whether the sheet is shown. */
  open: boolean;
  /** Called when it should open or close. */
  onOpenChange: (open: boolean) => void;
  /**
   * Heights it rests at, as fractions of the viewport height, lowest first.
   * @default [0.25, 0.5, 0.92]
   */
  snapPoints?: number[];
  /** Controlled index into `snapPoints`. */
  snap?: number;
  /** Index it opens at when uncontrolled. */
  defaultSnap?: number;
  /** Called when it settles at a new snap point. */
  onSnapChange?: (index: number) => void;
  /** Lets a drag below the lowest snap point (or Escape) close it. */
  dismissible?: boolean;
  /**
   * Dims the page, traps focus and locks scrolling. When false the page stays
   * usable while the sheet sits at its lowest point, and only dims as you pull it up.
   */
  modal?: boolean;
  /** Element to scale back slightly as the sheet rises, like a native sheet. */
  backgroundRef?: React.RefObject<HTMLElement | null>;
  /** Heading. */
  title?: React.ReactNode;
  /** Supporting text. */
  description?: React.ReactNode;
  /** Content to render. Scrolls once the sheet is at its top snap point. */
  children?: React.ReactNode;
  /** Extra classes for the panel. */
  className?: string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Rubber-band: the further past the edge, the less it moves. */
const rubber = (over: number) => (over * 0.55 * 220) / (over * 0.55 + 220);

/**
 * Mobile sheet that rests at snap points and follows your finger, settling by
 * where you let go and how fast you flicked. Can stay non-modal so the page
 * behind keeps working while it's tucked low.
 */
export function BottomSheet({
  open,
  onOpenChange,
  snapPoints = [0.25, 0.5, 0.92],
  snap,
  defaultSnap = 0,
  onSnapChange,
  dismissible = true,
  modal = true,
  backgroundRef,
  title,
  description,
  children,
  className,
}: BottomSheetProps) {
  const points = snapPoints.length ? snapPoints : [0.5];
  const last = points.length - 1;
  const [index, setIndex] = useControllable({ value: snap, defaultValue: defaultSnap, onChange: onSnapChange });
  const active = clamp(index, 0, last);
  const { mounted, closing } = usePresence(open, 300);
  const isClient = useIsClient();
  const panel = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();
  const [vh, setVh] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const g = useRef<{ y: number; base: number; dragging: boolean; samples: { y: number; t: number }[]; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const measure = () => setVh(window.innerHeight);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Reopen at the default point when uncontrolled.
  useEffect(() => {
    if (open && snap === undefined) setIndex(defaultSnap);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const onEscape = useCallback(() => (dismissible ? close() : setIndex(0)), [dismissible, close, setIndex]);
  useEscape(onEscape, open && modal);
  useLockScroll(open && modal);
  useFocusTrap(panel, open && mounted && modal && vh > 0);

  // Non-modal sheets don't trap focus, but still move it in so the keyboard can reach the sheet.
  useEffect(() => {
    if (open && mounted && !modal && vh) handle.current?.focus({ preventScroll: true });
  }, [open, mounted, modal, vh]);

  const H = vh * points[last];
  const heightAt = (i: number) => vh * points[i];
  const restOffset = H - heightAt(active);
  const offset = closing ? H + 40 : drag ?? restOffset;
  const visibleH = Math.max(0, H - offset);
  const lowH = heightAt(0);
  const progress = last === 0 ? 1 : clamp((visibleH - lowH) / (H - lowH || 1), 0, 1);
  const dimmed = modal ? 0.2 + 0.35 * progress : 0.45 * progress;
  const atTop = active === last && drag === null;

  // Scale the page behind with the sheet's position.
  useEffect(() => {
    const el = backgroundRef?.current;
    if (!el) return;
    const p = mounted && !closing ? progress : 0;
    el.style.transition = drag !== null ? "none" : "transform 300ms cubic-bezier(.32,.72,0,1), border-radius 300ms";
    el.style.transformOrigin = "50% 0%";
    el.style.transform = p > 0 ? `scale(${1 - 0.06 * p})` : "";
    el.style.borderRadius = p > 0 ? `${Math.round(16 * p)}px` : "";
  }, [backgroundRef, progress, drag, mounted, closing]);
  useEffect(() => {
    const el = backgroundRef?.current;
    return () => {
      if (el) (el.style.transform = ""), (el.style.borderRadius = "");
    };
  }, [backgroundRef]);

  if (!mounted || !isClient || !vh) return null;

  const settle = (fromOffset: number, velocity: number) => {
    // velocity: px/ms, positive = moving down. Project where a flick would carry it.
    const projected = H - (fromOffset + velocity * 180);
    if (dismissible && (projected < lowH * 0.55 || (active === 0 && velocity > 0.6))) return close();
    let best = 0;
    for (let i = 0; i < points.length; i++) if (Math.abs(heightAt(i) - projected) < Math.abs(heightAt(best) - projected)) best = i;
    // A quick flick always moves at least one point in that direction.
    if (Math.abs(velocity) > 0.45 && best === active) best = clamp(active + (velocity < 0 ? 1 : -1), 0, last);
    setIndex(best);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    const inBody = target.closest("[data-sheet-body]");
    // At the top point the body scrolls; drag from the handle/header instead.
    if (inBody && active === last) return;
    g.current = { y: e.clientY, base: restOffset, dragging: false, samples: [{ y: e.clientY, t: e.timeStamp }], moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = g.current;
    if (!s) return;
    const dy = e.clientY - s.y;
    if (!s.dragging) {
      if (Math.abs(dy) < 6) return;
      s.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    s.samples.push({ y: e.clientY, t: e.timeStamp });
    if (s.samples.length > 5) s.samples.shift();
    let next = s.base + dy;
    const lowOffset = H - lowH;
    if (next < 0) next = -rubber(-next);
    else if (next > lowOffset && !dismissible) next = lowOffset + rubber(next - lowOffset);
    setDrag(next);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const s = g.current;
    g.current = null;
    if (!s?.dragging) return;
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    const a = s.samples[0];
    const b = s.samples[s.samples.length - 1];
    const v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0;
    const from = drag ?? restOffset;
    setDrag(null);
    if (e.type === "pointercancel") return;
    settle(from, v);
  };

  const onHandleKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowUp: active + 1, ArrowRight: active + 1, ArrowDown: active - 1, ArrowLeft: active - 1, Home: 0, End: last };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = map[e.key];
    if (n < 0) return dismissible && close();
    setIndex(clamp(n, 0, last));
  };

  const interactiveBackdrop = modal || progress > 0.02;

  return createPortal(
    <div className={cn("fixed inset-0 z-[100]", !modal && "pointer-events-none")}>
      <div
        aria-hidden
        onClick={() => (modal ? (dismissible ? close() : setIndex(0)) : setIndex(0))}
        className={cn(
          "absolute inset-0 bg-black",
          drag === null && "transition-opacity duration-300",
          !closing && "animate-fade",
          interactiveBackdrop ? "pointer-events-auto" : "pointer-events-none"
        )}
        style={{ opacity: closing ? 0 : dimmed }}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal={modal || undefined}
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        aria-label={title ? undefined : "Bottom sheet"}
        tabIndex={-1}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (suppressClick.current) (e.preventDefault(), e.stopPropagation());
          suppressClick.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !modal) (e.stopPropagation(), onEscape());
        }}
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0 mx-auto flex max-w-xl flex-col rounded-t-[22px] border border-b-0 bg-background text-foreground shadow-2xl outline-none",
          !atTop && "touch-none",
          drag === null && "transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)]",
          !closing && "animate-sheet-bottom",
          className
        )}
        style={{ height: H, transform: `translateY(${offset}px)` }}
      >
        <div className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing">
          <div className="grid place-items-center pb-1 pt-2.5">
            <button
              ref={handle}
              type="button"
              role="slider"
              aria-label="Sheet height"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={active}
              aria-valuetext={`${Math.round(points[active] * 100)}% of the screen`}
              onKeyDown={onHandleKey}
              onClick={() => setIndex(active === last ? 0 : active + 1)}
              className="grid h-6 w-16 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
            </button>
          </div>
          {(title || description) && (
            <div className="grid gap-0.5 px-5 pb-3">
              {title && (
                <h2 id={titleId} className="text-base font-semibold tracking-tight">
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          )}
        </div>
        <div
          data-sheet-body
          className={cn("min-h-0 flex-1 overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]", atTop ? "overflow-y-auto" : "overflow-hidden")}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
