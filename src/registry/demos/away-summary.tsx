"use client";

import { useState } from "react";
import { AwaySummary } from "@/registry/ui/away-summary";
import { toast } from "@/registry/ui/toast";

export default function AwaySummaryDemo() {
  const [shown, setShown] = useState(true);
  const act = (l: string) => ({ label: l, onClick: () => toast(`${l} opened`, { description: "Example action" }) });
  if (!shown)
    return (
      <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => setShown(true)}>
        Show the summary again
      </button>
    );
  return (
    <AwaySummary
      className="max-w-md"
      title="Since you left at 6:10 PM"
      onDismiss={() => setShown(false)}
      needsYou={[
        { id: "1", title: "Approve sending the October report", meta: "Report agent · 40m ago", action: act("Review") },
        { id: "2", title: "Pick a name for the new API endpoint", meta: "Coding agent · 2h ago", action: act("Answer") },
      ]}
      failed={[{ id: "3", title: "Sync with the CRM timed out", meta: "Sync agent · 3 retries", action: act("Retry") }]}
      finished={[
        { id: "4", title: "Triaged 18 support tickets", meta: "Support agent" },
        { id: "5", title: "Updated 6 docs pages", meta: "Docs agent" },
        { id: "6", title: "Ran nightly tests: all passing", meta: "CI agent" },
      ]}
    />
  );
}
