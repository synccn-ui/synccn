"use client";

import { useState } from "react";
import { FlipClock } from "@/registry/ui/flip-clock";
import { useNow } from "@/lib/hooks";

export default function FlipClockDemo() {
  const now = useNow(60_000);
  // Counts down to a fixed point 2 days, 5 hours and 42 minutes after the page first loads.
  const [target] = useState(() => new Date(Date.now() + ((2 * 24 + 5) * 60 + 42) * 60_000 + 18_000));
  return (
    <div className="grid justify-items-center gap-8">
      <FlipClock className="text-4xl sm:text-5xl" />
      <div className="grid justify-items-center gap-2">
        <p className="text-sm text-muted-foreground">Launch in</p>
        {now && <FlipClock target={target} className="text-3xl sm:text-4xl" />}
      </div>
    </div>
  );
}
