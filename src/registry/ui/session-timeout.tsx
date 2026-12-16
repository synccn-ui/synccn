"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { Dialog } from "@/registry/ui/dialog";

export interface UseIdleOptions {
  /** Milliseconds without activity before the user counts as idle. */
  timeout: number;
  /**
   * When this many milliseconds remain, ordinary activity stops resetting the timer and only
   * reset() does. Use it for a warning the user has to answer.
   * @default 0
   */
  warningTime?: number;
  /**
   * Name shared by tabs of the same app, so activity in one tab keeps the others alive.
   * false keeps each tab on its own.
   * @default "synccn-idle"
   */
  channel?: string | false;
  /** Stops tracking; the timer is reset when tracking resumes. */
  disabled?: boolean;
  /** Called once when the timer runs out. */
  onIdle?: () => void;
}

export interface UseIdleResult {
  /** True once the timer has run out, until reset(). */
  idle: boolean;
  /** True while inside the warning window. */
  warning: boolean;
  /** Milliseconds left before idle. Equals `timeout` while server rendering. */
  remaining: number;
  /** Restarts the timer in this tab and every other tab on the channel. */
  reset: () => void;
  /** Marks the user idle right away, in every tab on the channel (e.g. after signing out). */
  expire: () => void;
}

type Message = { type: "active" | "reset"; at: number } | { type: "expire" };

const ACTIVITY = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/**
 * Tracks pointer, keyboard, scroll and tab-visibility activity, shared across tabs with
 * BroadcastChannel (or storage events as a fallback), and counts down to idle.
 */
export function useIdle({ timeout, warningTime = 0, channel = "synccn-idle", disabled = false, onIdle }: UseIdleOptions): UseIdleResult {
  const [remaining, setRemaining] = useState(timeout);
  const [idle, setIdle] = useState(false);
  const last = useRef(0);
  const idleRef = useRef(false);
  const sent = useRef(0);
  const post = useRef<(m: Message) => void>(() => {});
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;
  const opts = useRef({ timeout, warningTime });
  opts.current = { timeout, warningTime };

  const tick = useCallback(() => {
    if (!last.current || idleRef.current) return;
    const left = Math.max(0, last.current + opts.current.timeout - Date.now());
    setRemaining(left);
    if (left === 0) {
      idleRef.current = true;
      setIdle(true);
      onIdleRef.current?.();
    }
  }, []);

  const touch = useCallback(
    (at: number) => {
      last.current = Math.max(last.current, at);
      idleRef.current = false;
      setIdle(false);
      tick();
    },
    [tick]
  );

  const reset = useCallback(() => {
    const at = Date.now();
    last.current = at;
    touch(at);
    post.current({ type: "reset", at });
  }, [touch]);

  const expire = useCallback(() => {
    last.current = 1;
    tick();
    post.current({ type: "expire" });
  }, [tick]);

  useEffect(() => {
    if (disabled) return;
    const inWarning = () => last.current + opts.current.timeout - Date.now() <= opts.current.warningTime;
    const receive = (m: Message) => {
      if (m.type === "expire") {
        last.current = 1;
        return tick();
      }
      if (m.type === "reset") {
        last.current = m.at;
        return touch(m.at);
      }
      if (!idleRef.current && !inWarning()) touch(m.at);
    };

    let bc: BroadcastChannel | null = null;
    const key = channel ? `${channel}:activity` : "";
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || !e.newValue) return;
      try {
        receive(JSON.parse(e.newValue) as Message);
      } catch {
        /* ignore malformed values */
      }
    };
    if (channel) {
      if (typeof BroadcastChannel !== "undefined") {
        bc = new BroadcastChannel(channel);
        bc.onmessage = (e: MessageEvent<Message>) => receive(e.data);
        post.current = (m) => bc?.postMessage(m);
      } else {
        window.addEventListener("storage", onStorage);
        post.current = (m) => {
          try {
            localStorage.setItem(key, JSON.stringify({ ...m, n: Math.random() }));
          } catch {
            /* storage can be unavailable in private modes */
          }
        };
      }
    }

    const onActivity = () => {
      if (idleRef.current || inWarning()) return;
      const at = Date.now();
      last.current = at;
      // Throttle re-renders and messages to roughly once a second.
      if (at - sent.current < 1000) return;
      sent.current = at;
      touch(at);
      post.current({ type: "active", at });
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      tick();
      onActivity();
    };

    last.current = Date.now();
    idleRef.current = false;
    setIdle(false);
    tick();
    ACTIVITY.forEach((t) => window.addEventListener(t, onActivity, { passive: true }));
    document.addEventListener("scroll", onActivity, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(tick, 250);
    return () => {
      clearInterval(timer);
      ACTIVITY.forEach((t) => window.removeEventListener(t, onActivity));
      document.removeEventListener("scroll", onActivity, { capture: true });
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onStorage);
      bc?.close();
      post.current = () => {};
    };
  }, [channel, disabled, tick, touch]);

  return { idle, warning: !idle && remaining <= warningTime && !disabled, remaining, reset, expire };
}

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const spoken = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  if (s >= 60) {
    const m = Math.round(s / 60);
    return `${m} minute${m === 1 ? "" : "s"}`;
  }
  return `${s} second${s === 1 ? "" : "s"}`;
};

