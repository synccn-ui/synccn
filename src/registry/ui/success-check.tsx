"use client";

import { cn } from "@/lib/utils";

export interface SuccessCheckProps {
  /**
   * Diameter in pixels.
   * @default 72
   */
  size?: number;
  /** "success" draws a check, "error" a cross. @default "success" */
  variant?: "success" | "error";
  /** Announced to screen readers. */
  label?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * An animated confirmation: a circle draws itself, then the check (or cross) strokes in with a
 * small burst. Use it after a payment, a submit or a finished upload. Static with reduced motion.
 */
export function SuccessCheck({ size = 72, variant = "success", label, className }: SuccessCheckProps) {
  const ok = variant === "success";
  const color = ok ? "var(--success)" : "var(--destructive)";
  return (
    <span role="img" aria-label={label ?? (ok ? "Success" : "Failed")} className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <style>{`@keyframes sc-draw{to{stroke-dashoffset:0}}@keyframes sc-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}@keyframes sc-ray{0%{transform:rotate(var(--r)) translateY(calc(var(--s)*-0.56)) scaleY(1);opacity:0}30%{opacity:1}100%{transform:rotate(var(--r)) translateY(calc(var(--s)*-0.8)) scaleY(.2);opacity:0}}`}</style>
      {Array.from({ length: 8 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[14%] w-[4%] -translate-x-1/2 rounded-full opacity-0 motion-safe:animate-[sc-ray_.6s_.55s_ease-out_both]"
          style={{ background: color, transformOrigin: "50% 0", ["--r" as string]: `${i * 45}deg`, ["--s" as string]: `${size}px` }}
        />
      ))}
      <svg viewBox="0 0 52 52" className="size-full motion-safe:animate-[sc-pop_.45s_ease-out_both]" aria-hidden>
        <circle cx="26" cy="26" r="24" fill={`color-mix(in oklch, ${color} 14%, transparent)`} stroke={color} strokeWidth="2.5" strokeDasharray="151" strokeDashoffset="151" className="motion-safe:animate-[sc-draw_.5s_ease-out_forwards] motion-reduce:[stroke-dashoffset:0]" />
        <path d={ok ? "M15 27 l7 7 l15 -16" : "M18 18 L34 34 M34 18 L18 34"} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="40" strokeDashoffset="40" className="motion-safe:animate-[sc-draw_.35s_.4s_ease-out_forwards] motion-reduce:[stroke-dashoffset:0]" />
      </svg>
    </span>
  );
}
