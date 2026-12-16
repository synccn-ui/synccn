"use client";

import { AlertCircle, Check, CloudOff, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type SaveState = "idle" | "unsaved" | "saving" | "saved" | "error" | "offline";

export interface SaveStatusProps {
  state: SaveState;
  /** When it last saved, already formatted, e.g. "2 minutes ago". */
  savedAt?: string;
  /** Shows a Retry button in the error state. */
  onRetry?: () => void;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * The small "Saving… / Saved" indicator for autosaving editors and forms, with unsaved,
 * offline and error states, so people trust their work is safe.
 */
export function SaveStatus({ state, savedAt, onRetry, className }: SaveStatusProps) {
  if (state === "idle") return null;
  const map = {
    unsaved: { icon: <span className="size-2 rounded-full bg-warning" />, text: "Unsaved changes", tone: "text-muted-foreground" },
    saving: { icon: <Loader2 className="size-3.5 animate-spin" />, text: "Saving…", tone: "text-muted-foreground" },
    saved: { icon: <Check className="size-3.5 text-success" />, text: savedAt ? `Saved ${savedAt}` : "Saved", tone: "text-muted-foreground" },
    error: { icon: <AlertCircle className="size-3.5" />, text: "Couldn't save", tone: "text-destructive" },
    offline: { icon: <CloudOff className="size-3.5" />, text: "Offline. Changes will save when you reconnect", tone: "text-amber-700 dark:text-warning" },
  }[state];
  return (
    <span role="status" aria-live="polite" className={cn("inline-flex items-center gap-1.5 text-xs", map.tone, className)}>
      <span key={state} className="grid size-3.5 animate-in place-items-center">
        {map.icon}
      </span>
      {map.text}
      {state === "error" && onRetry && (
        <button type="button" onClick={onRetry} className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-foreground hover:bg-accent">
          <RotateCcw className="size-3" /> Retry
        </button>
      )}
    </span>
  );
}
