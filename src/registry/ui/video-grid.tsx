"use client";

import type * as React from "react";
import { MicOff, MonitorUp, Pin } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Participant {
  id: string;
  name: string;
  /** Video element, image or anything else; initials are shown when missing. */
  video?: React.ReactNode;
  muted?: boolean;
  /** Currently talking: shows a ring. */
  speaking?: boolean;
  /** Sharing their screen: shown large. */
  sharing?: boolean;
  /** A colour for the placeholder tile. */
  color?: string;
}

export interface VideoGridProps {
  participants: Participant[];
  /** Pinned participant id, shown large. Defaults to whoever is sharing. */
  pinned?: string | null;
  onPin?: (id: string | null) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function Tile({ p, big, onPin, pinned }: { p: Participant; big?: boolean; onPin?: () => void; pinned?: boolean }) {
  return (
    <figure className={cn("group relative isolate grid min-h-0 place-items-center overflow-hidden rounded-xl bg-[oklch(0.24_0.01_265)] transition-shadow duration-200", p.speaking && "ring-[3px] ring-success", big && "row-span-2")} aria-label={`${p.name}${p.muted ? ", muted" : ""}${p.speaking ? ", speaking" : ""}`}>
      {p.video ?? (
        <span className={cn("grid place-items-center rounded-full font-semibold text-white", big ? "size-20 text-2xl" : "size-12 text-base")} style={{ background: p.color ?? "oklch(0.55 0.12 265)" }}>
          {initials(p.name)}
        </span>
      )}
      {p.speaking && !p.video && <span aria-hidden className={cn("absolute rounded-full border-2 border-success/50 motion-safe:animate-ping", big ? "size-20" : "size-12")} />}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-black/55 px-2 py-0.5 text-xs text-white backdrop-blur">
        {p.sharing && <MonitorUp className="size-3 shrink-0" />}
        <span className="truncate">{p.name}</span>
        {p.muted && <MicOff className="size-3 shrink-0 text-destructive" aria-hidden />}
      </figcaption>
      {onPin && (
        <button type="button" onClick={onPin} aria-pressed={pinned} aria-label={pinned ? `Unpin ${p.name}` : `Pin ${p.name}`} className="absolute right-2 top-2 grid size-7 place-items-center rounded-md bg-black/55 text-white opacity-0 backdrop-blur transition-opacity focus-visible:opacity-100 group-hover:opacity-100">
          <Pin className={cn("size-3.5", pinned && "fill-current")} />
        </button>
      )}
    </figure>
  );
}

/**
 * The tile grid of a video call. It lays itself out for any number of people, rings whoever
 * is speaking, shows who is muted, and puts a screen share or pinned person front and centre.
 */
export function VideoGrid({ participants, pinned, onPin, className }: VideoGridProps) {
  const focus = participants.find((p) => p.id === pinned) ?? (pinned === undefined ? participants.find((p) => p.sharing) : undefined);
  const rest = participants.filter((p) => p !== focus);
  const n = rest.length;
  const cols = focus ? 1 : n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;

  return (
    <div className={cn("grid size-full gap-2", focus ? "grid-cols-1 sm:grid-cols-[1fr_12rem]" : "", className)} style={focus ? undefined : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" }}>
      {focus && <Tile p={focus} big onPin={onPin && (() => onPin(null))} pinned />}
      {focus ? (
        <div className="grid auto-rows-[minmax(5.5rem,1fr)] grid-cols-3 gap-2 sm:grid-cols-1 sm:overflow-y-auto">
          {rest.map((p) => (
            <Tile key={p.id} p={p} onPin={onPin && (() => onPin(p.id))} />
          ))}
        </div>
      ) : (
        rest.map((p) => <Tile key={p.id} p={p} onPin={onPin && (() => onPin(p.id))} />)
      )}
    </div>
  );
}
