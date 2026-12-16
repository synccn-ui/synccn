"use client";

import { useMemo, useState } from "react";
import { useNow } from "@/lib/hooks";
import { Button } from "@/registry/ui/button";
import { formatSlotTime, TimeSlots, type TimeSlot } from "@/registry/ui/time-slots";

const TIMES = ["09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00", "15:00", "15:30", "16:00", "16:30"];

export default function TimeSlotsDemo() {
  const now = useNow();
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const days = useMemo(() => {
    if (!now) return [];
    return Array.from({ length: 14 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i + 1)).filter((d) => d.getDay() !== 0);
  }, [now?.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!days.length) return <div className="h-64 w-full max-w-md" />;
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl border bg-card p-5">
      <div>
        <p className="font-semibold">Book a 30 minute call</p>
        <p className="text-sm text-muted-foreground">Pick a time that works for you</p>
      </div>
      <TimeSlots
        days={days}
        times={TIMES}
        // Saturdays are mornings only, and a few slots are taken.
        isAvailable={(d, t) => (d.getDay() === 6 ? t < "12:00" : (d.getDate() + Number(t.slice(0, 2)) + Number(t.slice(3))) % 4 !== 0)}
        value={slot}
        onValueChange={setSlot}
        timeZoneLabel="your local time"
      />
      <Button disabled={!slot}>{slot ? `Confirm ${slot.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} at ${formatSlotTime(slot.time)}` : "Choose a time"}</Button>
    </div>
  );
}
