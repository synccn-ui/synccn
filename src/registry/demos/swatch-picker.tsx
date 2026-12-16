"use client";

import { useState } from "react";
import { SwatchPicker } from "@/registry/ui/swatch-picker";

const COLORS = [
  { value: "#64748b", name: "Slate" },
  { value: "#ef4444", name: "Red" },
  { value: "#f59e0b", name: "Amber" },
  { value: "#22c55e", name: "Green" },
  { value: "#14b8a6", name: "Teal" },
  { value: "#3b82f6", name: "Blue" },
  { value: "#8b5cf6", name: "Violet" },
  { value: "#ec4899", name: "Pink" },
];

export default function SwatchPickerDemo() {
  const [color, setColor] = useState("#3b82f6");
  return (
    <div className="grid w-full max-w-sm gap-4 rounded-2xl border bg-card p-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 items-center rounded-full px-3 text-xs font-medium text-white" style={{ background: color }}>
          Design review
        </span>
        <span className="text-xs text-muted-foreground">Label colour</span>
      </div>
      <SwatchPicker swatches={COLORS} value={color} onValueChange={setColor} allowCustom aria-label="Label colour" />
    </div>
  );
}
