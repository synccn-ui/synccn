"use client";

import { useState } from "react";
import { MaskedInput, masks } from "@/registry/ui/masked-input";

export default function MaskedInputDemo() {
  const [raw, setRaw] = useState("");
  return (
    <div className="grid w-full max-w-xs gap-3">
      <MaskedInput mask={masks.card} placeholder="Card number" inputMode="numeric" aria-label="Card number" onValueChange={(_, r) => setRaw(r)} />
      <MaskedInput mask={masks.date} showMask aria-label="Date" requireComplete />
      <MaskedInput mask={masks.phoneUS} placeholder="(555) 123-4567" inputMode="tel" aria-label="Phone" />
      <p className="text-[13px] text-muted-foreground">Raw card digits: {raw || "none yet"}</p>
    </div>
  );
}
