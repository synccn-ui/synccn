"use client";

import { useMemo } from "react";
import { RangeHistogram } from "@/registry/ui/range-histogram";

export default function RangeHistogramDemo() {
  // A made-up but realistic spread of nightly prices, generated deterministically.
  const prices = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const r = a - Math.floor(a);
      const b = Math.sin(i * 78.233) * 12345.678;
      const s = b - Math.floor(b);
      const c = Math.sin(i * 39.425) * 24634.634;
      const t = c - Math.floor(c);
      // Average of three randoms gives a bell shape; a few listings get a long luxury tail.
      out.push(Math.round(45 + ((r + s + t) / 3) * 300 + (t > 0.9 ? r * 260 : 0)));
    }
    return out;
  }, []);
  return (
    <div className="w-full max-w-md rounded-2xl border bg-card p-5">
      <RangeHistogram label="Price per night" values={prices} min={20} max={600} step={5} defaultValue={[80, 320]} format={(v) => `$${v}`} />
    </div>
  );
}
