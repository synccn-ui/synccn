"use client";

import { useEffect, useState } from "react";
import { PresenceIndicator, PresenceStack, type PresenceUser } from "@/registry/ui/presence-stack";

// Simulated teammates; in your app these come from your realtime backend.
const PEOPLE: PresenceUser[] = [
  { id: "ana", name: "Ana Ruiz", location: "Pricing page", status: "active", color: "oklch(0.65 0.2 25)", activity: "editing" },
  { id: "leo", name: "Leo Martin", location: "Checkout", status: "active", lastActiveMs: 30_000 },
  { id: "mia", name: "Mia Chen", location: "Pricing page", status: "idle", lastActiveMs: 180_000 },
  { id: "sam", name: "Sam Okafor", location: "Settings", status: "active" },
  { id: "kai", name: "Kai Nakamura", location: "Homepage", status: "away", lastActiveMs: 1_200_000 },
  { id: "zoe", name: "Zoe Laurent", location: "Blog draft", status: "active", lastActiveMs: 60_000 },
  { id: "raj", name: "Raj Patel", location: "Checkout", status: "idle", lastActiveMs: 420_000 },
];

export default function PresenceStackDemo() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 2200);
    return () => clearInterval(t);
  }, []);

  // People drift in and out; Ana keeps editing the headline field.
  const here = PEOPLE.filter((p, i) => i < 2 || (tick + i) % 4 !== 0).map((p) => ({ ...p, typing: p.id === "ana" || (p.id === "sam" && tick % 3 === 0) }));
  const editing = here.filter((p) => p.id === "ana");

  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-3">
        <div className="grid min-w-0">
          <span className="truncate text-sm font-medium">Q4 launch page</span>
          <span className="text-xs tabular-nums text-muted-foreground">{here.length} here now</span>
        </div>
        <PresenceStack users={here} max={4} />
      </div>

      <div className="relative grid gap-1.5 rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="presence-headline" className="text-sm font-medium">
            Headline
          </label>
          <PresenceIndicator users={editing} />
        </div>
        <input
          id="presence-headline"
          defaultValue="Ship faster with synccn"
          className="h-9 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={editing[0] ? { boxShadow: "0 0 0 2px oklch(0.65 0.2 25 / 0.35)" } : undefined}
        />
        <p className="text-xs text-muted-foreground">Hover an avatar for details, or open the +N list.</p>
      </div>
    </div>
  );
}
