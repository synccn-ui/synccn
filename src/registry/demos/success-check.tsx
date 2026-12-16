"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { SuccessCheck } from "@/registry/ui/success-check";

export default function SuccessCheckDemo() {
  const [k, setK] = useState(0);
  return (
    <div className="grid justify-items-center gap-6">
      <div key={k} className="flex items-center gap-12">
        <div className="grid justify-items-center gap-3 text-center">
          <SuccessCheck label="Upload complete" />
          <p className="text-sm font-medium">Upload complete</p>
        </div>
        <div className="grid justify-items-center gap-3 text-center">
          <SuccessCheck variant="error" label="Upload failed" />
          <p className="text-sm font-medium">Upload failed</p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setK((x) => x + 1)}>
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}
