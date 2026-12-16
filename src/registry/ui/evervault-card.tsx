"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface EvervaultCardProps {
  /** What sits in the middle, such as a word or icon. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const scramble = (n: number) => Array.from({ length: n }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");

/**
 * Card covered in shifting "encrypted" characters that show through a glowing circle around
 * the pointer, with your content in the middle. A nod to security and data products.
 */
export function EvervaultCard({ children, className }: EvervaultCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: -999, y: -999 });
  const [text, setText] = useState("");

  const move = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches || !text) setText(scramble(1600));
  };
  const mask = `radial-gradient(220px circle at ${pos.x}px ${pos.y}px, white, transparent)`;

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={() => setPos({ x: -999, y: -999 })}
      className={cn("group/ev relative grid aspect-square w-full place-items-center overflow-hidden rounded-3xl border bg-card", className)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(white,transparent)] opacity-0 transition-opacity duration-300 group-hover/ev:opacity-100" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[oklch(0.65_0.2_300)] to-[oklch(0.7_0.15_230)] opacity-0 backdrop-blur-xl transition-opacity duration-500 group-hover/ev:opacity-80" style={{ maskImage: mask, WebkitMaskImage: mask }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 mix-blend-overlay transition-opacity duration-500 group-hover/ev:opacity-100" style={{ maskImage: mask, WebkitMaskImage: mask }}>
        <p className="absolute inset-x-0 h-full whitespace-pre-wrap break-words font-mono text-xs font-bold text-white">{text}</p>
      </div>
      <div className="relative z-10 grid size-36 place-items-center rounded-full bg-background/80 text-center text-2xl font-bold shadow-[0_0_40px_10px_var(--background)] backdrop-blur-sm">{children}</div>
    </div>
  );
}
