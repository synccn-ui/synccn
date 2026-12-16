"use client";

import { useMemo, useState } from "react";
import { useNow } from "@/lib/hooks";
import { ResourceTimeline, type TimelineEvent, type TimelineResource } from "@/registry/ui/resource-timeline";

const rooms: TimelineResource[] = [
  { id: "atlas", name: "Atlas", description: "12 seats · screen" },
  { id: "borealis", name: "Borealis", description: "8 seats" },
  { id: "cosmos", name: "Cosmos", description: "4 seats · phone booth" },
  { id: "delta", name: "Delta", description: "20 seats · all hands" },
];

const at = (base: Date, h: number, m = 0) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m);

export default function ResourceTimelineDemo() {
  // Bookings are placed on today once the browser knows the date.
  const now = useNow();
  const day = useMemo(() => now ?? new Date(2026, 10, 30), [now]);
  const seed = useMemo<TimelineEvent[]>(
    () => [
      { id: "1", resourceId: "atlas", start: at(day, 9), end: at(day, 10), title: "Product standup", color: "blue" },
      { id: "2", resourceId: "atlas", start: at(day, 9, 30), end: at(day, 11), title: "Design review", color: "violet" },
      { id: "3", resourceId: "borealis", start: at(day, 10), end: at(day, 11, 30), title: "Customer call: Northwind", color: "green" },
      { id: "4", resourceId: "cosmos", start: at(day, 13), end: at(day, 13, 45), title: "1:1 Priya / Sam", color: "amber" },
      { id: "5", resourceId: "delta", start: at(day, 16), end: at(day, 17), title: "Q4 all hands", color: "rose" },
      { id: "6", resourceId: "borealis", start: at(day, 14), end: at(day, 15, 30), title: "Sprint planning", color: "blue" },
    ],
    [day]
  );
  const [edits, setEdits] = useState<{ key: number; events: TimelineEvent[] } | null>(null);
  const events = edits && edits.key === day.getTime() ? edits.events : seed;
  const update = (next: TimelineEvent[]) => setEdits({ key: day.getTime(), events: next });
  const [log, setLog] = useState("Drag a booking, drag empty space to book, or focus one and use the arrow keys");

  return (
    <div className="grid w-full max-w-4xl gap-2">
      <ResourceTimeline
        resources={rooms}
        events={events}
        date={day}
        resourceLabel="Room"
        snapMinutes={15}
        onEventChange={(ev, c) => update(events.map((e) => (e.id === ev.id ? { ...e, ...c } : e)))}
        onCreate={(c) => (update([...events, { id: crypto.randomUUID(), title: "New booking", color: "gray", ...c }]), setLog("Booked a new slot"))}
        onDelete={(ev) => (update(events.filter((e) => e.id !== ev.id)), setLog(`Cancelled ${ev.title}`))}
        onEventClick={(ev) => setLog(`Opened ${ev.title}`)}
      />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {log}
      </p>
    </div>
  );
}
