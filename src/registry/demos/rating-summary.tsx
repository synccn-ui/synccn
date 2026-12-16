"use client";

import { useState } from "react";
import { RatingSummary } from "@/registry/ui/rating-summary";

export default function RatingSummaryDemo() {
  const [stars, setStars] = useState<number | null>(null);
  return (
    <div className="grid w-full max-w-md gap-3">
      <RatingSummary counts={[812, 264, 71, 22, 31]} selected={stars} onSelect={(s) => setStars((cur) => (cur === s ? null : s))} />
      <p className="text-center text-xs text-muted-foreground" aria-live="polite">
        {stars ? `Showing ${stars}-star reviews. Click again to clear.` : "Click a row to filter reviews"}
      </p>
    </div>
  );
}
