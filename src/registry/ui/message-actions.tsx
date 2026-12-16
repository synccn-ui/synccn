"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, RefreshCw, Square, ThumbsDown, ThumbsUp, Volume2 } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { useIsClient } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export interface MessageActionsProps {
  /** The message text, for copy and read aloud. */
  text: string;
  /** Number of versions when the answer has been regenerated. */
  versions?: number;
  /** The version shown, from 0. */
  version?: number;
  onVersionChange?: (version: number) => void;
  onRegenerate?: () => void;
  /** Called with "up", "down" or null when feedback is cleared. */
  onFeedback?: (value: "up" | "down" | null) => void;
  /**
   * Adds a read-aloud button using the browser's speech.
   * @default true
   */
  readAloud?: boolean;
  /** Extra classes for the root element. */
  className?: string;
}

const btn = "grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-3.5";

/**
 * The row of actions under an AI answer: copy, regenerate, flip between versions, thumbs
 * up or down, and read aloud.
 */
export function MessageActions({ text, versions = 1, version = 0, onVersionChange, onRegenerate, onFeedback, readAloud = true, className }: MessageActionsProps) {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const isClient = useIsClient();
  const canSpeak = isClient && "speechSynthesis" in window;
  useEffect(() => () => void (speaking && window.speechSynthesis.cancel()), [speaking]);

  const speak = () => {
    if (speaking) return (window.speechSynthesis.cancel(), setSpeaking(false));
    const u = new SpeechSynthesisUtterance(text);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };
  const feedback = (v: "up" | "down") => {
    const next = vote === v ? null : v;
    setVote(next);
    onFeedback?.(next);
  };
  const tip = (label: string, children: React.ReactNode, onClick: () => void, pressed?: boolean) => (
    <button type="button" title={label} aria-label={label} aria-pressed={pressed} onClick={onClick} className={cn(btn, pressed && "text-foreground")}>
      {children}
    </button>
  );

  return (
    <div role="toolbar" aria-label="Message actions" className={cn("flex items-center gap-0.5", className)}>
      {versions > 1 && (
        <span className="mr-1 flex items-center text-xs tabular-nums text-muted-foreground">
          <button type="button" aria-label="Previous version" disabled={version <= 0} onClick={() => onVersionChange?.(version - 1)} className={cn(btn, "disabled:opacity-30")}>
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {version + 1}/{versions}
          </span>
          <button type="button" aria-label="Next version" disabled={version >= versions - 1} onClick={() => onVersionChange?.(version + 1)} className={cn(btn, "disabled:opacity-30")}>
            <ChevronRight />
          </button>
        </span>
      )}
      {tip(copied ? "Copied" : "Copy", copied ? <Check className="text-success" /> : <Copy />, () => {
        copyText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })}
      {onRegenerate && tip("Regenerate", <RefreshCw />, onRegenerate)}
      {tip("Good answer", <ThumbsUp className={cn(vote === "up" && "fill-current")} />, () => feedback("up"), vote === "up")}
      {tip("Bad answer", <ThumbsDown className={cn(vote === "down" && "fill-current")} />, () => feedback("down"), vote === "down")}
      {readAloud && canSpeak && tip(speaking ? "Stop reading" : "Read aloud", speaking ? <Square className="fill-current" /> : <Volume2 />, speak, speaking)}
    </div>
  );
}
