"use client";

import { useState } from "react";
import { StickyNote } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { FloatingPanel } from "@/registry/ui/floating-panel";
import { Textarea } from "@/registry/ui/textarea";

export default function FloatingPanelDemo() {
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  return (
    <div className="grid w-full max-w-md justify-items-center gap-4 pb-40">
      <FloatingPanel
        title="New note"
        trigger={
          <>
            <StickyNote /> Add note
          </>
        }
      >
        {(close) => (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) setNotes((n) => [draft.trim(), ...n]);
              setDraft("");
              close();
            }}
          >
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="Write a note…" aria-label="Note" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" data-close onClick={close}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save
              </Button>
            </div>
          </form>
        )}
      </FloatingPanel>
      <ul className="grid w-full gap-1.5 text-sm">
        {notes.map((n, i) => (
          <li key={i} className="animate-in rounded-lg border bg-card px-3 py-2">
            {n}
          </li>
        ))}
      </ul>
    </div>
  );
}
