"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumb, type BreadcrumbItem } from "@/registry/ui/breadcrumb";
import { Button, type ButtonVariant } from "@/registry/ui/button";
import { DropdownMenu, type DropdownMenuItem } from "@/registry/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/registry/ui/tabs";

export interface PageHeaderAction {
  /** Button text, also used in the overflow menu. */
  label: string;
  /** Icon before the label. */
  icon?: React.ElementType;
  /** Called when the action is chosen. */
  onSelect?: () => void;
  /** Button style. Defaults to "default" for the first primary action and "outline" otherwise. */
  variant?: ButtonVariant;
  /** Blocks the action. */
  disabled?: boolean;
  /** Shows the action in red inside the overflow menu. */
  destructive?: boolean;
}

export interface PageHeaderMeta {
  /** Small icon before the text. */
  icon?: React.ElementType;
  /** e.g. "Created by Ana" or "3 days ago". */
  label: React.ReactNode;
}

export interface PageHeaderTab {
  /** Unique value. */
  value: string;
  /** Tab text. */
  label: React.ReactNode;
  /** Icon before the label. */
  icon?: React.ElementType;
  /** Count shown after the label. */
  count?: number;
  /** Prevents selection. */
  disabled?: boolean;
}

export interface PageHeaderProps {
  /** Page title. */
  title: React.ReactNode;
  /**
   * Heading element for the title. Keep h1 for the page itself; use h2 when it sits inside another page.
   * @default "h1"
   */
  titleAs?: "h1" | "h2" | "h3";
  /** Inline badge or status next to the title. */
  badge?: React.ReactNode;
  /** Supporting line under the title. */
  description?: React.ReactNode;
  /** Path to this page; the last item is the current page. */
  breadcrumb?: BreadcrumbItem[];
  /** Back link shown above the title when there's no breadcrumb. */
  back?: { label: string; href?: string; onClick?: () => void };
  /** Facts shown in a row under the title, separated by dots. */
  meta?: PageHeaderMeta[];
  /** Main actions, always visible on wide screens. The first one stays visible on phones. */
  primaryActions?: PageHeaderAction[];
  /** Secondary actions, shown as buttons on wide screens and moved into the "More" menu on small ones. */
  secondaryActions?: PageHeaderAction[];
  /** Tabs row under the header. */
  tabs?: PageHeaderTab[];
  /** Controlled active tab. */
  tab?: string;
  /** Initial tab when uncontrolled. */
  defaultTab?: string;
  /** Called with the new tab. */
  onTabChange?: (value: string) => void;
  /**
   * Stick to the top of the nearest scroll container and compact once scrolled.
   * @default false
   */
  sticky?: boolean;
  /** Page content under the header. Inside it, TabsContent panels from "@/registry/ui/tabs" follow the tabs row. */
  children?: React.ReactNode;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The top of an app page: breadcrumb or back link, title with a status badge, description, meta row, actions that
 * fold into a "More" menu on small screens, and an optional tabs row. Sticky mode compacts as you scroll.
 */
export function PageHeader({
  title,
  titleAs: Title = "h1",
  badge,
  description,
  breadcrumb,
  back,
  meta,
  primaryActions = [],
  secondaryActions = [],
  tabs,
  tab,
  defaultTab,
  onTabChange,
  sticky = false,
  children,
  className,
}: PageHeaderProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    if (!sticky || !sentinel.current) return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { threshold: 0 });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [sticky]);

  const [firstPrimary, ...restPrimary] = primaryActions;
  // On phones: the first primary action stays; everything else goes in the overflow menu.
  const overflow = [...restPrimary, ...secondaryActions];
  const menuItems: DropdownMenuItem[] = overflow.map((a) => ({
    label: a.label,
    icon: a.icon,
    onSelect: a.onSelect,
    disabled: a.disabled,
    destructive: a.destructive,
  }));

  const btn = (a: PageHeaderAction, fallback: ButtonVariant, cls?: string) => {
    const Icon = a.icon;
    return (
      <Button
        key={a.label}
        variant={a.variant ?? fallback}
        size="sm"
        onClick={a.onSelect}
        disabled={a.disabled}
        className={cls}
      >
        {Icon && <Icon />}
        {a.label}
      </Button>
    );
  };

  const hasActions = primaryActions.length + secondaryActions.length > 0;

  const header = (
    <>
      {sticky && <div ref={sentinel} aria-hidden className="h-px w-full" />}
      <div
        className={cn(
          "w-full bg-background",
          sticky && "sticky top-0 z-20 transition-shadow duration-200",
          sticky && compact && "border-b bg-background/90 shadow-sm backdrop-blur",
          !tabs && !compact && "border-b",
          className
        )}
      >
        <div className={cn("grid gap-3 px-4 transition-[padding] duration-200 sm:px-6", compact ? "py-2.5" : "pb-4 pt-5")}>
          {!compact &&
            (breadcrumb?.length ? (
              <Breadcrumb items={breadcrumb} />
            ) : (
              back &&
              (back.href ? (
                <a
                  href={back.href}
                  onClick={back.onClick}
                  className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <ArrowLeft className="size-4" /> {back.label}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={back.onClick}
                  className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <ArrowLeft className="size-4" /> {back.label}
                </button>
              ))
            ))}

          <div className="flex items-start justify-between gap-3">
            <div className="grid min-w-0 gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                <Title
                  className={cn(
                    "min-w-0 truncate font-semibold tracking-tight transition-[font-size] duration-200",
                    compact ? "text-base" : "text-xl sm:text-2xl"
                  )}
                >
                  {title}
                </Title>
                {badge}
              </div>
              {!compact && description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
            </div>

            {hasActions && (
              <div className="flex shrink-0 items-center gap-2">
                {/* Wide screens: every action as a button. */}
                <div className="hidden items-center gap-2 sm:flex">
                  {secondaryActions.map((a) => btn(a, "outline"))}
                  {restPrimary.map((a) => btn(a, "outline"))}
                  {firstPrimary && btn(firstPrimary, "default")}
                </div>
                {/* Small screens: the main action plus a "More" menu. */}
                <div className="flex items-center gap-2 sm:hidden">
                  {firstPrimary && btn(firstPrimary, "default")}
                  {menuItems.length > 0 && (
                    <DropdownMenu
                      align="end"
                      items={menuItems}
                      trigger={
                        <Button variant="outline" size="icon-sm" aria-label="More actions" aria-haspopup="menu">
                          <MoreHorizontal />
                        </Button>
                      }
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {!compact && meta && meta.length > 0 && (
            <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {meta.map((m, i) => {
                const Icon = m.icon;
                return (
                  <li key={i} className="inline-flex items-center gap-1.5">
                    {i > 0 && (
                      <span aria-hidden className="mr-0.5 text-muted-foreground/50">
                        ·
                      </span>
                    )}
                    {Icon && <Icon className="size-3.5" />}
                    {m.label}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {tabs && tabs.length > 0 && (
            <TabsList className="w-full gap-5 px-4 sm:px-6">
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <TabsTrigger key={t.value} value={t.value} disabled={t.disabled}>
                    {Icon && <Icon />}
                    {t.label}
                    {t.count != null && (
                      <span className="rounded-full bg-muted px-1.5 text-[11px] font-medium leading-5 tabular-nums text-muted-foreground">
                        {t.count}
                      </span>
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>
        )}
      </div>
    </>
  );

  if (!tabs?.length)
    return (
      <>
        {header}
        {children}
      </>
    );
  return (
    <Tabs value={tab} defaultValue={defaultTab ?? tabs[0].value} onValueChange={onTabChange} variant="underline" className="gap-0">
      {header}
      {children}
    </Tabs>
  );
}
