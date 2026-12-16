"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import { useClickOutside, useEscape } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface BeaconProps {
  /** Heading in the popover. */
  title: string;
  /** Text in the popover. */
  children: React.ReactNode;
  /** Called when it's dismissed, so you can remember not to show it again. */
  onDismiss?: () => void;
  /** Label on the dismiss button. @default "Got it" */
  dismissLabel?: string;
  /** Where the popover opens. @default "bottom" */
  side?: "top" | "bottom" | "left" | "right";
  /** Extra classes for the root element; position it with absolute classes. */
  className?: string;
}

const SIDE = {
  bottom: "left-1/2 top-full mt-3 -translate-x-1/2",
  top: "bottom-full left-1/2 mb-3 -translate-x-1/2",
  right: "left-full top-1/2 ml-3 -translate-y-1/2",
  left: "right-full top-1/2 mr-3 -translate-y-1/2",
};

/**
 * A pulsing dot placed on a new or easily missed feature. Clicking it opens a short tip, and
 * dismissing hides it for good, which is gentler than a full product tour.
 */
export function Beacon({ title, children, onDismiss, dismissLabel = "Got it", side = "bottom", className }: BeaconProps) {
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useClickOutside(root, () => setOpen(false), open);
  useEscape(() => setOpen(false), open);
  if (gone) return null;
  const dismiss = () => {
    setGone(true);
    onDismiss?.();
  };
  return (
    <span ref={root} className={cn("relative z-30 inline-grid size-5 place-items-center", className)}>
      <button type="button" aria-label={`Tip: ${title}`} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="relative grid size-5 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span aria-hidden className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping" />
        <span aria-hidden className="relative size-3 rounded-full border-2 border-background bg-primary shadow" />
      </button>
      {open && (
        <span role="dialog" aria-label={title} className={cn("absolute w-64 animate-in rounded-xl border bg-popover p-3.5 text-left text-popover-foreground shadow-xl", SIDE[side])}>
          <span className="flex items-start gap-2">
            <span className="flex-1 text-sm font-semibold">{title}</span>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="-mr-1 -mt-1 grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
              <X className="size-3.5" />
            </button>
          </span>
          <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{children}</span>
          <span className="mt-3 flex justify-end">
            <button type="button" onClick={dismiss} className="h-7 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
              {dismissLabel}
            </button>
          </span>
        </span>
      )}
    </span>
  );
}
