"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/registry/ui/button";
import { FallbackChain, type FallbackStep } from "@/registry/ui/fallback-chain";

const FRAMES: FallbackStep[][] = [
  [{ id: "a", name: "Primary model", status: "trying" }, { id: "b", name: "Backup model", status: "pending" }, { id: "c", name: "Small model", status: "pending" }],
  [{ id: "a", name: "Primary model", status: "failed", reason: "429 rate limited", time: "0.3s" }, { id: "b", name: "Backup model", status: "trying" }, { id: "c", name: "Small model", status: "pending" }],
  [{ id: "a", name: "Primary model", status: "failed", reason: "429 rate limited", time: "0.3s" }, { id: "b", name: "Backup model", status: "failed", reason: "Timed out after 10s", time: "10.0s" }, { id: "c", name: "Small model", status: "trying" }],
  [{ id: "a", name: "Primary model", status: "failed", reason: "429 rate limited", time: "0.3s" }, { id: "b", name: "Backup model", status: "failed", reason: "Timed out after 10s", time: "10.0s" }, { id: "c", name: "Small model", status: "answered", reason: "Answered", time: "1.2s" }],
];

export default function FallbackChainDemo() {
  const [f, setF] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    setF(0);
    const t = setInterval(() => setF((x) => Math.min(FRAMES.length - 1, x + 1)), 1300);
    return () => clearInterval(t);
  }, [run]);
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <FallbackChain steps={FRAMES[f]} />
      <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setRun((r) => r + 1)}>
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}
