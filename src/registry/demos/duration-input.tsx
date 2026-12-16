"use client";

import { useState } from "react";
import { DurationInput, formatDuration } from "@/registry/ui/duration-input";

const PRESETS = [
  { label: "15 minutes", seconds: 900 },
  { label: "30 minutes", seconds: 1800 },
  { label: "1 hour", seconds: 3600 },
  { label: "2 hours", seconds: 7200 },
  { label: "Half day", seconds: 14400 },
  { label: "Full day", seconds: 28800 },
];

export default function DurationInputDemo() {
  const [logged, setLogged] = useState<number | null>(5400);
  const [timeout, setTimeoutValue] = useState<number | null>(30);
  const rate = 95;
  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="grid gap-2">
        <label htmlFor="time-spent" className="text-sm font-medium leading-none">
          Time spent on “Checkout redesign”
        </label>
        <DurationInput id="time-spent" value={logged} onValueChange={setLogged} presets={PRESETS} max={86400} />
        <p className="text-[13px] tabular-nums text-muted-foreground">
          {logged
            ? `Billable: $${((logged / 3600) * rate).toFixed(2)} at $${rate}/h`
            : "Try 1h 30m, 90m, 1:30 or 2.5h. ↑/↓ steps 5m, Shift for 1h."}
        </p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="req-timeout" className="text-sm font-medium leading-none">
          Request timeout
        </label>
        <DurationInput
          id="req-timeout"
          value={timeout}
          onValueChange={setTimeoutValue}
          format="long"
          defaultUnit="s"
          step={5}
          largeStep={60}
          min={1}
          max={300}
          placeholder="e.g. 30s"
        />
        <p className="text-[13px] text-muted-foreground">
          {timeout ? `Requests are cancelled after ${formatDuration(timeout)}.` : "Between 1 second and 5 minutes."}
        </p>
      </div>
    </div>
  );
}
