"use client";

import { useState } from "react";
import { Keyboard } from "@/registry/ui/keyboard";

const SHORTCUTS = [
  { name: "Command menu", keys: ["MetaLeft", "KeyK"] },
  { name: "Copy", keys: ["MetaLeft", "KeyC"] },
  { name: "Undo", keys: ["MetaLeft", "KeyZ"] },
  { name: "Select all", keys: ["MetaLeft", "KeyA"] },
];

export default function KeyboardDemo() {
  const [show, setShow] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-3xl justify-items-center gap-4">
      <Keyboard highlight={show} />
      <div className="flex flex-wrap justify-center gap-1.5">
        {SHORTCUTS.map((s) => (
          <button key={s.name} type="button" onPointerEnter={() => setShow(s.keys)} onPointerLeave={() => setShow([])} onFocus={() => setShow(s.keys)} onBlur={() => setShow([])} className="h-8 rounded-full border px-3 text-xs hover:bg-accent">
            {s.name}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-muted-foreground">Type anywhere, or hover a shortcut</p>
    </div>
  );
}
