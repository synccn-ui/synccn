"use client";

import type * as React from "react";
import { useEffect, useId, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { Dialog } from "@/registry/ui/dialog";

export interface DangerConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** e.g. "Delete project". Also the confirm button's label. */
  title: string;
  /** What happens, in plain words. */
  description?: React.ReactNode;
  /** What the person has to type, usually the resource's name. */
  confirmText: string;
  /** Runs when confirmed. A promise shows a spinner until it settles; a rejection shows its message. */
  onConfirm: () => void | Promise<void>;
  /** Things that will be lost, listed in the dialog. */
  consequences?: React.ReactNode[];
}

/**
 * The GitHub-style "type the name to confirm" dialog for actions that can't be undone, like
 * deleting a project or transferring ownership. The button only works once the text matches.
 */
export function DangerConfirm({ open, onOpenChange, title, description, confirmText, onConfirm, consequences }: DangerConfirmProps) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();
  useEffect(() => {
    if (open) {
      setTyped("");
      setError("");
      setBusy(false);
    }
  }, [open]);
  const ok = typed === confirmText;

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (err) {
      setError((err as Error)?.message || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)} title={title} size="sm">
      <form onSubmit={confirm} className="grid gap-4">
        <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="grid gap-1.5">
            <p>{description ?? "This can't be undone."}</p>
            {consequences?.length ? (
              <ul className="grid list-disc gap-0.5 pl-4 text-muted-foreground">
                {consequences.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
        <label htmlFor={id} className="grid gap-1.5 text-sm">
          <span>
            Type <span className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] font-medium">{confirmText}</span> to confirm
          </span>
          <input
            id={id}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={busy}
            onPaste={(e) => e.preventDefault()}
            className={cn("h-10 rounded-lg border bg-background px-3 font-mono text-sm outline-none focus-visible:ring-3 focus-visible:ring-destructive/25", ok && "border-destructive")}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" disabled={!ok || busy}>
            {busy && <Loader2 className="animate-spin" />}
            {title}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
