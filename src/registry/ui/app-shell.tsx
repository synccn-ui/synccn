"use client";

import type * as React from "react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Menu, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet } from "@/registry/ui/sheet";
import { Tooltip } from "@/registry/ui/tooltip";

export interface AppShellState {
  /** Whether the desktop sidebar shows icons only. */
  collapsed: boolean;
  /** Collapse or expand the desktop sidebar. */
  setCollapsed: (collapsed: boolean) => void;
  /** Collapses the sidebar on desktop, opens or closes the drawer on mobile. */
  toggle: () => void;
  /** True when the shell is narrower than its mobile breakpoint. */
  isMobile: boolean;
  /** Whether the mobile drawer is open. */
  mobileOpen: boolean;
  /** Opens the mobile drawer. */
  openMobile: () => void;
  /** Closes the mobile drawer. */
  closeMobile: () => void;
}

const Ctx = createContext<AppShellState | null>(null);

/** Reads the shell's state from anywhere inside an AppShell: collapsed, toggle, openMobile and more. */
export function useAppShell(): AppShellState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppShell must be used inside <AppShell>.");
  return ctx;
}

/** What a function passed as `sidebar` receives. */
export interface AppShellSidebarState {
  /** Icon-only mode (always false inside the mobile drawer). */
  collapsed: boolean;
  /** True when rendered inside the mobile drawer. */
  mobile: boolean;
}

export interface AppShellProps {
  /** Sidebar content, usually a logo and AppShellNavItem links. A function receives { collapsed, mobile }. */
  sidebar: React.ReactNode | ((state: AppShellSidebarState) => React.ReactNode);
  /** Header bar content, placed after the menu / collapse button. */
  header?: React.ReactNode;
  /** Optional right-hand panel, shown on wide layouts only. */
  aside?: React.ReactNode;
  /** Optional footer at the end of the main content. */
  footer?: React.ReactNode;
  /** Main page content. */
  children?: React.ReactNode;
  /** Start with the sidebar collapsed to icons. */
  defaultCollapsed?: boolean;
  /** Controlled collapsed state. */
  collapsed?: boolean;
  /** Called when the sidebar collapses or expands. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** localStorage key that remembers the collapsed state between visits. */
  storageKey?: string;
  /**
   * Fill a parent box instead of the whole viewport, for embedding in a page or preview.
   * @default false
   */
  contained?: boolean;
  /** Height of the shell in contained mode, e.g. 480 or "70vh". */
  height?: number | string;
  /**
   * Width in pixels of the shell below which the sidebar becomes a drawer.
   * @default 768
   */
  mobileBreakpoint?: number;
  /**
   * Accessible name of the sidebar navigation.
   * @default "Main"
   */
  navLabel?: string;
  /**
   * Accessible name of the right-hand panel.
   * @default "Details"
   */
  asideLabel?: string;
  /** Extra classes for the root element. */
  className?: string;
  /** Extra classes for the main content area. */
  mainClassName?: string;
}

/**
 * The layout every dashboard needs: a collapsible sidebar, a header, scrolling main content and an optional
 * right panel. Below the mobile breakpoint the sidebar moves into a drawer opened from the header.
 */
