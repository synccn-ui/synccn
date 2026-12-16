"use client";

import { useMemo, useState } from "react";
import { Clock, Dumbbell, MapPin } from "lucide-react";
import { useNow } from "@/lib/hooks";
import { DateStrip } from "@/registry/ui/date-strip";

interface Session {
  time: string;
  title: string;
  coach: string;
  room: string;
}

const pool: Session[] = [
  { time: "07:00", title: "Morning HIIT", coach: "Ana", room: "Studio A" },
  { time: "09:30", title: "Mobility flow", coach: "Theo", room: "Studio B" },
  { time: "12:15", title: "Lunch spin", coach: "Mika", room: "Cycle room" },
  { time: "17:45", title: "Strength basics", coach: "Ana", room: "Weights floor" },
  { time: "19:00", title: "Yin yoga", coach: "Lea", room: "Studio B" },
];

/** A stable, made-up schedule: 0–3 sessions per day, none on Sundays. */
const sessionsFor = (d: Date): Session[] => {
  if (d.getDay() === 0) return [];
  const seed = (d.getDate() * 7 + d.getMonth() * 3) % 5;
  const count = (d.getDate() + d.getMonth()) % 4;
  return Array.from({ length: count }, (_, i) => pool[(seed + i * 2) % pool.length]).sort((a, b) => a.time.localeCompare(b.time));
};

export default function DateStripDemo() {
  const now = useNow();
  const [day, setDay] = useState<Date | null>(null);
  const selected = day ?? (now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : null);
  const sessions = useMemo(() => (selected ? sessionsFor(selected) : []), [selected?.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid w-full max-w-md gap-4 rounded-2xl border p-4">
      <DateStrip
        value={selected}
        onChange={setDay}
        disabled={(d) => d.getDay() === 0}
        marked={(d) => sessionsFor(d).length}
        label="Class date"
      />
      <div className="grid gap-2" aria-live="polite">
        <p className="text-sm font-medium">
          {selected ? selected.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : " "}
        </p>
        {selected && sessions.length === 0 && (
          <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">No classes this day.</p>
        )}
        {sessions.map((s) => (
          <div key={s.time + s.title} className="flex items-center gap-3 rounded-xl border p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-primary">
              <Dumbbell className="size-4" />
            </span>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <p className="truncate text-sm font-medium">{s.title}</p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" /> {s.time}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {s.room}
                </span>
                <span>with {s.coach}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
