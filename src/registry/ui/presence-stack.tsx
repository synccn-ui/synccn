"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useClickOutside } from "@/lib/hooks";
import { Avatar } from "@/registry/ui/avatar";
import { Tooltip } from "@/registry/ui/tooltip";

export type PresenceStatus = "active" | "idle" | "away";

export interface PresenceUser {
  /** Stable id, used to animate people in and out. */
  id: string;
  /** Display name. */
  name: string;
  /** Avatar image URL. Falls back to initials. */
  src?: string;
  /** Ring colour. Picked from a palette when not given. */
  color?: string;
  /**
   * How present they are. `idle` is dimmed, `away` more so.
   * @default "active"
   */
  status?: PresenceStatus;
  /** Where they are, e.g. "Pricing page" or "row 42". */
  location?: string;
  /** Milliseconds since they last did something, used for "active 2m ago". */
  lastActiveMs?: number;
  /** Shows a pulsing dot: they're typing or editing right now. */
  typing?: boolean;
  /** What they're doing, shown by PresenceIndicator, e.g. "editing". */
  activity?: string;
}

const PALETTE = ["oklch(0.65 0.2 25)", "oklch(0.62 0.17 250)", "oklch(0.65 0.16 150)", "oklch(0.7 0.16 60)", "oklch(0.6 0.2 300)"];

