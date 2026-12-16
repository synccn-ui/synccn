"use client";

import { useEffect, useRef, useState } from "react";
import { SaveStatus, type SaveState } from "@/registry/ui/save-status";
import { Textarea } from "@/registry/ui/textarea";

export default function SaveStatusDemo() {
  const [text, setText] = useState("Meeting notes\n\n- Ship the agent components\n- ");
  const [state, setState] = useState<SaveState>("saved");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const count = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = () => {
    setState("saving");
    timer.current = setTimeout(() => {
      count.current++;
      // Every fourth save fails, to show the error state.
      setState(count.current % 4 === 0 ? "error" : "saved");
    }, 700);
  };
  return (
    <div className="grid w-full max-w-md gap-2 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Notes</p>
        <SaveStatus state={state} savedAt="just now" onRetry={save} />
      </div>
      <Textarea
        rows={6}
        value={text}
        aria-label="Notes"
        onChange={(e) => {
          setText(e.target.value);
          setState("unsaved");
          clearTimeout(timer.current);
          timer.current = setTimeout(save, 800);
        }}
      />
      <p className="text-xs text-muted-foreground">Type to see it save automatically.</p>
    </div>
  );
}
