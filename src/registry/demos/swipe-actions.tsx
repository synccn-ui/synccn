"use client";

import { useState } from "react";
import { Archive, Clock, MailOpen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SwipeActions, SwipeActionsGroup } from "@/registry/ui/swipe-actions";

const MAIL = [
  { id: "1", from: "Ana Ruiz", subject: "Design review moved to Thursday", preview: "Heads up, we pushed the review so Leo can join…", time: "9:41" },
  { id: "2", from: "Stripe", subject: "Your November invoice is ready", preview: "Invoice #4821 for $49.00 is now available…", time: "8:12" },
  { id: "3", from: "Leo Martin", subject: "Re: onboarding copy", preview: "I tightened the second step, see what you think…", time: "Yesterday" },
  { id: "4", from: "GitHub", subject: "[synccn] PR #212 was merged", preview: "feat: add bottom sheet with snap points…", time: "Yesterday" },
  { id: "5", from: "Mia Chen", subject: "Lunch on Friday?", preview: "There's a new ramen place on Valencia…", time: "Mon" },
];

export default function SwipeActionsDemo() {
  const [items, setItems] = useState(MAIL);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [read, setRead] = useState<string[]>(["4"]);
  const [log, setLog] = useState("Swipe a row, or focus it and use the arrow keys.");

  const remove = (id: string, verb: string) => {
    setLeaving((l) => [...l, id]);
    setLog(`${verb} “${items.find((m) => m.id === id)?.subject}”`);
    setTimeout(() => {
      setItems((list) => list.filter((m) => m.id !== id));
      setLeaving((l) => l.filter((x) => x !== id));
    }, 220);
  };

  return (
    <div className="grid w-full max-w-md gap-2">
      <SwipeActionsGroup className="divide-y overflow-hidden rounded-2xl border bg-background">
        {items.map((m) => (
          <div
            key={m.id}
            className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out", leaving.includes(m.id) ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}
          >
            <div className="min-h-0 overflow-hidden">
              <SwipeActions
                fullSwipe
                rightActions={[
                  { label: "Archive", icon: Archive, tone: "success", onAction: () => remove(m.id, "Archived") },
                  { label: "Snooze", icon: Clock, tone: "warning", onAction: () => setLog(`Snoozed “${m.subject}” until tomorrow`) },
                  { label: "Delete", icon: Trash2, tone: "destructive", onAction: () => remove(m.id, "Deleted") },
                ]}
                leftActions={[
                  {
                    label: read.includes(m.id) ? "Mark unread" : "Mark read",
                    icon: MailOpen,
                    tone: "primary",
                    onAction: () => setRead((r) => (r.includes(m.id) ? r.filter((x) => x !== m.id) : [...r, m.id])),
                  },
                ]}
              >
                <div className="flex items-start gap-3 py-3 pl-4">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", read.includes(m.id) ? "bg-transparent" : "bg-primary")} aria-label={read.includes(m.id) ? undefined : "Unread"} />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={cn("truncate text-sm", !read.includes(m.id) && "font-semibold")}>{m.from}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{m.time}</span>
                    </div>
                    <span className="truncate text-sm">{m.subject}</span>
                    <span className="truncate text-xs text-muted-foreground">{m.preview}</span>
                  </div>
                </div>
              </SwipeActions>
            </div>
          </div>
        ))}
        {!items.length && (
          <div className="grid place-items-center gap-2 p-8 text-sm text-muted-foreground">
            Inbox zero.
            <button type="button" onClick={() => setItems(MAIL)} className="rounded-lg border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              Restore
            </button>
          </div>
        )}
      </SwipeActionsGroup>
      <p aria-live="polite" className="text-center text-xs text-muted-foreground">
        {log}
      </p>
    </div>
  );
}
