"use client";

import { useState } from "react";
import { Sun, SunDim, Volume1, Volume2 } from "lucide-react";
import { ElasticSlider } from "@/registry/ui/elastic-slider";

export default function ElasticSliderDemo() {
  const [vol, setVol] = useState(60);
  return (
    <div className="grid w-full max-w-sm gap-5 rounded-2xl border bg-card p-5">
      <ElasticSlider aria-label="Volume" value={vol} onValueChange={setVol} startIcon={<Volume1 className="size-4" />} endIcon={<Volume2 className="size-4" />} />
      <ElasticSlider aria-label="Brightness" defaultValue={35} startIcon={<SunDim className="size-4" />} endIcon={<Sun className="size-4" />} />
      <p className="text-center text-[13px] text-muted-foreground">Volume {vol}%. Drag past the ends to feel the stretch.</p>
    </div>
  );
}
