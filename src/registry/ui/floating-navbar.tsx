"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FloatingNavItem {
  label: string;
  href: string;
  icon?: React.ElementType;
}

export interface FloatingNavbarProps {
  items: FloatingNavItem[];
  /** Something on the right, such as a sign-in button. */
  action?: React.ReactNode;
  /** The href of the current page, to mark it. */
  current?: string;
  /**
   * "fixed" floats over the page; "sticky" stays at the top of its scroll container (useful inside panels).
   * @default "fixed"
   */
  position?: "fixed" | "sticky";
  /**
   * Pixels scrolled before it starts hiding on the way down.
   * @default 80
   */
  threshold?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * A pill-shaped navbar that tucks away as you scroll down and slides back as soon as you
 * scroll up, so it's there when you want it. On phones, items show icons only.
 */
export function FloatingNavbar({ items, action, current, position = "fixed", threshold = 80, className }: FloatingNavbarProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    // Listen in the capture phase so scrolls inside any container are seen. "fixed" follows the
    // page; "sticky" follows whichever container around it scrolls.
    const last = new WeakMap<object, number>();
    const on = (e: Event) => {
      const t = e.target;
      const isPage = t === document || t === document.documentElement;
      if (position === "fixed" ? !isPage : isPage || !(t instanceof HTMLElement) || !t.contains(ref.current)) return;
      const y = isPage ? window.scrollY : (t as HTMLElement).scrollTop;
      const key = isPage ? document : (t as HTMLElement);
      const prev = last.get(key) ?? 0;
      if (Math.abs(y - prev) < 4) return;
      setShown(y < prev || y < threshold);
      last.set(key, y);
    };
    document.addEventListener("scroll", on, { passive: true, capture: true });
    return () => document.removeEventListener("scroll", on, { capture: true });
  }, [position, threshold]);

  return (
    <nav
      ref={ref}
      aria-label="Main"
      onFocus={() => setShown(true)}
      className={cn(
        position === "fixed" ? "fixed inset-x-0 top-4" : "sticky top-4",
        "z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full border bg-background/80 p-1.5 shadow-lg backdrop-blur-md transition-[transform,opacity] duration-300 ease-out",
        shown ? "translate-y-0 opacity-100" : "-translate-y-[150%] opacity-0",
        className
      )}
    >
      {items.map((it) => {
        const Icon = it.icon;
        const on = current === it.href;
        return (
          <a
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm transition-colors", on ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
            <span className={cn(Icon && "sr-only sm:not-sr-only")}>{it.label}</span>
          </a>
        );
      })}
      {action && <span className="ml-1 shrink-0">{action}</span>}
    </nav>
  );
}
