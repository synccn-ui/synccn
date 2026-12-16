"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VanishInputProps {
  /** Placeholders that rotate while the field is empty. */
  placeholders: string[];
  /** Called with the text when the person presses Enter or the arrow. */
  onSubmit: (value: string) => void;
  /** Called on every change. */
  onValueChange?: (value: string) => void;
  /**
   * Seconds each placeholder shows.
   * @default 3
   */
  interval?: number;
  /** Accessible name. Defaults to the first placeholder. */
  "aria-label"?: string;
  /** Extra classes for the root element. */
  className?: string;
}

interface Dot {
  x: number;
  y: number;
  r: number;
  color: string;
  vx: number;
  vy: number;
}

/**
 * A search or prompt field with rotating example placeholders. On submit, the text breaks into
 * particles that drift away, and the field clears for the next one. Plain text with reduced motion.
 */
export function VanishInput({ placeholders, onSubmit, onValueChange, interval = 3, "aria-label": ariaLabel, className }: VanishInputProps) {
  const [value, setValue] = useState("");
  const [index, setIndex] = useState(0);
  const [vanishing, setVanishing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (placeholders.length < 2 || value) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % placeholders.length), interval * 1000);
    return () => clearInterval(t);
  }, [placeholders.length, interval, value]);

  const vanish = (text: string) => {
    const el = input.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d", { willReadFrequently: true });
    if (!el || !cv || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setValue("");
    const cs = getComputedStyle(el);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = el.clientWidth;
    const h = el.clientHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = "middle";
    ctx.fillText(text, parseFloat(cs.paddingLeft) - el.scrollLeft, h / 2);
    const data = ctx.getImageData(0, 0, w * dpr, h * dpr).data;
    const dots: Dot[] = [];
    for (let y = 0; y < h * dpr; y += 2)
      for (let x = 0; x < w * dpr; x += 2) {
        const i = (y * w * dpr + x) * 4;
        if (data[i + 3] > 100) dots.push({ x: x / dpr, y: y / dpr, r: 1, color: `rgba(${data[i]},${data[i + 1]},${data[i + 2]},`, vx: 0, vy: 0 });
      }
    setVanishing(true);
    setValue("");
    const maxX = Math.max(...dots.map((d) => d.x), 0);
    let frame = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const d of dots) {
        // A wave sweeps from right to left; each dot starts drifting once it passes.
        if (maxX - d.x < frame * 9) {
          d.vx += Math.random() * 0.6 + 0.1;
          d.vy += (Math.random() - 0.5) * 0.6;
          d.r = Math.max(0, d.r - 0.03);
        }
        d.x += d.vx;
        d.y += d.vy;
        if (d.r <= 0) continue;
        alive++;
        ctx.fillStyle = `${d.color}${d.r})`;
        ctx.fillRect(d.x, d.y, 1.6, 1.6);
      }
      if (alive && frame < 160) requestAnimationFrame(tick);
      else (ctx.clearRect(0, 0, w, h), setVanishing(false));
    };
    requestAnimationFrame(tick);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text || vanishing) return;
    onSubmit(text);
    onValueChange?.("");
    vanish(value);
  };

  return (
    <form onSubmit={submit} className={cn("relative flex h-12 w-full items-center overflow-hidden rounded-full border bg-background shadow-sm transition-shadow focus-within:shadow-md focus-within:ring-3 focus-within:ring-ring/20", className)}>
      <canvas ref={canvas} aria-hidden className={cn("pointer-events-none absolute left-0 top-1/2 -translate-y-1/2", !vanishing && "opacity-0")} />
      <input
        ref={input}
        value={value}
        onChange={(e) => (setValue(e.target.value), onValueChange?.(e.target.value))}
        aria-label={ariaLabel ?? placeholders[0]}
        className={cn("relative z-[1] h-full min-w-0 flex-1 bg-transparent pl-5 pr-14 text-sm outline-none", vanishing && "text-transparent")}
      />
      {!value && !vanishing && (
        <span key={index} aria-hidden className="pointer-events-none absolute left-5 right-14 top-1/2 -translate-y-1/2 animate-[vanish-ph_0.4s_ease-out] truncate text-sm text-muted-foreground">
          <style>{`@keyframes vanish-ph{from{opacity:0;transform:translateY(calc(-50% + 10px))}to{opacity:1;transform:translateY(-50%)}}`}</style>
          {placeholders[index]}
        </span>
      )}
      <button type="submit" aria-label="Submit" disabled={!value.trim()} className="absolute right-2 z-[2] grid size-8 place-items-center rounded-full bg-primary text-primary-foreground transition-[opacity,transform] hover:bg-primary/90 disabled:scale-90 disabled:opacity-30">
        <ArrowUp className="size-4" />
      </button>
    </form>
  );
}
