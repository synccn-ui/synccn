"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useEscape, useFocusTrap, useIsClient, useLockScroll, usePresence } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface WhatsNewSlide {
  /** Picture or animation at the top. */
  media: React.ReactNode;
  title: string;
  body: React.ReactNode;
  /** Small label above the title, e.g. "New" or a version. */
  tag?: string;
}

export interface WhatsNewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slides: WhatsNewSlide[];
  /** Label on the last slide's button. @default "Get started" */
  doneLabel?: string;
  /** Called when the last slide's button is pressed. */
  onDone?: () => void;
}

/**
 * A "What's new" announcement that pages through a few highlights, each with a picture, after
 * an update. Arrow keys and dots move between them.
 */
export function WhatsNew({ open, onOpenChange, slides, doneLabel = "Get started", onDone }: WhatsNewProps) {
  const [i, setI] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, closing } = usePresence(open, 150);
  const isClient = useIsClient();
  useEscape(() => onOpenChange(false), open);
  useLockScroll(open);
  useFocusTrap(panel, open);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  if (!mounted || !isClient) return null;
  const s = slides[i];
  const last = i === slides.length - 1;

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center p-4">
      <div aria-hidden onClick={() => onOpenChange(false)} className={cn("absolute inset-0 bg-black/50 backdrop-blur-[2px]", closing ? "animate-[fade_.15s_reverse_forwards]" : "animate-fade")} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-roledescription="announcement"
        aria-label={`What's new: ${s.title}`}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" && !last) setI(i + 1);
          if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
        }}
        className={cn("relative w-full max-w-md overflow-hidden rounded-2xl border bg-background shadow-2xl outline-none", closing ? "animate-out" : "animate-in")}
      >
        <button type="button" onClick={() => onOpenChange(false)} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-black/30 text-white backdrop-blur hover:bg-black/45">
          <X className="size-4" />
        </button>
        <div key={`m${i}`} className="aspect-[16/9] animate-fade overflow-hidden bg-muted">
          {s.media}
        </div>
        <div key={`t${i}`} className="grid animate-in gap-2 p-6 pb-4" aria-live="polite">
          {s.tag && <span className="w-fit rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">{s.tag}</span>}
          <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>
          <div className="text-sm leading-relaxed text-muted-foreground">{s.body}</div>
        </div>
        <div className="flex items-center gap-2 px-6 pb-6">
          <div className="mr-auto flex gap-1.5" role="tablist" aria-label="Highlights">
            {slides.map((sl, n) => (
              <button key={n} type="button" role="tab" aria-selected={n === i} aria-label={sl.title} onClick={() => setI(n)} className={cn("h-1.5 rounded-full transition-all", n === i ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60")} />
            ))}
          </div>
          {i > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setI(i - 1)}>
              Back
            </Button>
          )}
          <Button size="sm" onClick={() => (last ? (onDone?.(), onOpenChange(false)) : setI(i + 1))}>
            {last ? doneLabel : "Next"}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
