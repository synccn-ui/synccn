"use client";

import { useState } from "react";
import { SlideToConfirm } from "@/registry/ui/slide-to-confirm";

export default function SlideToConfirmDemo() {
  const [log, setLog] = useState("Drag a handle, or focus it and press Enter");
  return (
    <div className="grid w-full max-w-xs justify-items-center gap-4">
      <SlideToConfirm label="Slide to go live" doneLabel="You're live" onConfirm={() => new Promise((r) => setTimeout(() => (setLog("Went live"), r()), 700))} />
      <SlideToConfirm variant="destructive" label="Slide to delete" doneLabel="Deleted" onConfirm={() => setLog("Deleted (not really)")} />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {log}
      </p>
    </div>
  );
}
