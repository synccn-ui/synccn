"use client";

import { useState } from "react";
import { MessageActions } from "@/registry/ui/message-actions";

const ANSWERS = [
  "Use a sticky header with a backdrop blur, and hide it on scroll down so it doesn't take space while reading.",
  "Keep the header static on long docs pages and add a floating table of contents instead. It's less distracting.",
];

export default function MessageActionsDemo() {
  const [v, setV] = useState(1);
  const [n, setN] = useState(2);
  const text = ANSWERS[v % ANSWERS.length];
  return (
    <div className="grid w-full max-w-lg gap-2">
      <p className="text-[15px] leading-relaxed">{text}</p>
      <MessageActions text={text} versions={n} version={v} onVersionChange={setV} onRegenerate={() => (setN((x) => x + 1), setV(n))} className="-ml-1.5" />
    </div>
  );
}
