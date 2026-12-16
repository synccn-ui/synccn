"use client";

import { useRef, useState } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { Attachments, type Attachment } from "@/registry/ui/attachments";

const shot = (h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="oklch(0.75 0.13 ${h})"/><stop offset="1" stop-color="oklch(0.4 0.12 ${h + 60})"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/></svg>`)}`;

const START: Attachment[] = [
  { id: "1", name: "dashboard.png", size: 482_000, type: "image/png", preview: shot(250) },
  { id: "2", name: "q3-revenue.csv", size: 18_400, type: "text/csv" },
  { id: "3", name: "spec.pdf", size: 1_240_000, type: "application/pdf", progress: 45 },
  { id: "4", name: "logs.zip", size: 52_000_000, type: "application/zip", error: "Over the 25 MB limit" },
];

export default function AttachmentsDemo() {
  const [items, setItems] = useState(START);
  const input = useRef<HTMLInputElement>(null);

  const add = (files: FileList) => {
    const added = [...files].map((f, i) => ({ id: `${Date.now()}-${i}`, name: f.name, size: f.size, type: f.type, preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined, progress: 0 }));
    setItems((s) => [...s, ...added]);
    // Pretend to upload.
    added.forEach((a) => {
      let p = 0;
      const t = setInterval(() => {
        p = Math.min(100, p + 20);
        setItems((s) => s.map((x) => (x.id === a.id ? { ...x, progress: p } : x)));
        if (p >= 100) clearInterval(t);
      }, 250);
    });
  };

  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="grid gap-2 rounded-2xl border bg-card p-2.5 shadow-sm">
        <Attachments items={items} onRemove={(id) => setItems((s) => s.filter((a) => a.id !== id))} className="p-1" />
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Attach files" onClick={() => input.current?.click()} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
            <Paperclip className="size-4" />
          </button>
          <input ref={input} type="file" multiple className="sr-only" onChange={(e) => (e.target.files && add(e.target.files), (e.target.value = ""))} />
          <span className="flex-1 text-sm text-muted-foreground">Ask about these files…</span>
          <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden>
            <ArrowUp className="size-4" />
          </span>
        </div>
      </div>
      <div className="grid justify-items-end gap-1.5">
        <span className="text-xs text-muted-foreground">In a sent message</span>
        <Attachments variant="card" items={[START[0], { ...START[0], id: "5", name: "mobile.png", preview: shot(160) }, START[1]]} />
      </div>
    </div>
  );
}
