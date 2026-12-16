"use client";

import { useState } from "react";
import { Copy, MessageSquare, Quote, Sparkles } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { SelectionToolbar } from "@/registry/ui/selection-toolbar";

export default function SelectionToolbarDemo() {
  const [log, setLog] = useState("Select some text above");
  return (
    <div className="grid w-full max-w-xl gap-4 pt-10">
      <SelectionToolbar
        className="rounded-2xl border bg-card p-5"
        actions={[
          { label: "Ask AI", icon: Sparkles, onSelect: (t) => setLog(`Ask AI about: “${t}”`) },
          { label: "Comment", icon: MessageSquare, onSelect: (t) => setLog(`Comment on: “${t}”`) },
          { label: "Quote", icon: Quote, onSelect: (t) => setLog(`> ${t}`) },
          { label: "Copy", icon: Copy, onSelect: (t) => (copyText(t), setLog("Copied")) },
        ]}
      >
        <p className="text-[15px] leading-relaxed">
          Components are copied into your project as source files, so you can read and change every line. When synccn ships a fix, <strong>synccn update</strong> shows you the diff and merges it with your edits instead of
          overwriting them.
        </p>
      </SelectionToolbar>
      <p className="line-clamp-2 text-center text-[13px] text-muted-foreground" aria-live="polite">
        {log}
      </p>
    </div>
  );
}
