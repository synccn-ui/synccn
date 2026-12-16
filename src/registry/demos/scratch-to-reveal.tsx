"use client";

import { useState } from "react";
import { ScratchToReveal } from "@/registry/ui/scratch-to-reveal";

export default function ScratchToRevealDemo() {
  const [won, setWon] = useState(false);
  return (
    <div className="grid justify-items-center gap-3">
      <ScratchToReveal onReveal={() => setWon(true)} className="h-40 w-72 border">
        <div className="grid h-40 w-72 place-items-center bg-card text-center">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Your code</p>
            <p className="font-mono text-2xl font-bold tracking-wider">SYNCCN-20</p>
            <p className="text-xs text-muted-foreground">An example code, not a real offer</p>
          </div>
        </div>
      </ScratchToReveal>
      <p className="text-[13px] text-muted-foreground" aria-live="polite">
        {won ? "Revealed!" : "Scratch the card with your mouse or finger"}
      </p>
    </div>
  );
}
