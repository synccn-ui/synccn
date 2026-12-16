"use client";

import type * as React from "react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFocusTrap, useIsClient, useLockScroll } from "@/lib/hooks";
import { Button } from "@/registry/ui/button";

export interface ConfirmOptions {
  /** Heading, also used as the accessible name. */
  title: string;
  /** Supporting text under the title. */
  description?: React.ReactNode;
  /**
   * Text on the confirm button.
   * @default "Continue"
   */
  confirmLabel?: string;
  /**
   * Text on the cancel button.
   * @default "Cancel"
   */
  cancelLabel?: string;
  /** Red confirm button and a warning icon. */
  destructive?: boolean;
  /** Phrase the user must type before the confirm button unlocks. */
  typeToConfirm?: string;
  /**
   * Runs on confirm. While its promise is pending the dialog stays open with a spinner;
   * if it throws, the error message shows and the dialog stays open so the user can retry.
   */
  onConfirm?: () => unknown;
}

interface Request {
  id: number;
  options: ConfirmOptions;
  resolve: (ok: boolean) => void;
  leaving?: boolean;
}

/* Global queue so `confirm()` can be awaited from anywhere. Only the first mounted host renders it. */
let queue: Request[] = [];
let hosts: number[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const EMPTY_QUEUE: Request[] = [];
const EMPTY_HOSTS: number[] = [];

function settle(id: number, ok: boolean) {
  const req = queue.find((r) => r.id === id);
  if (!req || req.leaving) return;
  req.resolve(ok);
  queue = queue.map((r) => (r.id === id ? { ...r, leaving: true } : r));
  emit();
  setTimeout(() => {
    queue = queue.filter((r) => r.id !== id);
    emit();
  }, 150);
}

/**
 * Asks the user to confirm and resolves true or false. Calls made while one is open wait
 * their turn. Needs a mounted <ConfirmHost />; on the server it resolves false.
 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    queue = [...queue, { id: ++seq, options, resolve }];
    emit();
  });
}

/** Returns the same `confirm` function, for code that prefers a hook. */
export function useConfirm(): typeof confirm {
  return confirm;
}

function ConfirmPanel({ req, defaults }: { req: Request; defaults?: Partial<ConfirmOptions> }) {
  const o = { ...defaults, ...req.options };
  const { title, description, confirmLabel = "Continue", cancelLabel = "Cancel", destructive = false, typeToConfirm, onConfirm } = o;
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const closing = !!req.leaving;
  useFocusTrap(panel, !closing);
  useEffect(() => {
    if (closing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        e.preventDefault();
        settle(req.id, false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closing, busy, req.id]);

  const locked = !!typeToConfirm && typed !== typeToConfirm;
  const run = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (locked || busy || closing) return;
    setError("");
    if (onConfirm) {
      setBusy(true);
      try {
        await onConfirm();
      } catch (err) {
        setBusy(false);
        setError((err as Error)?.message || "Something went wrong. Try again.");
        return;
      }
      setBusy(false);
    }
    settle(req.id, true);
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center p-4">
      <div
        className={cn("absolute inset-0 bg-black/55 backdrop-blur-[2px]", closing ? "opacity-0 transition-opacity" : "animate-fade")}
        aria-hidden
      />
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={description ? `${id}-d` : undefined}
        tabIndex={-1}
        className={cn(
          "relative w-full max-w-md rounded-2xl border bg-background p-6 text-foreground shadow-2xl outline-none",
          closing ? "animate-out" : "animate-in"
        )}
      >
        <form onSubmit={run}>
          <div className="flex gap-4">
            {destructive && (
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive">
                <TriangleAlert className="size-5" aria-hidden />
              </span>
            )}
            <div className="grid min-w-0 gap-1.5">
              <h2 id={`${id}-t`} className="text-lg font-semibold tracking-tight">
                {title}
              </h2>
              {description && (
                <div id={`${id}-d`} className="text-sm text-muted-foreground">
                  {description}
                </div>
              )}
            </div>
          </div>
          {typeToConfirm && (
            <label className="mt-5 grid gap-2 text-sm">
              <span>
                Type <span className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-[13px]">{typeToConfirm}</span> to confirm.
              </span>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={busy}
                data-autofocus
                className="h-9 rounded-md border border-input bg-background px-3 font-mono text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 sm:text-sm"
              />
            </label>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" disabled={busy} onClick={() => settle(req.id, false)} data-autofocus={!typeToConfirm || undefined}>
              {cancelLabel}
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={locked} loading={busy}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export interface ConfirmHostProps {
  /** Options applied to every confirmation unless the call overrides them, e.g. a shared cancelLabel. */
  defaults?: Partial<ConfirmOptions>;
}

/**
 * Renders the dialogs opened by `confirm()`. Mount once near the root of your app; extra
 * hosts stay idle until the first one unmounts.
 */
export function ConfirmHost({ defaults }: ConfirmHostProps) {
  const isClient = useIsClient();
  const [hostId] = useState(() => ++seq);
  const list = useSyncExternalStore(subscribe, () => queue, () => EMPTY_QUEUE);
  const active = useSyncExternalStore(subscribe, () => hosts, () => EMPTY_HOSTS)[0] === hostId;
  useEffect(() => {
    hosts = [...hosts, hostId];
    emit();
    return () => {
      hosts = hosts.filter((h) => h !== hostId);
      emit();
    };
  }, [hostId]);
  const req = active ? list[0] : undefined;
  useLockScroll(!!req && !req.leaving);
  if (!isClient || !req) return null;
  return createPortal(<ConfirmPanel key={req.id} req={req} defaults={defaults} />, document.body);
}
