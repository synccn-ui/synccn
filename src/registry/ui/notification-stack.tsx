"use client";

import type * as React from "react";
import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StackNotice {
  id: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  /** A button on the notice. */
  action?: { label: string; onClick: () => void };
}

export interface NotificationStackProps {
  notices: StackNotice[];
  /** Called when the front notice is dismissed. */
  onDismiss: (id: string) => void;
  /**
   * Cards visible behind the front one.
   * @default 2
   */
  peek?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Notices stacked like cards: the newest sits on top, the rest peek out behind it, and
 * dismissing the front one brings the next forward. Hover or focus fans them out.
 */
export function NotificationStack({ notices, onDismiss, peek = 2, className }: NotificationStackProps) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<string | null>(null);
  const shown = notices.slice(0, peek + 1);
  const H = 76;

  const dismiss = (id: string) => {
    setLeaving(id);
    setTimeout(() => {
      onDismiss(id);
      setLeaving(null);
    }, 200);
  };

  if (!notices.length) return null;
  return (
    <section
      aria-label={`${notices.length} notification${notices.length === 1 ? "" : "s"}`}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      className={cn("relative w-full max-w-sm transition-[height] duration-300", className)}
      style={{ height: open ? shown.length * (H + 8) : H + Math.min(peek, shown.length - 1) * 10 }}
    >
      {shown.map((n, i) => {
        const y = open ? i * (H + 8) : i * 10;
        const scale = open ? 1 : 1 - i * 0.05;
        return (
          <article
            key={n.id}
            aria-hidden={!open && i > 0}
            className={cn("absolute inset-x-0 top-0 flex items-start gap-3 rounded-xl border bg-card p-3 shadow-lg transition-[transform,opacity] duration-300 ease-[cubic-bezier(.3,1.1,.4,1)]", leaving === n.id && "translate-x-[110%] opacity-0")}
            style={{ height: H, zIndex: 10 - i, transform: leaving === n.id ? undefined : `translateY(${y}px) scale(${scale})`, opacity: !open && i > 0 ? 1 - i * 0.25 : 1 }}
          >
            {n.icon && <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">{n.icon}</span>}
            <div className={cn("grid min-w-0 flex-1 gap-0.5 transition-opacity", !open && i > 0 && "opacity-0")}>
              <p className="truncate text-sm font-medium">{n.title}</p>
              {n.description && <p className="line-clamp-2 text-xs text-muted-foreground">{n.description}</p>}
            </div>
            <div className={cn("flex shrink-0 items-center gap-1", !open && i > 0 && "invisible")}>
              {n.action && (
                <button type="button" onClick={n.action.onClick} className="h-7 rounded-md border px-2 text-xs font-medium hover:bg-accent">
                  {n.action.label}
                </button>
              )}
              <button type="button" aria-label={`Dismiss: ${n.title}`} onClick={() => dismiss(n.id)} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                <X className="size-3.5" />
              </button>
            </div>
          </article>
        );
      })}
      {notices.length > shown.length && (
        <span className={cn("absolute -bottom-6 left-1/2 -translate-x-1/2 text-[11px] text-muted-foreground transition-opacity", !open && "opacity-0")}>+{notices.length - shown.length} more</span>
      )}
    </section>
  );
}
