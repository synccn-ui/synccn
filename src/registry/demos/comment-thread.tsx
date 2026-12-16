"use client";

import { useState } from "react";
import { CommentThread, type Comment } from "@/registry/ui/comment-thread";

const START: Comment[] = [
  {
    id: "1",
    author: "synccn",
    time: "2h ago",
    body: "Should the empty state link to the import guide, or open the import dialog directly?",
    likes: 2,
    replies: [{ id: "1a", author: "You", time: "1h ago", body: "Open the dialog. Fewer clicks, and the guide is linked from inside it anyway.", likes: 1, liked: true }],
  },
  { id: "2", author: "synccn", time: "40m ago", body: "Updated the copy on the button to “Import data”. Ready for another look.", likes: 0 },
];

const update = (cs: Comment[], id: string, fn: (c: Comment) => Comment): Comment[] => cs.map((c) => (c.id === id ? fn(c) : { ...c, replies: c.replies && update(c.replies, id, fn) }));

export default function CommentThreadDemo() {
  const [comments, setComments] = useState(START);
  const [resolved, setResolved] = useState(false);
  if (resolved)
    return (
      <button type="button" onClick={() => setResolved(false)} className="rounded-xl border px-4 py-3 text-sm text-muted-foreground hover:bg-accent">
        Thread resolved. Click to reopen.
      </button>
    );
  return (
    <CommentThread
      className="max-w-xl rounded-2xl border bg-card p-5"
      comments={comments}
      onResolve={() => setResolved(true)}
      onLike={(id) => setComments((cs) => update(cs, id, (c) => ({ ...c, liked: !c.liked, likes: (c.likes ?? 0) + (c.liked ? -1 : 1) })))}
      onReply={(parent, text) => {
        const reply: Comment = { id: crypto.randomUUID(), author: "You", time: "Just now", body: text };
        setComments((cs) => (parent ? update(cs, parent, (c) => ({ ...c, replies: [...(c.replies ?? []), reply] })) : [...cs, reply]));
      }}
    />
  );
}
