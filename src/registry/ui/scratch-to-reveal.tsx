"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ScratchToRevealProps {
  /** What's underneath. */
  children: React.ReactNode;
  /**
   * Share of the surface (0–1) to scratch before it clears by itself.
   * @default 0.5
   */
  threshold?: number;
  /**
   * Brush size in pixels.
   * @default 28
   */
  brush?: number;
  /** Colours of the scratch-off coating. */
  coating?: [string, string];
  /** Text on the coating. */
  hint?: string;
  /** Called once it's revealed. */
  onReveal?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A scratch card: rub the coating off with a finger or the mouse to reveal what's underneath.
 * For coupon codes, giveaways and playful onboarding. Keyboard users get a reveal button.
 */
export function ScratchToReveal({ children, threshold = 0.5, brush = 28, coating = ["oklch(0.82 0.02 260)", "oklch(0.68 0.03 260)"], hint = "Scratch here", onReveal, className }: ScratchToRevealProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d", { willReadFrequently: true });
    if (!cv || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.offsetWidth * dpr;
    cv.height = cv.offsetHeight * dpr;
    ctx.scale(dpr, dpr);
    const w = cv.offsetWidth;
    const h = cv.offsetHeight;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, coating[0]);
    g.addColorStop(1, coating[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // A little texture so it reads as foil.
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (let i = 0; i < w; i += 6) ctx.fillRect(i, 0, 1, h);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hint, w / 2, h / 2);
  }, [coating, hint]);

  const finish = () => {
    if (done) return;
    setDone(true);
    onReveal?.();
  };
  const check = () => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d", { willReadFrequently: true });
    if (!cv || !ctx) return;
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let clear = 0;
    for (let i = 3; i < data.length; i += 4 * 16) if (data[i] === 0) clear++;
    if (clear / (data.length / (4 * 16)) >= threshold) finish();
  };
  const scratch = (e: React.PointerEvent) => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || done) return;
    const r = cv.getBoundingClientRect();
    const p = { x: e.clientX - r.left, y: e.clientY - r.top };
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  return (
    <div className={cn("relative isolate overflow-hidden rounded-2xl", className)}>
      <div aria-hidden={!done}>{children}</div>
      <canvas
        ref={canvas}
        aria-hidden
        className={cn("absolute inset-0 size-full cursor-grab touch-none transition-opacity duration-500 active:cursor-grabbing", done && "pointer-events-none opacity-0")}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = null;
          scratch(e);
        }}
        onPointerMove={(e) => e.buttons && scratch(e)}
        onPointerUp={() => (last.current = null, check())}
      />
      {!done && (
        <button type="button" onClick={finish} className="sr-only focus:not-sr-only focus:absolute focus:bottom-2 focus:right-2 focus:z-10 focus:rounded-md focus:bg-background focus:px-2.5 focus:py-1 focus:text-xs focus:shadow">
          Reveal
        </button>
      )}
    </div>
  );
}
