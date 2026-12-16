"use client";

import { useState } from "react";
import { Calendar, LayoutGrid, List } from "lucide-react";
import { SegmentedControl } from "@/registry/ui/segmented-control";

export default function SegmentedControlDemo() {
  const [range, setRange] = useState("7d");
  return (
    <div className="grid w-full max-w-md justify-items-center gap-4">
      <SegmentedControl aria-label="Range" value={range} onValueChange={setRange} options={["24h", "7d", "30d", "90d", "1y"].map((v) => ({ value: v, label: v }))} />
      <SegmentedControl
        aria-label="View"
        size="sm"
        options={[
          { value: "list", label: "List", icon: List },
          { value: "board", label: "Board", icon: LayoutGrid },
          { value: "calendar", label: "Calendar", icon: Calendar },
        ]}
      />
      <SegmentedControl
        aria-label="Inbox"
        fullWidth
        options={[
          { value: "open", label: "Open", count: 12 },
          { value: "waiting", label: "Waiting", count: 3 },
          { value: "closed", label: "Closed", count: 248 },
        ]}
      />
      <p className="text-[13px] text-muted-foreground">Range: {range}. Drag across a control or use the arrow keys.</p>
    </div>
  );
}
