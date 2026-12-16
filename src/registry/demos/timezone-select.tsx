"use client";

import { useState } from "react";
import { useNow } from "@/lib/hooks";
import { TimezoneSelect } from "@/registry/ui/timezone-select";

export default function TimezoneSelectDemo() {
  const [zone, setZone] = useState("Asia/Kolkata");
  const now = useNow();

  // 3pm today on the visitor's own clock, only computed in the browser.
  let readout = "Pick a zone to compare.";
  if (now) {
    const meeting = new Date(now);
    meeting.setHours(15, 0, 0, 0);
    const there = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", hour: "numeric", minute: "2-digit" }).format(
      meeting
    );
    const city = (zone.split("/").pop() ?? zone).replace(/_/g, " ");
    readout = `A meeting at 3:00 PM your time is ${there} in ${city}.`;
  }

  return (
    <div className="grid w-full max-w-sm gap-2">
      <label htmlFor="tz" className="text-sm font-medium leading-none">
        Attendee time zone
      </label>
      <TimezoneSelect id="tz" value={zone} onValueChange={setZone} />
      <p className="min-h-5 text-[13px] text-muted-foreground" aria-live="polite">
        {readout}
      </p>
    </div>
  );
}
