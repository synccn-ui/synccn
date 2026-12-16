"use client";

import { useMemo, useState } from "react";
import { BlockEditor, blocksToMarkdown, type Block } from "@/registry/ui/block-editor";
import { cn } from "@/lib/utils";

const initial: Block[] = [
  { id: "1", type: "heading1", text: "Offline mode for the mobile app" },
  { id: "2", type: "callout", text: "Status: in review. Target release is 4.2 in the second week of January." },
  { id: "3", type: "heading2", text: "Problem" },
  { id: "4", type: "paragraph", text: "Field teams lose signal on site and can't log inspections. Today the app shows a spinner and drops the form, so people take notes on paper and re-type them later." },
  { id: "5", type: "quote", text: "Half my crew works in basements. If it doesn't save without a connection, it doesn't save." },
  { id: "6", type: "heading2", text: "Goals" },
  { id: "7", type: "numbered", text: "Every form can be filled in and submitted with no connection" },
  { id: "8", type: "numbered", text: "Queued submissions sync in the background within 30 seconds of reconnecting" },
  { id: "9", type: "numbered", text: "Conflicts are rare and always visible, never silent" },
  { id: "10", type: "divider", text: "" },
  { id: "11", type: "heading3", text: "Launch checklist" },
  { id: "12", type: "todo", text: "Persist drafts to IndexedDB", checked: true },
  { id: "13", type: "todo", text: "Sync queue with retry and backoff", checked: true },
  { id: "14", type: "todo", text: "Conflict banner on the inspection screen", checked: false },
  { id: "15", type: "todo", text: "Beta with two field teams", checked: false },
  { id: "16", type: "code", text: "await queue.push({ form: \"inspection\", payload, createdAt: Date.now() });" },
  { id: "17", type: "paragraph", text: "" },
];

export default function BlockEditorDemo() {
  const [blocks, setBlocks] = useState(initial);
  const [view, setView] = useState<"editor" | "markdown">("editor");
  const markdown = useMemo(() => blocksToMarkdown(blocks), [blocks]);

  return (
    <div className="grid w-full max-w-2xl gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {blocks.length} blocks · {blocks.filter((b) => b.type === "todo" && b.checked).length}/{blocks.filter((b) => b.type === "todo").length} tasks done
        </p>
        <div role="group" aria-label="View" className="flex rounded-lg border bg-muted/50 p-0.5 text-xs">
          {(["editor", "markdown"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium capitalize text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === v && "bg-background text-foreground shadow-xs"
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      {view === "editor" ? (
        <BlockEditor value={blocks} onChange={setBlocks} aria-label="Product spec" />
      ) : (
        <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded-2xl border bg-muted/40 p-5 font-mono text-xs leading-relaxed">{markdown}</pre>
      )}
    </div>
  );
}
