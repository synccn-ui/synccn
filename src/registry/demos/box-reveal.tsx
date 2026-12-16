"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { BoxReveal } from "@/registry/ui/box-reveal";
import { Button } from "@/registry/ui/button";

export default function BoxRevealDemo() {
  const [key, setKey] = useState(0);
  return (
    <div className="grid w-full max-w-md gap-6">
      <div key={key} className="grid gap-2">
        <BoxReveal>
          <p className="text-4xl font-bold tracking-tight">synccn</p>
        </BoxReveal>
        <BoxReveal delay={0.2}>
          <p className="text-lg">Components you own, kept in sync.</p>
        </BoxReveal>
        <BoxReveal delay={0.4}>
          <p className="text-sm text-muted-foreground">Copy them in, change anything, pull updates when you want them.</p>
        </BoxReveal>
        <BoxReveal delay={0.6}>
          <Button className="mt-2">Get started</Button>
        </BoxReveal>
      </div>
      <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setKey((k) => k + 1)}>
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}
