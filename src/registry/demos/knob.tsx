"use client";

import { useState } from "react";
import { Knob } from "@/registry/ui/knob";

export default function KnobDemo() {
  const [cutoff, setCutoff] = useState(2400);
  return (
    <div className="flex flex-wrap items-start justify-center gap-8 rounded-2xl border bg-card px-8 py-6">
      <Knob label="Volume" defaultValue={68} format={(v) => `${v}%`} />
      <Knob label="Pan" min={-50} max={50} defaultValue={-12} format={(v) => (v === 0 ? "C" : v < 0 ? `L${-v}` : `R${v}`)} />
      <Knob label="Cutoff" min={20} max={20000} step={10} value={cutoff} onValueChange={setCutoff} format={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${v} Hz`)} />
      <Knob label="Mix" size={72} defaultValue={35} format={(v) => `${v}%`} />
    </div>
  );
}
