"use client";

import { useState } from "react";
import { ShareSheet, type ShareTarget } from "@/registry/ui/share-sheet";

const post = {
  url: "https://example.com/blog/shipping-streaming-ui",
  title: "Shipping streaming UI without the jank",
  text: "How we render AI answers token by token while keeping layout stable.",
};

export default function ShareSheetDemo() {
  const [last, setLast] = useState<ShareTarget | null>(null);
  return (
    <article className="grid w-full max-w-md gap-4 rounded-xl border bg-card p-5">
      <div className="grid gap-1.5">
        <p className="text-xs font-medium text-muted-foreground">Engineering · 6 min read</p>
        <h3 className="text-lg font-semibold leading-snug tracking-tight">{post.title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{post.text}</p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {last ? `Shared via ${last}` : "Dec 15, 2026"}
        </p>
        {/* native={false} keeps the panel visible in the docs, even on phones that have a share sheet. */}
        <ShareSheet url={post.url} title={post.title} text={post.text} native={false} onShare={setLast} />
      </div>
    </article>
  );
}
