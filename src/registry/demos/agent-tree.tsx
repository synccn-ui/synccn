"use client";

import { useState } from "react";
import { AgentTree, type AgentNode } from "@/registry/ui/agent-tree";

const ROOT: AgentNode = {
  id: "lead",
  name: "Launch lead",
  task: "Prepare the v2 launch",
  status: "running",
  cost: 0.31,
  seconds: 40,
  children: [
    {
      id: "research",
      name: "Research",
      task: "Compare 6 competitor pricing pages",
      status: "done",
      cost: 0.42,
      seconds: 186,
      children: [
        { id: "r1", name: "Browser", task: "Read 6 pages", status: "done", cost: 0.12, seconds: 94 },
        { id: "r2", name: "Analyst", task: "Built a comparison table", status: "done", cost: 0.09, seconds: 61 },
      ],
    },
    {
      id: "copy",
      name: "Copywriter",
      task: "Write the announcement post",
      status: "running",
      cost: 0.27,
      seconds: 132,
      children: [{ id: "c1", name: "Editor", task: "Tightening the intro", status: "running", cost: 0.04, seconds: 22 }],
    },
    { id: "design", name: "Designer", task: "Social images in 3 sizes", status: "waiting", cost: 0.18, seconds: 75 },
    { id: "qa", name: "QA", task: "Check every link on the launch page", status: "failed", cost: 0.03, seconds: 12 },
    { id: "email", name: "Email", task: "Draft the newsletter", status: "queued" },
  ],
};

export default function AgentTreeDemo() {
  const [sel, setSel] = useState<AgentNode | null>(null);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <AgentTree root={ROOT} selected={sel?.id} onSelect={setSel} />
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {sel ? `${sel.name}: ${sel.task}` : "Click an agent to select it"}
      </p>
    </div>
  );
}
