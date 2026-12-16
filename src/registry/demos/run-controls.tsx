"use client";

import { useState } from "react";
import { RunControls } from "@/registry/ui/run-controls";

export default function RunControlsDemo() {
  const [running, setRunning] = useState(true);
  const [queue, setQueue] = useState(["Use the existing Button, not a new one"]);
  const [log, setLog] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <ul className="grid gap-1 text-[13px] text-muted-foreground" aria-live="polite">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <RunControls
        running={running}
        activity="Editing settings/page.tsx"
        elapsed="3:42"
        contextUsed={0.46}
        queue={queue}
        onQueue={(t) => setQueue((q) => [...q, t])}
        onUnqueue={(i) => setQueue((q) => q.filter((_, n) => n !== i))}
        onSteer={(t) => (setLog((l) => [...l, `Interrupted with: ${t}`]), setRunning(true))}
        onStop={() => (setRunning(false), setLog((l) => [...l, "Stopped by you"]))}
        onResume={() => setRunning(true)}
      />
    </div>
  );
}