/** "now", "2m ago", "3h ago" from a duration in milliseconds. */
export const sinceLabel = (ms?: number): string => {
  if (ms == null) return "now";
  const s = Math.round(ms / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
};

const sizes = {
  sm: { avatar: "sm" as const, box: "size-8" },
  md: { avatar: "md" as const, box: "size-10" },
};

/** Keeps people who just left around long enough to animate out. */
function useLeaving(users: PresenceUser[], duration = 180) {
  const [gone, setGone] = useState<{ user: PresenceUser; index: number }[]>([]);
  const prev = useRef<PresenceUser[]>(users);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const key = users.map((u) => u.id).join("\n");
  useEffect(() => {
    const ids = new Set(users.map((u) => u.id));
    const left = prev.current.map((user, index) => ({ user, index })).filter((x) => !ids.has(x.user.id));
    prev.current = users;
    if (!left.length) return setGone((g) => (g.some((x) => ids.has(x.user.id)) ? g.filter((x) => !ids.has(x.user.id)) : g));
    setGone((g) => [...g.filter((x) => !ids.has(x.user.id) && !left.some((l) => l.user.id === x.user.id)), ...left]);
    for (const l of left) {
      clearTimeout(timers.current.get(l.user.id));
      timers.current.set(
        l.user.id,
        setTimeout(() => {
          timers.current.delete(l.user.id);
          setGone((g) => g.filter((x) => x.user.id !== l.user.id));
        }, duration)
      );
    }
  }, [key, duration]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const ids = new Set(users.map((u) => u.id));
  const list: { user: PresenceUser; index: number; leaving: boolean }[] = users.map((user, index) => ({ user, index, leaving: false }));
  for (const g of gone) if (!ids.has(g.user.id)) list.splice(Math.min(g.index, list.length), 0, { ...g, leaving: true });
  return list;
}

export interface PresenceStackProps {
  /** Who's here, in the order you want them shown. */
  users: PresenceUser[];
  /**
   * Avatars shown before the “+N” bubble.
   * @default 4
   */
  max?: number;
  /**
   * Avatar size.
   * @default "sm"
   */
  size?: "sm" | "md";
  /** Accessible name for the group. */
  label?: string;
  /** Called when an avatar or a name in the overflow list is clicked. */
  onUserClick?: (user: PresenceUser) => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Overlapping avatars for the people here right now, each with a coloured ring,
 * presence state and a typing dot, plus a “+N” bubble that opens the full list.
 * Bring your own realtime and pass the users in.
 */
export function PresenceStack({ users, max = 4, size = "sm", label = "People here now", onUserClick, className }: PresenceStackProps) {
  const [open, setOpen] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);
  const colorFor = (u: PresenceUser) => u.color ?? PALETTE[[...u.id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  const tracked = useLeaving(users);
  const shown = tracked.filter((t) => t.index < max);
  const rest = users.slice(max);
  const s = sizes[size];

  useClickOutside(overflowRef, () => setOpen(false), open);
  useEffect(() => {
    if (!rest.length) setOpen(false);
  }, [rest.length]);

  return (
    <div className={cn("flex items-center", className)}>
      <ul role="list" aria-label={label} className="flex items-center">
        {shown.map((t) => {
          const u = t.user;
          const color = colorFor(u);
          if (t.leaving)
            return (
              <li key={u.id} aria-hidden className="-mr-2 animate-out last:mr-0">
                <PresenceAvatar user={u} color={color} size={s.avatar} />
              </li>
            );
          const content = (
            <span className="grid gap-0.5">
              <span className="font-semibold">{u.name}</span>
              {u.location && <span className="font-normal opacity-80">viewing {u.location}</span>}
              <span className="font-normal opacity-60">
                {u.status === "away" ? "away" : u.typing ? (u.activity ?? "typing") + "…" : `active ${sinceLabel(u.lastActiveMs)}`}
              </span>
            </span>
          );
          return (
            <li key={u.id} className="-mr-2 animate-in last:mr-0">
              <Tooltip content={content}>
                {onUserClick ? (
                  <button
                    type="button"
                    onClick={() => onUserClick(u)}
                    aria-label={`${u.name}${u.location ? `, viewing ${u.location}` : ""}`}
                    className="relative rounded-full transition-transform hover:z-10 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <PresenceAvatar user={u} color={color} size={s.avatar} />
                  </button>
                ) : (
                  <span tabIndex={0} aria-label={`${u.name}${u.location ? `, viewing ${u.location}` : ""}`} className="relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <PresenceAvatar user={u} color={color} size={s.avatar} />
                  </span>
                )}
              </Tooltip>
            </li>
          );
        })}
      </ul>

      {rest.length > 0 && (
        <div ref={overflowRef} className="relative ml-1">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={`${rest.length} more ${rest.length === 1 ? "person" : "people"}`}
            className={cn(
              "grid place-items-center rounded-full bg-muted text-xs font-medium tabular-nums text-muted-foreground ring-2 ring-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              s.box
            )}
          >
            +{rest.length}
          </button>
          {open && (
            <div
              role="dialog"
              aria-label="Everyone here"
              className="absolute right-0 top-full z-30 mt-2 w-60 animate-in rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg"
            >
              <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                {users.length} {users.length === 1 ? "person" : "people"} here
              </p>
              <ul role="list" className="max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onUserClick?.(u);
                      }}
                      disabled={!onUserClick}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-muted disabled:pointer-events-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    >
                      <PresenceAvatar user={u} color={colorFor(u)} size="sm" />
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-sm">{u.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {u.typing ? `${u.activity ?? "typing"}…` : u.location ? `viewing ${u.location}` : `active ${sinceLabel(u.lastActiveMs)}`}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PresenceAvatar({ user, color, size }: { user: PresenceUser; color: string; size: "sm" | "md" }) {
  const status = user.status ?? "active";
  return (
    <span
      className={cn(
        "relative inline-flex rounded-full transition-[opacity,filter] duration-300",
        status === "idle" && "opacity-60",
        status === "away" && "opacity-35 grayscale"
      )}
      style={{ outline: `2px solid ${color}`, outlineOffset: 1 }}
    >
      <Avatar name={user.name} src={user.src} size={size} />
      {user.typing && (
        <>
          <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-background" style={{ background: color }} />
          <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-2.5 animate-ping rounded-full" style={{ background: color }} />
          <span className="sr-only">{user.activity ?? "typing"}</span>
        </>
      )}
    </span>
  );
}

export interface PresenceIndicatorProps {
  /** Who's doing something here. The first one is named; the rest are counted. */
  users: PresenceUser[];
  /**
   * Verb used when a user has no `activity`.
   * @default "editing"
   */
  verb?: string;
  /**
   * Show the person's avatar next to the label.
   * @default true
   */
  showAvatar?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Small badge that says who's in a field or card right now — drop it on a form
 * field's label or the edge of a card.
 */
export function PresenceIndicator({ users, verb = "editing", showAvatar = true, className }: PresenceIndicatorProps) {
  const [first, ...rest] = users;
  if (!first) return null;
  const color = first.color ?? PALETTE[[...first.id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  const text = rest.length ? `${first.name} +${rest.length} ${verb}` : `${first.name} is ${first.activity ?? verb}`;
  return (
    <span
      aria-live="polite"
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border bg-card py-0.5 pl-1 pr-2 text-xs font-medium text-muted-foreground shadow-sm",
        className
      )}
    >
      {showAvatar ? (
        <span className="inline-flex rounded-full" style={{ outline: `2px solid ${color}`, outlineOffset: 0 }}>
          <Avatar name={first.name} src={first.src} size="xs" />
        </span>
      ) : (
        <span aria-hidden className="ml-1 size-2 rounded-full" style={{ background: color }} />
      )}
      <span className="truncate">{text}</span>
    </span>
  );
}
