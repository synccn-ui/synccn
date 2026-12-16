"use client";

import { useState } from "react";
import { Clock, FileText, GitMerge, Layers, Send } from "lucide-react";
import { SplitButton } from "@/registry/ui/split-button";

export default function SplitButtonDemo() {
  const [last, setLast] = useState("Nothing yet");
  return (
    <div className="grid justify-items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton
          onClick={() => setLast("Merged")}
          items={[
            { label: "Create a merge commit", icon: GitMerge, onSelect: () => setLast("Merge commit") },
            { label: "Squash and merge", icon: Layers, onSelect: () => setLast("Squashed") },
            { label: "Rebase and merge", icon: GitMerge, onSelect: () => setLast("Rebased") },
          ]}
        >
          <GitMerge /> Merge
        </SplitButton>
        <SplitButton
          variant="outline"
          onClick={() => setLast("Sent")}
          items={[
            { label: "Schedule send", icon: Clock, onSelect: () => setLast("Scheduled") },
            { label: "Save as draft", icon: FileText, onSelect: () => setLast("Saved as draft") },
          ]}
        >
          <Send /> Send
        </SplitButton>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Last action: {last}
      </p>
    </div>
  );
}
