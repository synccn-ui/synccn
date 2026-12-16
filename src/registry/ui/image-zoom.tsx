"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export interface ImageZoomProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Larger image to show when zoomed. Defaults to src. */
  zoomSrc?: string;
  /** Required: what the image shows. */
  alt: string;
}

/**
 * Medium-style image zoom: click an image and it grows smoothly from where it sits to fill
 * the screen. Click, scroll or press Escape to put it back.
 */
export function ImageZoom({ zoomSrc, className, alt, src, ...props }: ImageZoomProps) {
  const img = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"closed" | "opening" | "open" | "closing">("closed");
  const [from, setFrom] = useState<DOMRect | null>(null);

  const open = () => {
    const el = img.current;
    if (!el) return;
    setFrom(el.getBoundingClientRect());
    setState("opening");
    requestAnimationFrame(() => requestAnimationFrame(() => setState("open")));
  };
  const close = () => {
    if (state !== "open" && state !== "opening") return;
    setFrom(img.current?.getBoundingClientRect() ?? from);
    setState("closing");
    setTimeout(() => setState("closed"), 320);
  };

  useEffect(() => {
    if (state !== "open") return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", close, { passive: true, once: true });
    window.addEventListener("resize", close, { once: true });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Fit the image inside the viewport with a margin, keeping its aspect ratio.
  let target: { x: number; y: number; s: number } | null = null;
  if (from) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const m = Math.min(48, vw * 0.04);
    // Keep the shape it has on the page (object-fit crops included), but never shrink it.
    const ratio = from.width / from.height;
    const w = Math.max(from.width, Math.min(vw - m * 2, (vh - m * 2) * ratio));
    target = { s: w / from.width, x: vw / 2 - (from.left + from.width / 2), y: vh / 2 - (from.top + from.height / 2) };
  }
  const zoomed = state === "open";

  return (
    <>
      <button type="button" onClick={open} aria-label={`Zoom image: ${alt}`} className={cn("block cursor-zoom-in overflow-hidden rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring/40", state !== "closed" && "invisible")}>
        <img ref={img} src={src} alt={alt} className={className} {...props} />
      </button>
      {state !== "closed" &&
        from &&
        target &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[100] cursor-zoom-out" onClick={close}>
            <div className={cn("absolute inset-0 bg-background/90 backdrop-blur-sm transition-opacity duration-300", zoomed ? "opacity-100" : "opacity-0")} />
            <img
              src={zoomed && zoomSrc ? zoomSrc : src}
              alt={alt}
              className={cn("absolute max-w-none object-cover shadow-2xl transition-[transform,border-radius] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]", className)}
              style={{ left: from.left, top: from.top, width: from.width, height: from.height, transform: zoomed ? `translate(${target.x}px, ${target.y}px) scale(${target.s})` : "none", borderRadius: zoomed ? 4 / target.s : undefined }}
            />
          </div>,
          document.body
        )}
    </>
  );
}
