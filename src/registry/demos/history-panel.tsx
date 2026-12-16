"use client";

import type * as React from "react";
import { Move, Palette, RotateCcw, Scaling } from "lucide-react";
import { HistoryPanel, useHistory } from "@/registry/ui/history-panel";
import { Button } from "@/registry/ui/button";

type Shape = { color: string; size: number; x: number; y: number; radius: number };

const START: Shape = { color: "oklch(0.62 0.19 265)", size: 96, x: 50, y: 45, radius: 24 };

const COLORS: [string, string][] = [
  ["Indigo", "oklch(0.62 0.19 265)"],
  ["Teal", "oklch(0.7 0.13 185)"],
  ["Amber", "oklch(0.78 0.15 70)"],
  ["Rose", "oklch(0.65 0.2 15)"],
];

const ICONS: Record<string, React.ReactNode> = {
  "Changed colour": <Palette />,
  "Resized shape": <Scaling />,
  "Rounded corners": <Scaling />,
  "Moved shape": <Move />,
};

export default function HistoryPanelDemo() {
  const { value, set, undo, redo, entries, index, jump, reset } = useHistory<Shape>(START, { limit: 40, mergeWithin: 600, enableShortcuts: true });

  const slider = (label: string, key: "size" | "radius" | "x" | "y", min: number, max: number, entry: string) => (
    <label className="grid gap-1 text-xs">
      <span className="flex justify-between text-muted-foreground">
        {label}
        <span className="tabular-nums">{value[key]}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value[key]}
        onChange={(e) => set({ ...value, [key]: Number(e.target.value) }, entry)}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </label>
  );

  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="grid gap-4">
        <div className="relative h-56 overflow-hidden rounded-xl border bg-muted/30">
          <div
            className="absolute transition-[left,top,width,height,background-color,border-radius] duration-150"
            style={{
              left: `${value.x}%`,
              top: `${value.y}%`,
              width: value.size,
              height: value.size,
              borderRadius: value.radius,
              background: value.color,
              transform: "translate(-50%, -50%)",
            }}
            aria-label="Shape preview"
            role="img"
          />
        </div>
        <div className="grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2">
          <div className="grid gap-1 text-xs sm:col-span-2">
            <span className="text-muted-foreground">Colour</span>
            <div className="flex gap-1.5">
              {COLORS.map(([name, c]) => (
                <button
                  key={c}
                  type="button"
                  aria-label={name}
                  aria-pressed={value.color === c}
                  onClick={() => set({ ...value, color: c }, "Changed colour")}
                  style={{ background: c }}
                  className="size-7 rounded-full ring-offset-2 ring-offset-card transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[on=true]:ring-2"
                  data-on={value.color === c}
                />
              ))}
            </div>
          </div>
          {slider("Size", "size", 32, 180, "Resized shape")}
          {slider("Corner radius", "radius", 0, 90, "Rounded corners")}
          {slider("X", "x", 10, 90, "Moved shape")}
          {slider("Y", "y", 15, 85, "Moved shape")}
          <Button size="sm" variant="outline" className="sm:col-span-2" onClick={() => reset(START)}>
            <RotateCcw /> Start over
          </Button>
        </div>
      </div>
      <HistoryPanel entries={entries} index={index} onJump={jump} onUndo={undo} onRedo={redo} icon={(e) => ICONS[e.label]} className="max-h-[27rem]" />
    </div>
  );
}
