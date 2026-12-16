"use client";

import { useState } from "react";
import { InlineDiff } from "@/registry/ui/inline-diff";

const BEFORE = "Our new dashboard lets teams to see all of there metrics in one place. It loads very fast and you can customize it a lot, and it works on mobile too.";
const AFTER = "The new dashboard shows every team metric in one place. It loads in under a second, every widget can be customized, and it works on mobile.";

export default function InlineDiffDemo() {
  const [text, setText] = useState(BEFORE);
  return (
    <div className="grid w-full max-w-xl gap-4 pt-6">
      <InlineDiff before={BEFORE} after={AFTER} onChange={setText} />
      <div className="rounded-lg border bg-muted/40 p-3 text-xs">
        <p className="mb-1 font-medium text-muted-foreground">Result</p>
        <p>{text}</p>
      </div>
    </div>
  );
}