export interface SessionTimeoutProps {
  /** Milliseconds without activity before the session ends. */
  timeout: number;
  /**
   * How many milliseconds before the end the warning appears.
   * @default 60000
   */
  warningTime?: number;
  /** Called when the session runs out, or when the user picks Sign out. Sign them out here. */
  onTimeout: () => void;
  /** Called when the user stays signed in. A promise (e.g. a token refresh) shows a spinner; a rejection shows its message. */
  onExtend?: () => unknown;
  /**
   * Name shared by tabs of the same app so activity and choices sync between them. false keeps tabs separate.
   * @default "synccn-session"
   */
  channel?: string | false;
  /** Turns tracking off, e.g. while signed out. */
  disabled?: boolean;
  /**
   * Dialog heading.
   * @default "Are you still there?"
   */
  title?: string;
}

/**
 * Warns before an idle session expires, with a live countdown and a choice to stay signed in
 * or sign out. Activity in any tab of the app keeps the session alive. Also exports useIdle().
 */
export function SessionTimeout({
  timeout,
  warningTime = 60000,
  onTimeout,
  onExtend,
  channel = "synccn-session",
  disabled = false,
  title = "Are you still there?",
}: SessionTimeoutProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { warning, remaining, reset, expire } = useIdle({ timeout, warningTime, channel, disabled, onIdle: onTimeout });
  const [announce, setAnnounce] = useState("");
  const step = useRef<number | null>(null);

  useEffect(() => {
    if (!warning) {
      step.current = null;
      setError("");
      return;
    }
    const s = Math.ceil(remaining / 1000);
    // Announce when the warning opens, then at 30 and 10 seconds, rather than every tick.
    const marks = [30, 10].filter((m) => m < Math.ceil(warningTime / 1000));
    const hit = step.current === null ? s : marks.find((m) => s <= m && (step.current ?? Infinity) > m);
    if (hit !== undefined) {
      step.current = s;
      setAnnounce(`You'll be signed out in ${spoken(remaining)}.`);
    }
  }, [warning, remaining, warningTime]);

  const extend = async () => {
    if (busy) return;
    setError("");
    if (onExtend) {
      setBusy(true);
      try {
        await onExtend();
      } catch (err) {
        setBusy(false);
        setError((err as Error)?.message || "Couldn't keep you signed in. Try again.");
        return;
      }
      setBusy(false);
    }
    reset();
  };

  return (
    <>
      <span role="status" aria-live="polite" className="sr-only">
        {warning ? announce : ""}
      </span>
      <Dialog open={warning} onOpenChange={(o) => !o && extend()} title={title} size="sm">
        <div className="grid gap-4">
          <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
              <Clock className="size-5" aria-hidden />
            </span>
            <p className="text-sm text-muted-foreground">
              You'll be signed out in{" "}
              <span role="timer" className="font-mono text-base font-semibold tabular-nums text-foreground">
                {clock(remaining)}
              </span>
              <span className="block">for your security, because you've been inactive.</span>
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                expire();
              }}
            >
              Sign out
            </Button>
            <Button loading={busy} onClick={extend} data-autofocus>
              Stay signed in
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