export function AppShell({
  sidebar,
  header,
  aside,
  footer,
  children,
  defaultCollapsed = false,
  collapsed: collapsedProp,
  onCollapsedChange,
  storageKey,
  contained = false,
  height = 520,
  mobileBreakpoint = 768,
  navLabel = "Main",
  asideLabel = "Details",
  className,
  mainClassName,
}: AppShellProps) {
  const [inner, setInner] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? inner;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const mainId = useId();

  // Width of the shell itself, so contained shells respond to their box rather than the viewport.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Restore the saved state after mount (never during render, so SSR stays stable).
  useEffect(() => {
    if (!storageKey || collapsedProp !== undefined) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved != null) setInner(saved === "1");
    } catch {
      /* storage unavailable */
    }
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const setCollapsed = useCallback(
    (next: boolean) => {
      if (collapsedProp === undefined) setInner(next);
      onCollapsedChange?.(next);
      if (storageKey)
        try {
          localStorage.setItem(storageKey, next ? "1" : "0");
        } catch {
          /* storage unavailable */
        }
    },
    [collapsedProp, onCollapsedChange, storageKey]
  );

  const measured = width > 0;
  const isMobile = measured && width < mobileBreakpoint;
  const wide = measured && width >= 1024;

  useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);

  // Close the drawer when the URL changes (back/forward or hash links).
  useEffect(() => {
    if (!mobileOpen) return;
    const close = () => setMobileOpen(false);
    window.addEventListener("popstate", close);
    window.addEventListener("hashchange", close);
    return () => {
      window.removeEventListener("popstate", close);
      window.removeEventListener("hashchange", close);
    };
  }, [mobileOpen]);

  const toggle = useCallback(() => {
    if (isMobile) setMobileOpen((o) => !o);
    else setCollapsed(!collapsed);
  }, [isMobile, collapsed, setCollapsed]);

  const state: AppShellState = {
    collapsed: collapsed && !isMobile,
    setCollapsed,
    toggle,
    isMobile,
    mobileOpen,
    openMobile: () => setMobileOpen(true),
    closeMobile: () => setMobileOpen(false),
  };

  const renderSidebar = (s: AppShellSidebarState) => (typeof sidebar === "function" ? sidebar(s) : sidebar);

  // Before the first measurement, CSS breakpoints decide what shows, so the server render looks right.
  const desktopOnly = measured ? (isMobile ? "hidden" : "flex") : "hidden md:flex";
  const mobileOnly = measured ? (isMobile ? "inline-grid" : "hidden") : "inline-grid md:hidden";

  const skip = (e: React.MouseEvent) => {
    e.preventDefault();
    main.current?.focus();
  };

  return (
    <Ctx.Provider value={state}>
      <div
        ref={root}
        className={cn(
          "relative flex w-full overflow-hidden bg-background text-foreground",
          contained ? "rounded-2xl border" : "h-dvh",
          className
        )}
        style={contained ? { height } : undefined}
      >
        <a
          href={`#${mainId}`}
          onClick={skip}
          className="absolute left-3 top-3 z-50 -translate-y-16 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-md transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Skip to content
        </a>

        <nav
          aria-label={navLabel}
          className={cn(
            "h-full shrink-0 flex-col overflow-hidden border-r bg-muted/30 transition-[width] duration-300 ease-[cubic-bezier(.3,.9,.3,1)]",
            desktopOnly,
            state.collapsed ? "w-[60px]" : "w-60"
          )}
        >
          {renderSidebar({ collapsed: state.collapsed, mobile: false })}
        </nav>

        <div className="flex h-full min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className={cn(
                "size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                mobileOnly
              )}
            >
              <Menu className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                measured ? (isMobile ? "hidden" : "inline-grid") : "hidden md:inline-grid"
              )}
            >
              <PanelLeft className="size-4" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-2">{header}</div>
          </header>

          <div className="flex min-h-0 flex-1">
            <main
              ref={main}
              id={mainId}
              tabIndex={-1}
              className={cn("min-w-0 flex-1 overflow-y-auto outline-none", mainClassName)}
            >
              {children}
              {footer && <footer className="border-t px-4 py-3 text-sm text-muted-foreground sm:px-6">{footer}</footer>}
            </main>
            {aside && (
              <aside
                aria-label={asideLabel}
                className={cn(
                  "w-72 shrink-0 overflow-y-auto border-l bg-muted/20",
                  measured ? (wide ? "block" : "hidden") : "hidden lg:block"
                )}
              >
                {aside}
              </aside>
            )}
          </div>
        </div>
      </div>

      <Sheet open={mobileOpen && isMobile} onOpenChange={setMobileOpen} side="left" title="Navigation" className="max-w-72 p-3 pt-4">
        <nav
          aria-label={navLabel}
          className="-mx-3 -mt-1 flex flex-1 flex-col"
          onClick={(e) => {
            // Choosing a link or an item marked data-app-shell-close closes the drawer.
            if ((e.target as HTMLElement).closest("a[href], [data-app-shell-close]")) setMobileOpen(false);
          }}
        >
          {renderSidebar({ collapsed: false, mobile: true })}
        </nav>
      </Sheet>
    </Ctx.Provider>
  );
}

export interface AppShellNavItemProps {
  /** Icon shown in both modes. */
  icon: React.ElementType;
  /** Item text; becomes a tooltip when the sidebar is collapsed. */
  label: string;
  /** Link target. Without it the item renders as a button. */
  href?: string;
  /** Marks the current page. */
  active?: boolean;
  /** Small count or tag after the label. */
  badge?: React.ReactNode;
  /** Called when the item is chosen. The mobile drawer closes afterwards. */
  onSelect?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

/** A sidebar link that shrinks to an icon with a tooltip when the shell is collapsed, and closes the mobile drawer when chosen. */
export function AppShellNavItem({ icon: Icon, label, href, active, badge, onSelect, className }: AppShellNavItemProps) {
  const { collapsed, closeMobile } = useAppShell();
  const cls = cn(
    "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
    active ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
    className
  );
  const inner = (
    <>
      <Icon className="size-4 shrink-0" />
      {collapsed ? (
        <span className="sr-only">{label}</span>
      ) : (
        <>
          <span className="flex-1 truncate text-left">{label}</span>
          {badge != null && (
            <span className="rounded-full bg-primary px-1.5 text-[11px] font-medium leading-5 text-primary-foreground">{badge}</span>
          )}
        </>
      )}
    </>
  );
  const choose = () => {
    onSelect?.();
    closeMobile();
  };
  const el = href ? (
    <a href={href} aria-current={active ? "page" : undefined} onClick={choose} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" aria-current={active ? "page" : undefined} onClick={choose} className={cls}>
      {inner}
    </button>
  );
  return collapsed ? (
    <Tooltip content={label} side="right">
      {el}
    </Tooltip>
  ) : (
    el
  );
}
