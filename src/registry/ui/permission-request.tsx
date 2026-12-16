"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { useNow } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface PermissionDuration {
  label: string;
  /** Minutes the grant lasts. Omit for "until revoked". */
  minutes?: number;
}

export interface PermissionRequestProps {
  /** Who is asking. */
  agent: string;
  /** The permission, e.g. "Write to the marketing folder". */
  permission: string;
  /** Exactly what it covers, listed. */
  scope?: string[];
  /** Why it needs it. */
  reason?: React.ReactNode;
  /** @default once, 1 hour, today, always */
  durations?: PermissionDuration[];
  /** Called with the chosen duration when granted. */
  onGrant?: (duration: PermissionDuration) => void;
  onDeny?: () => void;
  /** Called when a grant is revoked or runs out. */
  onRevoke?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

const DEFAULT: PermissionDuration[] = [{ label: "Just this once", minutes: 0 }, { label: "For 1 hour", minutes: 60 }, { label: "For today", minutes: 60 * 12 }, { label: "Until I revoke it" }];

/**
 * An agent asking for one specific permission, with its scope and how long to grant it for.
 * Once granted it folds into a single line with a countdown and a revoke button.
 */
export function PermissionRequest({ agent, permission, scope, reason, durations = DEFAULT, onGrant, onDeny, onRevoke, className }: PermissionRequestProps) {
  const [pick, setPick] = useState(1);
  const [grant, setGrant] = useState<{ d: PermissionDuration; until: number | null } | "denied" | null>(null);
  const now = useNow(1000);

  useEffect(() => {
    if (grant && grant !== "denied" && grant.until && now && now.getTime() >= grant.until) {
      setGrant(null);
      onRevoke?.();
    }
  }, [now, grant]); // eslint-disable-line react-hooks/exhaustive-deps

  if (grant === "denied")
    return (
      <div role="status" className={cn("flex items-center gap-2 rounded-xl border bg-card px-3.5 py-2.5 text-sm text-muted-foreground", className)}>
        <X className="size-4" /> Denied: {permission}
        <button type="button" className="ml-auto text-xs font-medium text-foreground hover:underline" onClick={() => setGrant(null)}>
          Undo
        </button>
      </div>
    );

  if (grant) {
    const left = grant.until && now ? Math.max(0, grant.until - now.getTime()) : null;
    const fmt = left === null ? (grant.d.minutes === 0 ? "for this step" : "until revoked") : left > 3600_000 ? `${Math.ceil(left / 3600_000)}h left` : `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")} left`;
    return (
      <div role="status" className={cn("flex animate-in items-center gap-2.5 rounded-xl border bg-card px-3.5 py-2.5 text-sm", className)}>
        <KeyRound className="size-4 shrink-0 text-success" />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">{agent}</span> can {permission.charAt(0).toLowerCase() + permission.slice(1)}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{fmt}</span>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => (setGrant(null), onRevoke?.())}>
          Revoke
        </Button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`${agent} asks: ${permission}`} className={cn("grid w-full gap-3 rounded-xl border bg-card p-4 shadow-sm", className)}>
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <KeyRound className="size-4" />
        </span>
        <div className="grid gap-0.5">
          <p className="text-xs text-muted-foreground">{agent} is asking to</p>
          <p className="text-sm font-medium">{permission}</p>
          {reason && <p className="text-[13px] text-muted-foreground">{reason}</p>}
        </div>
      </div>
      {scope?.length ? (
        <ul className="grid gap-1 rounded-lg bg-muted/50 p-2.5 text-xs">
          {scope.map((s) => (
            <li key={s} className="flex gap-2">
              <span className="text-muted-foreground">•</span>
              <code className="font-mono">{s}</code>
            </li>
          ))}
        </ul>
      ) : null}
      <div role="radiogroup" aria-label="How long" className="flex flex-wrap gap-1.5">
        {durations.map((d, i) => (
          <button key={d.label} type="button" role="radio" aria-checked={pick === i} onClick={() => setPick(i)} className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors", pick === i ? "border-primary bg-primary/10 font-medium text-primary" : "hover:bg-accent")}>
            {d.label}
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={() => (setGrant("denied"), onDeny?.())}>
          Deny
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const d = durations[pick];
            setGrant({ d, until: d.minutes ? Date.now() + d.minutes * 60_000 : null });
            onGrant?.(d);
          }}
        >
          Allow
        </Button>
      </div>
    </div>
  );
}
