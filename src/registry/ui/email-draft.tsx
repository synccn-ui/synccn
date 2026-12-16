"use client";

import { useState } from "react";
import { Loader2, Send, Sparkles, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export interface EmailDraftValue {
  to: string;
  subject: string;
  body: string;
}

export interface EmailDraftProps {
  /** The draft, one version per tone. The first tone is shown first. */
  drafts: Record<string, EmailDraftValue>;
  /** Called with the final email when Send is pressed. A promise shows a spinner. */
  onSend: (email: EmailDraftValue) => void | Promise<void>;
  onDiscard?: () => void;
  /** Who wrote it. @default "Assistant" */
  author?: string;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * An email an agent wrote for you to check before it goes out: switch between tones, edit
 * anything, then send or discard. Nothing is sent without a click.
 */
export function EmailDraft({ drafts, onSend, onDiscard, author = "Assistant", className }: EmailDraftProps) {
  const tones = Object.keys(drafts);
  const [tone, setTone] = useState(tones[0]);
  const [edits, setEdits] = useState<Record<string, EmailDraftValue>>({});
  const [state, setState] = useState<"draft" | "sending" | "sent" | "discarded">("draft");
  const email = edits[tone] ?? drafts[tone];
  const set = (k: keyof EmailDraftValue, v: string) => setEdits((e) => ({ ...e, [tone]: { ...email, [k]: v } }));

  if (state === "sent" || state === "discarded")
    return (
      <div role="status" className={cn("rounded-xl border bg-card px-4 py-3 text-sm", className)}>
        {state === "sent" ? (
          <>
            Sent to <span className="font-medium">{email.to}</span>
          </>
        ) : (
          <span className="text-muted-foreground">Draft discarded</span>
        )}
      </div>
    );

  const field = "min-w-0 flex-1 bg-transparent text-sm outline-none";
  return (
    <div className={cn("grid w-full overflow-hidden rounded-xl border bg-card shadow-sm", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-2">
        <Sparkles className="size-3.5 text-primary" />
        <span className="text-xs text-muted-foreground">Drafted by {author}</span>
        {tones.length > 1 && (
          <div role="radiogroup" aria-label="Tone" className="ml-auto flex gap-0.5 rounded-lg bg-muted p-0.5">
            {tones.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={tone === t} onClick={() => setTone(t)} className={cn("h-6 rounded-md px-2 text-xs capitalize transition-colors", tone === t ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
      <label className="flex items-center gap-3 border-b px-4 py-2">
        <span className="w-14 text-xs text-muted-foreground">To</span>
        <input value={email.to} onChange={(e) => set("to", e.target.value)} className={field} />
      </label>
      <label className="flex items-center gap-3 border-b px-4 py-2">
        <span className="w-14 text-xs text-muted-foreground">Subject</span>
        <input value={email.subject} onChange={(e) => set("subject", e.target.value)} className={cn(field, "font-medium")} />
      </label>
      <textarea key={tone} value={email.body} onChange={(e) => set("body", e.target.value)} aria-label="Message" rows={8} className="animate-in resize-y bg-transparent px-4 py-3 text-sm leading-relaxed outline-none" />
      <div className="flex items-center gap-2 border-t px-4 py-2.5">
        <Button size="sm" variant="ghost" className="mr-auto text-muted-foreground" onClick={() => (setState("discarded"), onDiscard?.())} disabled={state === "sending"}>
          <Trash2 /> Discard
        </Button>
        <Button
          size="sm"
          disabled={state === "sending" || !email.to.trim()}
          onClick={async () => {
            setState("sending");
            try {
              await onSend(email);
              setState("sent");
            } catch {
              setState("draft");
            }
          }}
        >
          {state === "sending" ? <Loader2 className="animate-spin" /> : <Send />} Send
        </Button>
      </div>
    </div>
  );
}
