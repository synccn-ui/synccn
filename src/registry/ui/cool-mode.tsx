"use client";

import type * as React from "react";
import { useEffect, useRef } from "react";

export interface CoolModeProps {
  /** One element, usually a button. Clicking it bursts particles from the pointer. */
  children: React.ReactElement<any>;
  /** An emoji, a character or an image URL to use as particles. Coloured dots when not set. */
  particle?: string;
  /**
   * Particles per click.
   * @default 18
   */
  count?: number;
  /**
   * Largest particle size in pixels.
   * @default 26
   */
  size?: number;
}

const COLORS = ["oklch(0.7 0.2 20)", "oklch(0.8 0.16 85)", "oklch(0.75 0.17 150)", "oklch(0.7 0.15 230)", "oklch(0.65 0.2 300)"];

/**
 * Wrap a button and every click throws a little burst of particles (dots, emoji or images)
 * that fly up and fall with gravity. Fixed-position, so nothing is clipped. Off with reduced motion.
 */
export function CoolMode({ children, particle, count = 18, size = 26 }: CoolModeProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live: { node: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; vr: number; life: number }[] = [];
    let raf = 0;

    const tick = () => {
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.vy += 0.35;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.life -= 1;
        p.node.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg)`;
        p.node.style.opacity = String(Math.min(1, p.life / 25));
        if (p.life <= 0 || p.y > window.innerHeight + 50) (p.node.remove(), live.splice(i, 1));
      }
      raf = live.length ? requestAnimationFrame(tick) : 0;
    };

    const burst = (e: PointerEvent) => {
      if (reduce) return;
      for (let i = 0; i < count; i++) {
        const s = size * (0.45 + Math.random() * 0.55);
        const node = document.createElement(particle && /^(https?:|data:|\/)/.test(particle) ? "img" : "span");
        node.setAttribute("aria-hidden", "true");
        Object.assign(node.style, { position: "fixed", left: "0", top: "0", pointerEvents: "none", zIndex: "9999", width: `${s}px`, height: `${s}px`, lineHeight: `${s}px`, fontSize: `${s * 0.9}px`, textAlign: "center", willChange: "transform" });
        if (node instanceof HTMLImageElement) (node.src = particle as string), (node.alt = "");
        else if (particle) node.textContent = particle;
        else Object.assign(node.style, { borderRadius: "9999px", background: COLORS[i % COLORS.length], width: `${s * 0.45}px`, height: `${s * 0.45}px` });
        document.body.appendChild(node);
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
        const speed = 6 + Math.random() * 7;
        live.push({ node, x: e.clientX - s / 2, y: e.clientY - s / 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: Math.random() * 360, vr: (Math.random() - 0.5) * 16, life: 70 + Math.random() * 30 });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    el.addEventListener("pointerdown", burst);
    return () => {
      el.removeEventListener("pointerdown", burst);
      cancelAnimationFrame(raf);
      live.forEach((p) => p.node.remove());
    };
  }, [particle, count, size]);

  return (
    <span ref={ref} className="inline-block">
      {children}
    </span>
  );
}
