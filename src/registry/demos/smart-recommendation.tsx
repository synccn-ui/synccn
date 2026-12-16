"use client";

import { useState } from "react";
import { SmartRecommendation } from "@/registry/ui/smart-recommendation";

export default function SmartRecommendationDemo() {
  const [size, setSize] = useState("4 vCPU · 8 GB");
  return (
    <div className="grid w-full max-w-md gap-3">
      <p className="text-sm text-muted-foreground">
        API instance: <span className="font-medium text-foreground">{size}</span>
      </p>
      <SmartRecommendation
        subject="API instance size"
        reason="CPU stayed under 25% for 30 days, and peak memory was 3.1 GB. A smaller instance would handle the same load."
        options={[
          { id: "a", title: "Downsize to 2 vCPU · 4 GB", detail: "Saves about $46 a month", confidence: 0.86 },
          { id: "b", title: "Keep the size, turn on autoscaling", detail: "Scales between 1 and 3 instances", confidence: 0.62 },
          { id: "c", title: "Move to a burstable instance", detail: "Cheapest, but slower under sustained load", confidence: 0.4 },
        ]}
        onAccept={(o) => {
          const prev = size;
          setSize(o.title.replace(/^Downsize to /, ""));
          return () => setSize(prev);
        }}
        onDismiss={() => {}}
      />
    </div>
  );
}
