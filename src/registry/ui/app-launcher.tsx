"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import { Grip } from "lucide-react";
import { useClickOutside, useEscape } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface LauncherApp {
  id: string;
  name: string;
  icon: React.ElementType;
  /** Tile colour. */
  color?: string;
  href?: string;
  onSelect?: () => void;
}

export interface AppLauncherProps {
  apps: LauncherApp[];
  /** Link at the bottom, e.g. "All apps". */
  footer?: { label: string; href: string };
  /** Extra classes for the trigger. */
  className?: string;
}

/**
 * The grid-of-dots button that opens a panel of apps or products, like Google's. Arrow keys
 * move around the grid.
 */
export function AppLauncher({ apps, footer, className }: AppLauncherProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  useClickOutside(root, () => setOpen(false), open);
  useEscape(() => (setOpen(false), trigger.current?.focus()), open);
  const COLS = 3;

  return (
    <div ref={root} className="relative inline-block">
      <button ref={trigger} type="button" aria-label="Apps" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className={cn("grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground", open && "bg-accent text-foreground", className)}>
        <Grip className="size-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 animate-in rounded-2xl border bg-popover p-2 text-popover-foreground shadow-xl">
          <ul
            className="grid grid-cols-3 gap-1"
            onKeyDown={(e) => {
              const i = items.current.findIndex((el) => el === document.activeElement);
              const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
              if (d === undefined || i < 0) return;
              e.preventDefault();
              items.current[Math.max(0, Math.min(apps.length - 1, i + d))]?.focus();
            }}
          >
            {apps.map((a, n) => {
              const inner = (
                <>
                  <span className="grid size-11 place-items-center rounded-2xl text-white shadow-sm transition-transform group-hover:scale-105" style={{ background: a.color ?? "var(--primary)" }}>
                    <a.icon className="size-5" />
                  </span>
                  <span className="w-full truncate text-center text-xs">{a.name}</span>
                </>
              );
              const cls = "group grid w-full justify-items-center gap-1.5 rounded-xl px-1 py-2.5 outline-none hover:bg-accent focus-visible:bg-accent";
              return (
                <li key={a.id}>
                  {a.href ? (
                    <a
                      ref={(el) => {
                        items.current[n] = el;
                      }}
                      href={a.href}
                      autoFocus={n === 0}
                      className={cls}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      ref={(el) => {
                        items.current[n] = el;
                      }}
                      type="button"
                      autoFocus={n === 0}
                      onClick={() => (a.onSelect?.(), setOpen(false))}
                      className={cls}
                    >
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {footer && (
            <a href={footer.href} className="mt-1 block rounded-lg border-t px-3 pt-2.5 pb-1.5 text-center text-sm font-medium text-primary hover:underline">
              {footer.label}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
