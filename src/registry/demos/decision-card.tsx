"use client";

import { useState } from "react";
import { DecisionCard } from "@/registry/ui/decision-card";

export default function DecisionCardDemo() {
  const [log, setLog] = useState("Press 1, 2 or 3, or click an option");
  return (
    <div className="grid w-full max-w-lg gap-3">
      <DecisionCard
        question="The test suite has 3 flaky tests. How should I handle them?"
        context="They failed in 4 of the last 20 runs, always on timeouts in the checkout flow."
        options={[
          { id: "fix", label: "Fix the waits and keep them", detail: "About 20 minutes. Replaces fixed sleeps with waiting for the network.", recommended: true },
          { id: "skip", label: "Mark them as skipped for now", detail: "Unblocks the release, adds a TODO." },
          { id: "retry", label: "Retry failed tests twice", detail: "Hides the flakiness instead of fixing it." },
        ]}
        onAnswer={(a) => setLog(a.option ? `Chose: ${a.option.label}` : `Answered: ${a.text}`)}
      />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {log}
      </p>
    </div>
  );
}
