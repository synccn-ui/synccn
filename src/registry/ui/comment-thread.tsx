"use client";

import type * as React from "react";
import { useState } from "react";
import { Check, CornerDownRight, Heart, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/registry/ui/avatar";
import { Button } from "@/registry/ui/button";

export interface Comment {
  id: string;
  author: string;
  avatar?: string;
  /** When it was posted, already formatted, e.g. "2h ago". */
  time: string;
  body: React.ReactNode;
  likes?: number;
  liked?: boolean;
  replies?: Comment[];
}

export interface CommentThreadProps {
  comments: Comment[];
  /** Called to post a reply. parentId is null for a new top-level comment. */
  onReply?: (parentId: string | null, text: string) => void;
  /** Called when a like is toggled. */
  onLike?: (id: string) => void;
  /** Shows a "Resolve" button for the whole thread. */
  onResolve?: () => void;
  /** Name shown on the composer's avatar. */
  currentUser?: string;
  /** Extra classes for the root element. */
  className?: string;
}

function Composer({ placeholder, onSubmit, onCancel, autoFocus, user }: { placeholder: string; onSubmit: (t: string) => void; onCancel?: () => void; autoFocus?: boolean; user?: string }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText("");
  };
  return (
    <div className="flex gap-2.5">
      <Avatar name={user} size="sm" />
      <div className="grid flex-1 gap-2 rounded-xl border bg-background p-2 focus-within:ring-3 focus-within:ring-ring/20">
        <textarea
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
            if (e.key === "Escape") onCancel?.();
          }}
          rows={text.split("\n").length > 2 ? 4 : 2}
          placeholder={placeholder}
          aria-label={placeholder}
          className="resize-none bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-end gap-1.5">
          <span className="mr-auto hidden px-1 text-[11px] text-muted-foreground sm:inline">⌘ Enter to send</span>
          {onCancel && (
            <Button size="sm" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button size="sm" onClick={send} disabled={!text.trim()}>
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * A comment thread with replies, likes and inline reply boxes, for docs, design reviews and
 * task discussions. You own the data; it calls you back to reply and like.
 */
export function CommentThread({ comments, onReply, onLike, onResolve, currentUser = "You", className }: CommentThreadProps) {
  const [replying, setReplying] = useState<string | null>(null);

  const render = (c: Comment, depth: number): React.ReactNode => (
    <li key={c.id} className="grid gap-3">
      <article className="flex gap-2.5">
        <Avatar name={c.author} src={c.avatar} size="sm" />
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="flex items-baseline gap-2 text-sm">
            <span className="font-medium">{c.author}</span>
            <span className="text-xs text-muted-foreground">{c.time}</span>
          </p>
          <div className="text-sm leading-relaxed">{c.body}</div>
          <div className="-ml-2 flex items-center gap-0.5">
            <button type="button" onClick={() => onLike?.(c.id)} aria-pressed={!!c.liked} aria-label={`Like, ${c.likes ?? 0}`} className={cn("inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs transition-colors hover:bg-accent", c.liked ? "text-destructive" : "text-muted-foreground")}>
              <Heart className={cn("size-3.5", c.liked && "fill-current")} />
              {c.likes ? <span className="tabular-nums">{c.likes}</span> : null}
            </button>
            {onReply && depth < 2 && (
              <button type="button" onClick={() => setReplying(replying === c.id ? null : c.id)} className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                <CornerDownRight className="size-3.5" />
                Reply
              </button>
            )}
          </div>
        </div>
      </article>
      {(c.replies?.length || replying === c.id) && (
        <ul className="ml-4 grid gap-3 border-l pl-5">
          {c.replies?.map((r) => render(r, depth + 1))}
          {replying === c.id && (
            <li className="animate-in">
              <Composer
                autoFocus
                user={currentUser}
                placeholder={`Reply to ${c.author}`}
                onCancel={() => setReplying(null)}
                onSubmit={(t) => {
                  onReply?.(c.id, t);
                  setReplying(null);
                }}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  );

  const count = (cs: Comment[]): number => cs.reduce((a, c) => a + 1 + count(c.replies ?? []), 0);
  return (
    <section className={cn("grid w-full gap-4", className)} aria-label="Comments">
      <header className="flex items-center gap-2">
        <MessageSquare className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">{count(comments)} comments</h3>
        {onResolve && (
          <Button size="sm" variant="outline" className="ml-auto" onClick={onResolve}>
            <Check /> Resolve
          </Button>
        )}
      </header>
      <ul className="grid gap-5">{comments.map((c) => render(c, 0))}</ul>
      {onReply && <Composer user={currentUser} placeholder="Add a comment" onSubmit={(t) => onReply(null, t)} />}
    </section>
  );
}
