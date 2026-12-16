"use client";

import { useEffect, useState } from "react";
import { AgentInbox, type InboxTask } from "@/registry/ui/agent-inbox";
import { toast } from "@/registry/ui/toast";

const START: InboxTask[] = [
  { id: "1", title: "Send the weekly metrics email", agent: "Report agent", status: "needs-you", time: "4m ago", detail: "Ready to send to 12 people. Approve to send." },
  { id: "2", title: "Upgrade React to 19.3 across 4 packages", agent: "Coding agent", status: "running", time: "started 6m ago", progress: 0.35 },
  { id: "3", title: "Import last month's invoices", agent: "Billing agent", status: "failed", time: "20m ago", detail: "The CSV is missing the amount column." },
  { id: "4", title: "Summarize 31 new support tickets", agent: "Support agent", status: "queued", time: "waiting" },
  { id: "5", title: "Translate the pricing page into German", agent: "Docs agent", status: "done", time: "1h ago", detail: "Opened a pull request with 3 files." },
];

export default function AgentInboxDemo() {
  const [tasks, setTasks] = useState(START);
  const set = (id: string, p: Partial<InboxTask>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  useEffect(() => {
    const t = setInterval(() => setTasks((ts) => ts.map((x) => (x.status === "running" ? (x.progress! >= 0.95 ? { ...x, status: "done", detail: "Finished", time: "just now" } : { ...x, progress: x.progress! + 0.05 }) : x))), 900);
    return () => clearInterval(t);
  }, []);
  return (
    <AgentInbox
      className="max-w-2xl"
      tasks={tasks}
      onApprove={(t) => set(t.id, { status: "done", detail: "Sent", time: "just now" })}
      onReject={(t) => set(t.id, { status: "failed", detail: "Rejected by you", time: "just now" })}
      onRetry={(t) => set(t.id, { status: "running", progress: 0.05, detail: undefined, time: "just now" })}
      onOpen={(t) => toast(t.title, { description: "Would open the task" })}
    />
  );
}
