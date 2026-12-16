"use client";

import { useEffect, useState } from "react";
import { Mic, MicOff, MonitorUp, PhoneOff, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { VideoGrid, type Participant } from "@/registry/ui/video-grid";

const PEOPLE: Participant[] = [
  { id: "you", name: "You", color: "oklch(0.55 0.15 255)" },
  { id: "s", name: "synccn", color: "oklch(0.55 0.13 160)" },
  { id: "g1", name: "Guest 1", color: "oklch(0.6 0.14 30)", muted: true },
  { id: "g2", name: "Guest 2", color: "oklch(0.55 0.15 300)" },
  { id: "g3", name: "Guest 3", color: "oklch(0.6 0.12 200)", muted: true },
];

export default function VideoGridDemo() {
  const [tick, setTick] = useState(0);
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [pinned, setPinned] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1800);
    return () => clearInterval(t);
  }, []);
  const speakers = ["s", "g2", "you", "s"];
  const people = PEOPLE.map((p) => ({ ...p, muted: p.id === "you" ? muted : p.muted, speaking: !(p.id === "you" && muted) && p.id === speakers[tick % speakers.length], sharing: p.id === "you" && sharing }));
  const btn = "grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20";
  return (
    <div className="grid h-[26rem] w-full max-w-3xl grid-rows-[1fr_auto] gap-3 rounded-2xl bg-[oklch(0.16_0.01_265)] p-3">
      <VideoGrid participants={people} pinned={pinned} onPin={setPinned} />
      <div className="flex items-center justify-center gap-2">
        <button type="button" aria-pressed={muted} aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)} className={cn(btn, muted && "bg-destructive hover:bg-destructive/90")}>
          {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
        </button>
        <button type="button" aria-label="Camera" className={btn}>
          <Video className="size-4" />
        </button>
        <button type="button" aria-pressed={sharing} aria-label={sharing ? "Stop sharing" : "Share screen"} onClick={() => (setSharing((s) => !s), setPinned(undefined))} className={cn(btn, sharing && "bg-primary text-primary-foreground hover:bg-primary/90")}>
          <MonitorUp className="size-4" />
        </button>
        <button type="button" aria-label="Leave call" className="grid h-10 w-14 place-items-center rounded-full bg-destructive text-white hover:bg-destructive/90">
          <PhoneOff className="size-4" />
        </button>
      </div>
    </div>
  );
}
