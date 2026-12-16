"use client";

import { useEffect, useState } from "react";
import { AgentMonitor, type AgentMonitorStep, type AgentStatus } from "@/registry/ui/agent-monitor";

const SCRIPT = ["Reading the issue", "Searching the codebase", "Editing date-picker.tsx", "Running unit tests", "Writing the pull request"];

export default function AgentMonitorDemo() {
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState<AgentStatus>("running");
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (status !== "running") return;
    const t = setInterval(() => setStep((s) => Math.min(SCRIPT.length, s + 1)), 2200);
    return () => clearInterval(t);
  }, [status]);
  useEffect(() => {
    if (step === 4 && !asked) (setStatus("waiting"), setAsked(true));
    if (step >= SCRIPT.length && status === "running") setStatus("done");
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const steps: AgentMonitorStep[] = SCRIPT.slice(0, step).map((label, i) => ({ label, status: i < step - 1 || status === "done" ? "done" : "running", time: i < step - 1 ? `${3 + i * 2}s` : undefined }));
  return (
    <AgentMonitor
      className="max-w-md"
      name="Coding agent"
      task="Fix: date picker ignores the min date"
      status={status}
      current={SCRIPT[step - 1]}
      steps={steps}
      cost={0.08 * step}
      budget={0.5}
      elapsed={`${step * 2}m`}
      request={status === "waiting" ? { text: "Run the full test suite? It takes about 6 minutes.", onApprove: () => setStatus("running"), onDeny: () => setStatus("running") } : undefined}
      onPause={() => setStatus("paused")}
      onResume={() => setStatus("running")}
      onStop={() => setStatus("failed")}
    />
  );
}
