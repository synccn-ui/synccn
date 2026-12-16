"use client";

import { useRef } from "react";
import { StatefulButton } from "@/registry/ui/stateful-button";

export default function StatefulButtonDemo() {
  const n = useRef(0);
  return (
    <div className="grid justify-items-center gap-3">
      <div className="flex flex-wrap justify-center gap-3">
        <StatefulButton onClick={() => new Promise((r) => setTimeout(r, 1200))}>Save changes</StatefulButton>
        <StatefulButton
          loadingText="Deploying…"
          successText="Deployed"
          onClick={() => new Promise((ok, fail) => setTimeout(() => (++n.current % 2 ? fail(new Error("Build failed")) : ok(null)), 1400))}
        >
          Deploy
        </StatefulButton>
      </div>
      <p className="text-[13px] text-muted-foreground">The second button fails every other time</p>
    </div>
  );
}
