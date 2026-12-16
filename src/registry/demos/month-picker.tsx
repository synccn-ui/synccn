"use client";

import { useState } from "react";
import { MonthPicker, type MonthValue } from "@/registry/ui/month-picker";

export default function MonthPickerDemo() {
  const [v, setV] = useState<MonthValue | null>({ year: 2026, month: 10 });
  return (
    <div className="grid justify-items-center gap-3">
      <MonthPicker value={v} onValueChange={setV} min={{ year: 2024, month: 0 }} max={{ year: 2027, month: 11 }} />
      <p className="text-[13px] text-muted-foreground">{v ? `Report for ${new Date(v.year, v.month, 1).toLocaleString("en-US", { month: "long", year: "numeric" })}` : "Pick a month"}</p>
    </div>
  );
}
