"use client";

import { useEffect, useState } from "react";
import { LiveCursors, type LiveCursor } from "@/registry/ui/live-cursors";

// Simulated teammates wandering around; in your app these come from your realtime backend.
const PATHS = [
  [[0.15, 0.2], [0.55, 0.3], [0.7, 0.62], [0.3, 0.7]],
  [[0.8, 0.15], [0.62, 0.45], [0.2, 0.5], [0.45, 0.78]],
  [[0.4, 0.85], [0.85, 0.7], [0.5, 0.15], [0.12, 0.42]],
];
const MESSAGES = ["", "", "looks good", "", "ship it", ""];

export default function LiveCursorsDemo() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1100);
    return () => clearInterval(t);
  }, []);
  const cursors: LiveCursor[] = PATHS.map((p, i) => {
    const [x, y] = p[(tick + i) % p.length];
    return { id: String(i), name: "synccn", x, y, message: MESSAGES[(tick + i * 2) % MESSAGES.length] || undefined };
  });
  return (
    <LiveCursors cursors={cursors} className="h-72 w-full max-w-2xl rounded-2xl border bg-card">
      <div className="grid h-full grid-cols-3 gap-3 p-5" aria-hidden>
        <div className="col-span-2 rounded-xl bg-muted/60" />
        <div className="rounded-xl bg-muted/60" />
        <div className="rounded-xl bg-muted/60" />
        <div className="col-span-2 rounded-xl bg-muted/60" />
      </div>
    </LiveCursors>
  );
}
