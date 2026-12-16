"use client";

import { useEffect, useState } from "react";
import { ThinkingLoader } from "@/registry/ui/thinking-loader";

const PHASES = ["Reading 14 files", "Planning changes", "Editing components", "Running tests"];

export default function ThinkingLoaderDemo() {
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState(0);
  const done = phase >= PHASES.length;
  useEffect(() => {
    setPhase(0);
    const t = setInterval(() => setPhase((p) => (p >= PHASES.length ? p : p + 1)), 1800);
    return () => clearInterval(t);
  }, [run]);
  return (
    <div className="grid justify-items-center gap-4">
      <ThinkingLoader />
      <ThinkingLoader phases={PHASES} phase={Math.min(phase, PHASES.length - 1)} done={done} doneLabel="Changed 6 files" />
      <button type="button" onClick={() => setRun((r) => r + 1)} className="text-xs text-muted-foreground underline-offset-4 hover:underline">
        Run again
      </button>
    </div>
  );
}
