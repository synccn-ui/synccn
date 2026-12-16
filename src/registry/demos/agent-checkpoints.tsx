"use client";

import { useState } from "react";
import { AgentCheckpoints, type CheckpointBranch } from "@/registry/ui/agent-checkpoints";

const START: CheckpointBranch[] = [
  {
    id: "a1",
    name: "Attempt 1",
    checkpoints: [
      { id: "c1", label: "Read the issue and the related files", time: "12m ago" },
      { id: "c2", label: "Added a min prop to Calendar", time: "10m ago", meta: "+1 file" },
      { id: "c3", label: "Rewrote date parsing with a new library", time: "7m ago", meta: "+6 files" },
      { id: "c4", label: "Tests failing in 3 places", time: "5m ago" },
    ],
  },
];

export default function AgentCheckpointsDemo() {
  const [branches, setBranches] = useState(START);
  const [current, setCurrent] = useState("a1");
  return (
    <AgentCheckpoints
      className="max-w-xl"
      branches={branches}
      current={current}
      onSwitch={(b) => setCurrent(b.id)}
      onRewind={(c) => {
        const id = `a${branches.length + 1}`;
        setBranches((bs) => [...bs, { id, from: c.id, name: `Attempt ${bs.length + 1}`, checkpoints: [{ id: `${id}-1`, label: "Starting again from here", time: "now" }] }]);
        setCurrent(id);
      }}
    />
  );
}
