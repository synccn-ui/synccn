"use client";

import { useState } from "react";
import { SwipeDeck } from "@/registry/ui/swipe-deck";

const ideas = [
  { id: "1", title: "Dark mode first", text: "Design every screen in dark, then derive light.", hue: 260 },
  { id: "2", title: "Keyboard everything", text: "Every action gets a shortcut, listed under ?.", hue: 160 },
  { id: "3", title: "Saved views", text: "Let people save filters and share them by link.", hue: 30 },
  { id: "4", title: "Weekly digest", text: "One email on Mondays with what changed.", hue: 320 },
];

export default function SwipeDeckDemo() {
  const [liked, setLiked] = useState<string[]>([]);
  return (
    <div className="grid justify-items-center gap-3">
      <SwipeDeck
        onSwipe={(item, dir) => dir === "right" && setLiked((l) => [...l, ideas.find((i) => i.id === item.id)?.title ?? ""])}
        empty="All ideas reviewed"
        items={ideas.map((i) => ({
          id: i.id,
          content: (
            <div className="grid size-full grid-rows-[1fr_auto]">
              <div style={{ background: `linear-gradient(150deg, oklch(0.75 0.13 ${i.hue}), oklch(0.42 0.12 ${i.hue + 50}))` }} />
              <div className="grid gap-1 p-5">
                <p className="text-lg font-semibold">{i.title}</p>
                <p className="text-sm text-muted-foreground">{i.text}</p>
              </div>
            </div>
          ),
        }))}
      />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {liked.length ? `Liked: ${liked.join(", ")}` : "Drag, use the buttons, or press ← →"}
      </p>
    </div>
  );
}
